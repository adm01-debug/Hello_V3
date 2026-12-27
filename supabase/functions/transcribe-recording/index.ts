import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { buildCorsHeaders } from "../_shared/cors.ts";
import { resilientFetch } from "../_shared/resilience.ts";
import { validateBody } from "../_shared/validator.ts";
import { campo, VALIDATION_ERROR_CODE, VALIDATION_ERROR_MESSAGE } from "../_shared/contract.ts";
import { TranscribeRecordingBodySchema } from "../_shared/ai-body-schemas.ts";
import {
  detectTrackerMatches,
  matchSignature,
  type TrackerRule,
  type TranscriptSegment,
} from "../_shared/tracker-detection.ts";
import { arquivoDaGravacao, BUCKET_GRAVACOES } from "../_shared/gravacao.ts";
import { montarTrechos, type Trecho } from "./trechos.ts";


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

    const bodyParsed = await validateBody(req, TranscribeRecordingBodySchema, buildCorsHeaders(req), { endpoint: 'transcribe-recording' });
    if (bodyParsed.errorResponse) return bodyParsed.errorResponse;
    const { recordingId } = bodyParsed.data!;
    
    // `recordingId` e `.optional()` no schema compartilhado
    // (`_shared/ai-body-schemas.ts:76`), entao a ausencia dele chega aqui DEPOIS do
    // validateBody. O schema nao foi apertado (`ai-body-schemas_test.ts:114` cobra que
    // `{}` passe), e a falta vira o 422 do formato unico apontando o campo, no lugar do
    // 400 BAD_REQUEST sem `fields`.
    if (!recordingId || typeof recordingId !== 'string') {
      return new Response(
        JSON.stringify({
          code: VALIDATION_ERROR_CODE,
          message: VALIDATION_ERROR_MESSAGE,
          fields: [campo('recordingId', "O campo 'recordingId' e obrigatorio")],
        }),
        { status: 422, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } },
      );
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
    const recusar = (status: number, code: string, error: string) =>
      new Response(JSON.stringify({ code, error }), {
        status,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    const responder = (trechos: Trecho[], extras: Record<string, unknown>) =>
      new Response(
        JSON.stringify({
          success: true,
          text: trechos.map((t) => t.text).join('\n'),
          words: trechos.map((t) => ({ text: t.text, speaker: t.speaker, start: t.start_time, end: t.end_time })),
          ...extras,
        }),
        { headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } },
      );

    const arquivo = await arquivoDaGravacao(supabaseAdmin, recordingId);
    if (!arquivo?.caminho) return recusar(404, 'SEM_AUDIO', 'Esta ligação não tem áudio');
    const caminho = arquivo.caminho;

    // Um envio por gravacao: quem reserva paga; quem chega junto espera; quem chega depois recebe o
    // texto guardado.
    const { data: vaga, error: vagaError } = await supabaseAdmin.rpc('transcricao_reservar', {
      p_gravacao: recordingId,
      p_usuario: user.id,
    });
    if (vagaError) throw vagaError;
    if (vaga?.situacao === 'pronta') {
      const { data: guardados, error: guardadosError } = await supabaseAdmin
        .from('call_transcriptions')
        .select('speaker, text, start_time, end_time')
        .eq('gravacao_id', recordingId)
        .order('start_time', { ascending: true });
      if (guardadosError) throw guardadosError;
      return responder(guardados as Trecho[], { trackerMatches: 0, reaproveitada: true });
    }
    if (vaga?.situacao !== 'reservada') {
      return recusar(409, 'TRANSCRICAO_EM_ANDAMENTO', 'Esta gravação já está sendo transcrita. Tente de novo em instantes.');
    }

    let concluida = false;
    try {
      const { data: fileData, error: downloadError } = await supabaseAdmin.storage
        .from(BUCKET_GRAVACOES)
        .download(caminho);
      if (downloadError || !fileData) {
        console.error('Failed to download file:', downloadError);
        return recusar(404, 'NOT_FOUND', 'Arquivo não encontrado');
      }

      // Teto de tamanho: o arquivo inteiro e enviado para o STT, entao o custo e o tempo
      // de resposta sao proporcionais ao tamanho (A-129 / etapa 048).
      const MAX_AUDIO_BYTES = 25 * 1024 * 1024;
      if (fileData.size > MAX_AUDIO_BYTES) return recusar(413, 'BAD_REQUEST', 'Arquivo maior que o limite de 25MB');

      const formData = new FormData();
      formData.append('file', fileData, `gravacao.${caminho.split('.').pop()}`);
      formData.append('model_id', 'scribe_v3');
      formData.append('language_code', 'por');
      formData.append('diarize', 'true');
      formData.append('tag_audio_events', 'true');

      let response: Response;
      try {
        response = await resilientFetch(
          'elevenlabs:stt',
          'https://api.elevenlabs.io/v1/speech-to-text',
          { method: 'POST', headers: { 'xi-api-key': ELEVENLABS_API_KEY }, body: formData },
          // Ligacao longa passa dos 15 s do prazo padrao, e cada nova tentativa seria cobrada de novo.
          { timeoutMs: 120_000, retry: { retries: 0 }, breaker: { failureThreshold: 5, openDurationMs: 30_000 } },
        );
      } catch (err) {
        console.error('ElevenLabs resilient error:', err);
        return recusar(503, 'UPSTREAM_UNAVAILABLE', 'Erro no serviço de transcrição');
      }
      if (!response.ok) {
        console.error('ElevenLabs API error:', response.status);
        return recusar(503, 'UPSTREAM_UNAVAILABLE', 'Erro no serviço de transcrição');
      }

      const trechos = montarTrechos(await response.json());
      if (trechos.length === 0) {
        return recusar(502, 'TRANSCRICAO_VAZIA', 'O serviço não devolveu texto para esta gravação. Nada foi guardado.');
      }

      const { data: gravou, error: gravouError } = await supabaseAdmin.rpc('transcricao_concluir', {
        p_gravacao: recordingId,
        p_reserva: vaga.reserva,
        p_trechos: trechos,
      });
      if (gravouError) throw gravouError;
      concluida = true;
      // Outra chamada retomou a reserva (esta passou de 5 minutos): o texto que vale e o dela.
      if (gravou !== true) {
        return recusar(409, 'TRANSCRICAO_EM_ANDAMENTO', 'Esta gravação já está sendo transcrita. Tente de novo em instantes.');
      }

      // Etapa 005: os trackers existiam sem detector - nada gravava
      // tracker_matches. A transcricao e o unico lugar com o texto da
      // conversa, entao a deteccao acontece aqui. Falhar aqui nunca derruba a
      // transcricao (o texto e o dado de negocio; o match e derivado).
      const trackerMatches = arquivo.ligacaoId
        ? await persistTrackerMatches(supabaseAdmin, arquivo.ligacaoId, trechos)
        : 0;
      return responder(trechos, { trackerMatches });
    } finally {
      // Qualquer saida sem texto guardado libera a vaga para uma nova tentativa.
      if (!concluida) {
        const { error: falharError } = await supabaseAdmin.rpc('transcricao_falhar', {
          p_gravacao: recordingId,
          p_reserva: vaga.reserva,
        });
        if (falharError) console.error('Falha ao liberar a vaga da transcricao:', falharError);
      }
    }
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
