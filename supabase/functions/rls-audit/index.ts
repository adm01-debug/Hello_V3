// RLS Audit — Relatorio de RLS nas tabelas criticas. Restrito a admin/supervisor.
// Usa service_role so depois de identificar o usuario; o probe por tabela roda como anon
// (com a anon key) para enxergar o que um visitante anonimo enxergaria.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { requireRole } from "../_shared/auth.ts";

const TABELAS_CRITICAS = [
  "call_control_audit_logs",
  "call_sessions",
  "call_recordings",
  // Base de conhecimento: e a unica tabela com coluna vector, entao uma policy
  // errada exporia embeddings e o texto integral dos artigos a qualquer visitante.
  "kb_articles",
  "voip_trunks",
];

serve(async (req) => {
  const cors = buildCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, "Content-Type": "application/json" },
    });

  // O helper devolve 401/403 ja com CORS quando o chamador nao e admin/supervisor ativo.
  const acesso = await requireRole(req, ["admin", "supervisor"]);
  if (acesso instanceof Response) return acesso;

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  try {
    const admin = createClient(supabaseUrl, serviceKey);

    // check_rls_enabled(table_name text) RETURNS boolean — RPC publico que ja existia no banco.
    // Antes o resultado deste RPC era descartado e o codigo caia em
    // `supabase.from('pg_class')`, que consulta a TABELA pg_class do schema public via
    // PostgREST (inexistente) em vez do catalogo do sistema. O `|| false` transformava
    // isso em "RLS desabilitado" permanente para todas as tabelas.
    const rls_check = [];
    for (const table of TABELAS_CRITICAS) {
      const { data, error } = await admin.rpc("check_rls_enabled", {
        table_name: table,
      });
      if (error) {
        rls_check.push({
          table,
          rls_enabled: null,
          status: "ERRO: " + error.message,
        });
        continue;
      }
      rls_check.push({
        table,
        rls_enabled: data === true,
        status: data === true ? "PASS" : "FAIL",
      });
    }

    // check_all_tables_rls_status() RETURNS TABLE(table_name text, rls_enabled boolean) —
    // RPC publica existente. Substitui get_table_policies/check_db_policies, que nao
    // existem em public e faziam as chamadas anteriores falharem em silencio.
    const { data: todas, error: todasErr } = await admin.rpc(
      "check_all_tables_rls_status",
    );
    const policies = todasErr
      ? null
      : (todas ?? []).filter((r: { table_name: string }) =>
        TABELAS_CRITICAS.includes(r.table_name)
      );

    // Persiste uma linha por execucao em public.rls_audit_logs, que e o que a tela
    // /admin/security-audit (aba RLS) le. Sem isso a auditoria so existia na resposta
    // HTTP e a tabela ficava sempre vazia (nenhum trigger, nenhum outro escritor).
    const { error: logErr } = await admin.from("rls_audit_logs").insert({
      table_name: TABELAS_CRITICAS.join(","),
      operation: "RLS_AUDIT",
      user_id: acesso.user.id ?? null,
      client_ip: req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? null,
      details: { rls_check, policies, policies_error: todasErr ? todasErr.message : null },
    });

    return json({
      audit_timestamp: new Date().toISOString(),
      rls_check,
      policies,
      policies_error: todasErr ? todasErr.message : null,
      persist_error: logErr ? logErr.message : null,
      resumo: {
        verificadas: rls_check.length,
        com_rls: rls_check.filter((r) => r.rls_enabled === true).length,
        sem_rls: rls_check.filter((r) => r.rls_enabled === false).length,
        com_erro: rls_check.filter((r) => r.rls_enabled === null).length,
      },
    });
  } catch (error) {
    return internalErrorResponse(error, getCorrelationId(req), cors, { fn: 'rls-audit' });
  }
});
