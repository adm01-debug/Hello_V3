import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { buildCorsHeaders } from "../_shared/cors.ts";
import { resilientFetch } from "../_shared/resilience.ts";
import { validateBody } from "../_shared/validator.ts";
import { TranscribeRecordingBodySchema } from "../_shared/ai-body-schemas.ts";


serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: buildCorsHeaders(req) });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Não autorizado' }), {
        status: 401,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Não autorizado' }), {
        status: 401,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    const bodyParsed = await validateBody(req, TranscribeRecordingBodySchema, buildCorsHeaders(req), { endpoint: 'transcribe-recording' });
    if (bodyParsed.errorResponse) return bodyParsed.errorResponse;
    const { recordingId, filePath } = bodyParsed.data!;
    
    if (!recordingId || !filePath || typeof recordingId !== 'string' || typeof filePath !== 'string') {
      return new Response(JSON.stringify({ code: "BAD_REQUEST", error: 'Dados inválidos' }), {
        status: 400,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }
    const ELEVENLABS_API_KEY = Deno.env.get('ELEVENLABS_API_KEY');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!ELEVENLABS_API_KEY) {
      console.error('ELEVENLABS_API_KEY not configured');
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Serviço não configurado' }), {
        status: 503,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    const supabaseAdmin = createClient(supabaseUrl, SUPABASE_SERVICE_ROLE_KEY!);

    const { data: fileData, error: downloadError } = await supabaseAdmin.storage
      .from('call-recordings')
      .download(filePath);

    if (downloadError || !fileData) {
      console.error('Failed to download file:', downloadError);
      return new Response(JSON.stringify({ code: "NOT_FOUND", error: 'Arquivo não encontrado' }), {
        status: 404,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    // Teto de tamanho: o arquivo inteiro e enviado para o STT, entao o custo e o tempo
    // de resposta sao proporcionais ao tamanho (A-129 / etapa 048).
    const MAX_AUDIO_BYTES = 25 * 1024 * 1024;
    if (fileData.size > MAX_AUDIO_BYTES) {
      return new Response(JSON.stringify({ code: "BAD_REQUEST", error: 'Arquivo maior que o limite de 25MB' }), {
        status: 413,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    const formData = new FormData();
    formData.append('file', fileData, 'recording.webm');
    formData.append('model_id', 'scribe_v1');
    formData.append('language_code', 'por');
    formData.append('diarize', 'true');
    formData.append('tag_audio_events', 'true');

    let response: Response;
    try {
      response = await resilientFetch(
        'elevenlabs:stt',
        'https://api.elevenlabs.io/v1/speech-to-text',
        { method: 'POST', headers: { 'xi-api-key': ELEVENLABS_API_KEY }, body: formData },
        { retry: { retries: 2, baseDelayMs: 500 }, breaker: { failureThreshold: 5, openDurationMs: 30_000 } },
      );
    } catch (err) {
      console.error('ElevenLabs resilient error:', err);
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Erro no serviço de transcrição', circuit_open: true }), {
        status: 503,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    if (!response.ok) {
      console.error('ElevenLabs API error:', response.status);
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Erro no serviço de transcrição' }), {
        status: 503,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    const transcription = await response.json();

    const { data: recording } = await supabaseAdmin
      .from('call_recordings')
      .select('call_session_id')
      .eq('id', recordingId)
      .maybeSingle();

    if (recording?.call_session_id && transcription.words) {
      let currentSpeaker = '';
      let currentText = '';
      let currentStartTime = 0;
      const transcriptionEntries: Array<{
        call_session_id: string;
        speaker: string;
        text: string;
        start_time: number;
        end_time: number;
      }> = [];

      for (const word of transcription.words) {
        const speaker = word.speaker || 'unknown';
        
        if (speaker !== currentSpeaker && currentText) {
          transcriptionEntries.push({
            call_session_id: recording.call_session_id,
            speaker: currentSpeaker || 'Speaker',
            text: currentText.trim(),
            start_time: currentStartTime,
            end_time: word.start,
          });
          currentText = '';
          currentStartTime = word.start || 0;
        }
        
        currentSpeaker = speaker;
        currentText += word.text + ' ';
      }

      if (currentText) {
        transcriptionEntries.push({
          call_session_id: recording.call_session_id,
          speaker: currentSpeaker || 'Speaker',
          text: currentText.trim(),
          start_time: currentStartTime,
          end_time: transcription.words[transcription.words.length - 1]?.end || 0,
        });
      }

      if (transcriptionEntries.length > 0) {
        const { error: entriesErr } = await supabaseAdmin.from('call_transcriptions').insert(transcriptionEntries);
        // Essencial: sem os trechos a transcricao fica inutilizavel na tela.
        if (entriesErr) throw entriesErr;
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        text: transcription.text,
        words: transcription.words,
        audioEvents: transcription.audio_events,
      }),
      { headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Transcription error:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Erro interno' }),
      { status: 500, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
    );
  }
});
