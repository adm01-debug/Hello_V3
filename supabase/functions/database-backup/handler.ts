// Corpo da funcao separado de `index.ts` so para ser testavel: `index.ts` chama
// `Deno.serve` no topo do modulo, entao importa-lo em teste subiria uma porta.
// O corpo veio inteiro de `index.ts`; alem do transporte, entrou so a conferencia
// de papel do chamador pelo helper comum (E196).
import { buildCorsHeaders } from "../_shared/cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireRole } from "../_shared/auth.ts";
import { chaveServico } from "../_shared/chaves.ts";

export async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: buildCorsHeaders(req) });
  }

  try {
    const acesso = await requireRole(req, ["admin"]);
    if (acesso instanceof Response) return acesso;
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      chaveServico()!,
    );
    const tables = [
      "agents", "contacts", "call_sessions", "call_recordings",
      "call_transcriptions", "call_summaries", "call_analyses",
      "badges", "agent_badges", "agent_weekly_stats",
      "coaching_recommendations", "scheduled_callbacks",
      "dialer_campaigns", "dialer_queue", "audit_logs",
      "security_alerts", "user_profiles", "user_roles",
    ];

    const counts: Record<string, number> = {};

    for (const table of tables) {
      const { count, error } = await supabase
        .from(table)
        .select("*", { count: "exact", head: true });
      
      if (!error && count !== null) {
        counts[table] = count;
      }
    }

    const backupMetadata = {
      timestamp: new Date().toISOString(),
      tables: counts,
      totalRecords: Object.values(counts).reduce((sum, c) => sum + c, 0),
      status: "completed",
      triggered_by: acesso.user.email,
    };

    const { error: backupAuditErr } = await supabase.from("audit_logs").insert({
      user_id: acesso.user.id,
      user_email: acesso.user.email,
      action: "database_backup",
      resource_type: "system",
      details: backupMetadata,
    });
    if (backupAuditErr) console.error('database-backup: falha ao auditar backup', backupAuditErr);

    return new Response(
      JSON.stringify({ success: true, backup: backupMetadata }),
      { headers: { ...buildCorsHeaders(req), "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Database backup error:", err);
    return new Response(
      JSON.stringify({ code: "INTERNAL_ERROR", error: "Internal server error" }),
      { status: 500, headers: { ...buildCorsHeaders(req), "Content-Type": "application/json" } }
    );
  }
}
