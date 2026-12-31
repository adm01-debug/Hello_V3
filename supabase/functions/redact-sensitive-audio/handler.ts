import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { invalidJsonResponse, parseContract } from "../_shared/contract.ts";
import { checkRateLimitDB, getClientIp } from "../_shared/rate-limit.ts";
import { findSensitiveMatches, maskText } from "../_shared/voice-utils.ts";
import { RedactSensitiveAudioBodySchema } from "./schema.ts";
import { chavePublica, chaveServico } from "../_shared/chaves.ts";

/**
 * Marca segmentos sensíveis na transcrição da chamada e gera log de redação.
 * Não re-encoda áudio (custo proibitivo em Deno edge); marca timestamps para
 * processamento posterior por pipeline de áudio (ex.: ffmpeg em job batch).
 */
// Corpo separado de `index.ts` so para ser testavel: `index.ts` chama `serve(...)`
// no topo do modulo, entao importa-lo em teste subiria uma porta de verdade.
// Nenhuma linha de logica mudou na separacao.
export async function handler(req: Request): Promise<Response> {
  const cors = buildCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Não autorizado' }), {
        status: 401, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabase = createClient(supabaseUrl, chavePublica()!, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Não autorizado' }), {
        status: 401, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const rl = await checkRateLimitDB(getClientIp(req), 'redact-sensitive-audio', user.id);
    if (!rl.allowed) {
      return new Response(JSON.stringify({ code: "RATE_LIMITED", error: 'Limite excedido' }), {
        status: 429, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    // Corpo que nem e JSON tem resposta propria no contrato unico (400
    // INVALID_JSON): sem o try/catch o `req.json()` estourava no catch generico
    // do handler e virava 500, como se o erro fosse do servidor.
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return invalidJsonResponse(cors);
    }

    const parsed = parseContract(RedactSensitiveAudioBodySchema, body, cors);
    if (!parsed.ok) return parsed.response;
    const callSessionId = parsed.data.callSessionId;

    const adminClient = createClient(supabaseUrl, chaveServico()!);

    // Busca transcrições da chamada (com timestamps)
    // Le com a sessao de quem pede: so entra a transcricao que ela enxerga.
    const { data: transcripts, error: tErr } = await supabase
      .from('call_transcriptions')
      .select('id, text, start_time, end_time, speaker')
      .eq('call_session_id', callSessionId)
      .order('start_time', { ascending: true });

    if (tErr) throw tErr;
    if (!transcripts || transcripts.length === 0) {
      return new Response(JSON.stringify({ matches: 0, segments: [], message: 'Sem transcrição' }), {
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const segments: Array<{
      transcript_id: string;
      speaker: string;
      start_time: number | null;
      end_time: number | null;
      pattern: string;
      original_text_preview: string;
      masked_text: string;
    }> = [];

    let totalMatches = 0;
    const patternCounts: Record<string, number> = {};

    for (const t of transcripts) {
      const matches = findSensitiveMatches(t.text);
      if (matches.length === 0) continue;
      const masked = maskText(t.text, matches);
      totalMatches += matches.length;
      for (const m of matches) {
        patternCounts[m.pattern] = (patternCounts[m.pattern] ?? 0) + 1;
        segments.push({
          transcript_id: t.id,
          speaker: t.speaker,
          start_time: t.start_time,
          end_time: t.end_time,
          pattern: m.pattern,
          original_text_preview: m.match.slice(0, 4) + '***',
          masked_text: masked.slice(0, 200),
        });
      }
    }

    // Log único agregado
    const { error: logErr } = await adminClient.from('redaction_log').insert({
      call_session_id: callSessionId,
      pattern_type: Object.keys(patternCounts).join(',') || 'none',
      match_count: totalMatches,
      segments,
      status: totalMatches > 0 ? 'completed' : 'no_matches',
    });
    // A trilha de redacao e prova do tratamento de dado sensivel: falha nao pode sumir.
    if (logErr) console.error('[redact-sensitive-audio] falha ao gravar o log de redacao', logErr);

    return new Response(JSON.stringify({
      matches: totalMatches,
      patterns: patternCounts,
      segments_count: segments.length,
    }), {
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return internalErrorResponse(e, getCorrelationId(req), buildCorsHeaders(req), { edge: 'redact-sensitive-audio' });
  }
}
