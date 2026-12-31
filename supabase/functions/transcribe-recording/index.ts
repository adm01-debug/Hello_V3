import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { buildCorsHeaders } from "../_shared/cors.ts";
import { validateBody } from "../_shared/validator.ts";
import { campo, VALIDATION_ERROR_CODE, VALIDATION_ERROR_MESSAGE } from "../_shared/contract.ts";
import { TranscribeRecordingBodySchema } from "../_shared/ai-body-schemas.ts";
import {
  detectTrackerMatches,
  matchSignature,
  type TrackerRule,
  type TranscriptSegment,
} from "../_shared/tracker-detection.ts";
import { arquivoDaGravacao } from "../_shared/gravacao.ts";
import { tokenCronValido, tokenDoBearer } from "../_shared/cron-db-token.ts";
import type { Trecho } from "./trechos.ts";
import { type Admin, transcreverGravacao } from "./transcrever.ts";
import { chavePublica, chaveServico, chaveServicoOuNula } from "../_shared/chaves.ts";

/** Nome do segredo no Vault que guarda o token da tarefa `transcrever-novas`. */
const SEGREDO_CRON = 'transcricao_cron_token';
/** A migration cria o token com este formato. Sessao de pessoa nunca o tem, e nao paga a consulta. */
const FORMATO_DO_TOKEN = /^[0-9a-f]{64}$/;
/** A tarefa roda a cada 5 minutos e a funcao vive no maximo 150 s: depois disto nao comeca outra. */
const PRAZO_DA_FILA_MS = 25_000;
const POR_RODADA = 5;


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

    const token = tokenDoBearer(authHeader);
    if (token && FORMATO_DO_TOKEN.test(token)) {
      const admin: Admin = createClient(supabaseUrl, chaveServico()!);
      if (await tokenCronValido(admin, token, SEGREDO_CRON)) return await atenderTarefa(admin, buildCorsHeaders(req));
    }

    const supabaseAnonKey = chavePublica();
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
    const SUPABASE_SERVICE_ROLE_KEY = chaveServicoOuNula();

    if (!ELEVENLABS_API_KEY) {
      console.error('ELEVENLABS_API_KEY not configured');
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Serviço não configurado' }), {
        status: 503,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    const supabaseAdmin = createClient(supabaseUrl, chaveServico());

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

    const resultado = await transcreverGravacao(supabaseAdmin, { id: recordingId, caminho, pedidaPor: user.id }, ELEVENLABS_API_KEY);
    if (resultado.situacao === 'recusada') return recusar(resultado.status, resultado.code, resultado.error);
    if (resultado.reaproveitada) return responder(resultado.trechos, { trackerMatches: 0, reaproveitada: true });
    return responder(resultado.trechos, {
      trackerMatches: arquivo.ligacaoId ? await persistTrackerMatches(supabaseAdmin, arquivo.ligacaoId, resultado.trechos) : 0,
    });
  } catch (error) {
    console.error('Transcription error:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Erro interno' }),
      { status: 500, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
    );
  }
});

/** Quem agenda (pg_net) desiste em 5 s. No ar, responde logo e segue trabalhando; fora dele, espera terminar. */
async function atenderTarefa(admin: Admin, cors: Record<string, string>): Promise<Response> {
  const trabalho = transcreverNovas(admin);
  const ambiente = (globalThis as { EdgeRuntime?: { waitUntil(p: Promise<unknown>): void } }).EdgeRuntime;
  if (!ambiente) return Response.json(await trabalho, { headers: cors });
  ambiente.waitUntil(trabalho.then(
    (r) => console.log('transcrever-novas:', JSON.stringify(r)),
    (erro) => console.error('transcrever-novas: a rodada falhou', erro),
  ));
  return Response.json({ aceita: true }, { status: 202, headers: cors });
}

/**
 * Transcreve as ligacoes novas que estao na fila, uma por vez. Falha em uma nao segura as outras: o banco conta as
 * tentativas, espaca uma da outra e desiste depois da terceira. No teto do mes, cada uma e marcada `sem_texto` sem gastar.
 */
async function transcreverNovas(admin: Admin): Promise<Record<string, number | string>> {
  const chave = Deno.env.get('ELEVENLABS_API_KEY');
  // Sem chave nao reserva nada: a ligacao fica na fila, intacta, ate a chave existir.
  if (!chave) return { motivo: 'servico nao configurado' };
  const { data: fila, error } = await admin.rpc('transcricao_pendentes', { p_limite: POR_RODADA });
  if (error) throw error;

  const inicio = Date.now();
  const contagem: Record<string, number> = {};
  for (const id of (fila ?? []) as string[]) {
    if (Date.now() - inicio > PRAZO_DA_FILA_MS) break;
    let desfecho = 'ERRO';
    try {
      const arquivo = await arquivoDaGravacao(admin, id);
      const r = await transcreverGravacao(admin, { id, caminho: arquivo?.caminho ?? null, pedidaPor: null }, chave);
      desfecho = r.situacao === 'pronta' ? 'transcritas' : r.code;
      if (r.situacao === 'pronta' && arquivo?.ligacaoId) await persistTrackerMatches(admin, arquivo.ligacaoId, r.trechos);
    } catch (erro) {
      console.error('transcrever-novas: falha em uma gravacao', erro);
    }
    contagem[desfecho] = (contagem[desfecho] ?? 0) + 1;
    // Servico fora ou recusando, ou teto mal configurado: as outras teriam o mesmo destino.
    if (desfecho === 'UPSTREAM_UNAVAILABLE' || desfecho === 'CONFIGURACAO_INVALIDA') break;
  }
  return contagem;
}

/**
 * Casou as regras ativas de tracker contra os trechos recem-gravados e persiste
 * os matches da sessao. Idempotente: reprocessar a mesma gravacao nao duplica
 * (a assinatura usa tracker + palavra + segundo + trecho).
 */
async function persistTrackerMatches(
  supabaseAdmin: Admin,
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
