import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { buildCorsHeaders } from "../_shared/cors.ts";
import { resilientFetch } from "../_shared/resilience.ts";
import { validateBody } from "../_shared/validator.ts";
import { TranscribeRecordingBodySchema } from "../_shared/ai-body-schemas.ts";
import {
  detectTrackerMatches,
  matchSignature,
  type TrackerRule,
  type TranscriptSegment,
} from "../_shared/tracker-detection.ts";


Deno.serve(async (req) => {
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

    // Desligada por padrao: transcrever manda a voz do cliente a um servico de IA de fora, e a regra
    // do dono e nao enviar dado de pessoa para fora. So ele libera (secret TRANSCRICAO_GRAVACAO=ligada
    // e VITE_TRANSCRICAO_GRAVACAO=ligada no build). Vem antes de tudo: nada e lido nem registrado.
    if (Deno.env.get('TRANSCRICAO_GRAVACAO') !== 'ligada') {
      return new Response(JSON.stringify({
        code: 'TRANSCRICAO_DESLIGADA',
        error: 'A transcrição de gravações está desligada',
      }), {
        status: 503,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    const bodyParsed = await validateBody(req, TranscribeRecordingBodySchema, buildCorsHeaders(req), { endpoint: 'transcribe-recording' });
    if (bodyParsed.errorResponse) return bodyParsed.errorResponse;
    const { recordingId } = bodyParsed.data!;
    
    if (!recordingId || typeof recordingId !== 'string') {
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

    // Transcrever entrega o conteudo da gravacao: vale a mesma regra de quem ouve, com o mesmo
    // registro. O caminho do arquivo vem do banco; o `filePath` do cliente e ignorado.
    const { data: decisao, error: decisaoError } = await supabase.rpc('gravacao_registrar_escuta', {
      p_gravacao: recordingId,
      p_finalidade: 'transcrever',
    });
    if (decisaoError) throw decisaoError;
    if (decisao?.permitido !== true) {
      const naoExiste = decisao?.motivo === 'NAO_ENCONTRADA';
      return new Response(JSON.stringify({
        code: naoExiste ? 'NAO_ENCONTRADA' : 'SEM_PERMISSAO',
        error: naoExiste ? 'Gravação não encontrada' : 'Seu acesso não inclui esta gravação',
      }), {
        status: naoExiste ? 404 : 403,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }
    const { data: gravacao, error: gravacaoError } = await supabaseAdmin
      .from('call_recordings')
      .select('file_path')
      .eq('id', recordingId)
      .single();
    if (gravacaoError) throw gravacaoError;

    const { data: fileData, error: downloadError } = await supabaseAdmin.storage
      .from('call-recordings')
      .download(gravacao.file_path);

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

    let trackerMatches = 0;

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

        // Etapa 005: os trackers existiam sem detector - nada gravava
        // tracker_matches. A transcricao e o unico lugar com o texto da
        // conversa, entao a deteccao acontece aqui. Falhar aqui nunca derruba a
        // transcricao (o texto e o dado de negocio; o match e derivado).
        trackerMatches = await persistTrackerMatches(
          supabaseAdmin,
          recording.call_session_id,
          transcriptionEntries,
        );
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        text: transcription.text,
        words: transcription.words,
        audioEvents: transcription.audio_events,
        trackerMatches,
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

/**
 * Casou as regras ativas de tracker contra os trechos recem-gravados e persiste
 * os matches da sessao. Idempotente: reprocessar a mesma gravacao nao duplica
 * (a assinatura usa tracker + palavra + segundo + trecho).
 */
async function persistTrackerMatches(
  supabaseAdmin: SupabaseClient<any, 'public', any>,
  callSessionId: string,
  segments: TranscriptSegment[],
): Promise<number> {
  try {
    const { data: trackers, error: trackersErr } = await supabaseAdmin
      .from('trackers')
      .select('id, keywords, match_type, is_active')
      .eq('is_active', true);
    if (trackersErr) {
      console.error('trackers: falha ao ler regras', trackersErr);
      return 0;
    }

    const detected = detectTrackerMatches((trackers ?? []) as TrackerRule[], segments);
    if (detected.length === 0) return 0;

    const { data: existing } = await supabaseAdmin
      .from('tracker_matches')
      .select('tracker_id, matched_keyword, timestamp_seconds, quote')
      .eq('call_session_id', callSessionId);
    const seen = new Set(
      (existing ?? []).map((m) => matchSignature(m as Parameters<typeof matchSignature>[0])),
    );

    const rows = detected
      .filter((match) => !seen.has(matchSignature(match)))
      .map((match) => ({ ...match, call_session_id: callSessionId }));

    if (rows.length === 0) return 0;

    const { error: insertErr } = await supabaseAdmin.from('tracker_matches').insert(rows);
    if (insertErr) {
      console.error('trackers: falha ao gravar matches', insertErr);
      return 0;
    }

    console.log(`trackers: ${rows.length} match(es) gravado(s) na sessao ${callSessionId}`);
    return rows.length;
  } catch (err) {
    console.error('trackers: erro na deteccao', err);
    return 0;
  }
}
