// Handler de voip-failover-notifier, separado de `index.ts` so para ser testavel:
// `index.ts` chama `serve(...)` no topo do modulo, entao importa-lo em teste
// subiria uma porta de verdade. O corpo veio inteiro de `index.ts`, sem uma linha
// de logica alterada — so a mudanca de transporte.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { VoipFailoverNotifierBodySchema } from "../_shared/numeric-body-schemas.ts";
import { validateBody } from "../_shared/validator.ts";
import { requireCronToken } from "../_shared/auth.ts";
import { mesmaString } from "../_shared/constant-time.ts";
import { chaveServico } from "../_shared/chaves.ts";

export const handler = async (req: Request): Promise<Response> => {
  const cors = buildCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = chaveServico()!;
    const authHeader = req.headers.get("Authorization") ?? "";

    // Endpoint interno: usa service_role e grava notificacao para terceiros.
    // Sem esta checagem qualquer anonimo poderia injetar notificacoes nos agentes.
    // Aceita duas provas: o token dedicado FAILOVER_NOTIFY_TOKEN (comparacao em
    // tempo constante) ou o service_role como bearer (uso legado do cron).
    const porToken = await requireCronToken(req, "FAILOVER_NOTIFY_TOKEN");
    if (porToken !== true) {
      const expected = `Bearer ${supabaseKey}`;
      if (!mesmaString(authHeader, expected)) {
        return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: "Unauthorized" }), {
          status: 401, headers: { ...cors, "Content-Type": "application/json" }
        });
      }
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const validation = await validateBody(req, VoipFailoverNotifierBodySchema, buildCorsHeaders(req), { endpoint: 'voip-failover-notifier' });
    if (validation.errorResponse) return validation.errorResponse;
    const { failed_trunk_id, backup_trunk_id, reason } = validation.data!;

    // 1. Busca detalhes dos troncos
    const { data: failedTrunk } = await supabase.from("voip_trunks").select("name").eq("id", failed_trunk_id).single();
    const { data: backupTrunk } = await supabase.from("voip_trunks").select("name").eq("id", backup_trunk_id).single();

    // 2. Busca agentes afetados
    const { data: assignments } = await supabase
      .from("agent_trunk_assignments")
      .select("agent_id")
      .eq("trunk_id", backup_trunk_id); 

    const agentIds = assignments?.map(a => a.agent_id) || [];

    if (agentIds.length > 0) {
      // 3. Insere notificações na tabela (que deve disparar Realtime)
      const notifications = agentIds.map(id => ({
        user_id: id,
        title: "⚠️ Failover VoIP Ativo",
        message: `Linha "${failedTrunk?.name}" falhou (${reason}). Você foi migrado automaticamente para "${backupTrunk?.name}".`,
        type: "warning",
        category: "voip_failover",
        metadata: { failed_trunk_id, backup_trunk_id }
      }));

      const { error: notifyInsertErr } = await supabase.from("notifications").insert(notifications);
      if (notifyInsertErr) console.error('voip-failover-notifier: falha ao criar notificacoes de failover', notifyInsertErr);
    }

    return new Response(JSON.stringify({ success: true, notified_count: agentIds.length }), {
      headers: { ...cors, "Content-Type": "application/json" }
    });
  } catch (e) {
    return internalErrorResponse(e, getCorrelationId(req), cors, { fn: 'voip-failover-notifier' });
  }
};
