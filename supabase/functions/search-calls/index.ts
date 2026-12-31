import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { invalidJsonResponse, parseContract } from "../_shared/contract.ts";
import { type SearchCallsBody, SearchCallsBodySchema } from "./schema.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { chavePublica } from "../_shared/chaves.ts";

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
    // Cliente com a chave anonima + o JWT do chamador: a RLS volta a valer, e a
    // busca passa a devolver apenas as chamadas que aquele agente pode ver.
    const supabase = createClient(supabaseUrl, chavePublica()!, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Não autorizado' }), {
        status: 401, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    // Corpo que nem chega a ser JSON tem resposta propria no contrato unico
    // (400 INVALID_JSON); corpo JSON que desobedece ao schema cai no 422 unico,
    // nao mais no `{ code: "BAD_REQUEST" }` so desta edge.
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return invalidJsonResponse(cors);
    }

    const parsed = parseContract(SearchCallsBodySchema, body, cors);
    if (!parsed.ok) return parsed.response;

    // `parseContract` recebe `z.ZodType<T>`, cuja ENTRADA tambem e `T`; como este
    // schema aceita string numerica e devolve numero (schema.ts), entrada != saida
    // e a inferencia de `T` colapsa em `{}`. A anotacao devolve o tipo real do
    // schema — o dado ja passou pelo `safeParse`, entao o formato esta garantido.
    const dados: SearchCallsBody = parsed.data as SearchCallsBody;
    const { query, agentName, dateFrom, dateTo, minDurationSeconds, momentType } = dados;
    const limit = dados.limit ?? 20;
    const offset = dados.offset ?? 0;

    const tsQuery = query
      .split(/\s+/)
      .map((w: string) => w.replace(/[^\p{L}\p{N}]/gu, ''))
      .filter((w: string) => w.length > 1)
      .map((w: string) => `${w}:*`)
      .join(' & ');

    if (!tsQuery) {
      return new Response(JSON.stringify({ results: [], count: 0 }), {
        headers: { ...cors, 'Content-Type': 'application/json' }, status: 200,
      });
    }

    let sessionIdsFromMoments: string[] | null = null;
    if (momentType) {
      const { data: km } = await supabase
        .from('call_key_moments')
        .select('call_session_id')
        .eq('moment_type', momentType);
      sessionIdsFromMoments = Array.from(new Set((km || []).map((m: { call_session_id: string }) => m.call_session_id)));
      if (sessionIdsFromMoments.length === 0) {
        return new Response(JSON.stringify({ results: [], count: 0 }), {
          headers: { ...cors, 'Content-Type': 'application/json' }, status: 200,
        });
      }
    }

    let q = supabase
      .from('call_transcripts_searchable')
      .select('id, call_session_id, full_text, agent_name, duration_seconds, created_at', { count: 'exact' })
      .textSearch('search_vector', tsQuery, { config: 'portuguese' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (agentName) q = q.eq('agent_name', agentName);
    if (dateFrom) q = q.gte('created_at', dateFrom);
    if (dateTo) q = q.lte('created_at', dateTo);
    if (minDurationSeconds) q = q.gte('duration_seconds', minDurationSeconds);
    if (sessionIdsFromMoments) q = q.in('call_session_id', sessionIdsFromMoments);

    const { data, error, count } = await q;
    if (error) {
      return internalErrorResponse(error, getCorrelationId(req), cors, { edge: 'search-calls' });
    }

    const queryWords = query
      .split(/\s+/)
      .map((w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''))
      .filter((w: string) => w.length > 1);

    const results = (data || []).map((row: { id: string; call_session_id: string; full_text: string; agent_name: string | null; duration_seconds: number | null; created_at: string }) => {
      const text = row.full_text || '';
      const lower = text.toLowerCase();
      let idx = -1;
      for (const w of queryWords) {
        const found = lower.indexOf(w);
        if (found >= 0) { idx = found; break; }
      }
      const start = Math.max(0, idx - 80);
      const end = Math.min(text.length, (idx >= 0 ? idx : 0) + 200);
      const snippet = (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
      return {
        id: row.id,
        call_session_id: row.call_session_id,
        agent_name: row.agent_name,
        duration_seconds: row.duration_seconds,
        created_at: row.created_at,
        snippet,
        highlight_terms: queryWords,
      };
    });

    return new Response(JSON.stringify({ results, count: count ?? results.length, offset, limit }), {
      headers: { ...cors, 'Content-Type': 'application/json' }, status: 200,
    });
  } catch (err) {
    console.error('[search-calls] error:', err);
    return internalErrorResponse(err, getCorrelationId(req), cors, { fn: 'search-calls' });
  }
}

Deno.serve(handler);
