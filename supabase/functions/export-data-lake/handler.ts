// Transporte da exportacao do data lake, separado de `index.ts` so para ser testavel:
// `index.ts` chama `serve(...)` no topo do modulo, entao importa-lo em teste subiria uma
// porta e o contrato de corpo (422 do formato unico, 400 de JSON invalido) ficava sem
// cobertura nenhuma. O corpo veio INTEIRO de `index.ts`, sem uma linha de logica alterada:
// so mudou o transporte (padrao de `webhook-handler/handler.ts`).

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
type Dataset = 'call_sessions' | 'call_summaries' | 'deals' | 'contacts' | 'audit_logs';
type Format = 'csv' | 'ndjson' | 'parquet';

import { toCsv } from './csv.ts';
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { ExportDataLakeBodySchema } from "../_shared/numeric-body-schemas.ts";
import { validateBody } from "../_shared/validator.ts";

export async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { headers: buildCorsHeaders(req) });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Não autorizado' }), { status: 401, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } });

    const url = Deno.env.get('SUPABASE_URL')!;
    const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
    const admin = createClient(url, service);

    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Não autorizado' }), { status: 401, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } });

    // E163: o dado fica no sistema. A exportacao foi desativada em 29/12; a porta
    // continua respondendo de forma explicita (em vez de sumir para o navegador
    // antigo receber 404 sem explicacao).
    return new Response(
      JSON.stringify({ code: 'EXPORTACAO_DESATIVADA', error: 'Exportacao desativada: os dados ficam no sistema.' }),
      { status: 410, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    return internalErrorResponse(err, getCorrelationId(req), buildCorsHeaders(req), { fn: 'export-data-lake' });
  }
}
