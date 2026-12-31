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
    const results: Record<string, string> = {};

    // 1. Clean expired WebAuthn challenges
    const { error: challengeErr } = await supabase.rpc("cleanup_expired_challenges");
    results.webauthn_challenges = challengeErr ? `error: ${challengeErr.message}` : "cleaned";

    // 2. A mesma limpeza da rotina da noite: quem decide o que pode sair e o banco.
    const { error: limpezaErr } = await supabase.rpc("cleanup_old_logs");
    results.medidas_tecnicas = limpezaErr ? `error: ${limpezaErr.message}` : "cleaned";

    // Alerta, tentativa de login e bloqueio de conta sao registro: nao se apagam (regra do dono).

    // Log cleanup event
    const { error: cleanupAuditErr } = await supabase.from("audit_logs").insert({
      user_id: acesso.user.id,
      user_email: acesso.user.email,
      action: "database_cleanup",
      resource_type: "system",
      details: results,
    });
    if (cleanupAuditErr) console.error('database-cleanup: falha ao auditar limpeza', cleanupAuditErr);

    return new Response(
      JSON.stringify({ success: true, message: "Database cleanup completed", results }),
      { headers: { ...buildCorsHeaders(req), "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Database cleanup error:", err);
    return new Response(
      JSON.stringify({ code: "INTERNAL_ERROR", error: "Internal server error" }),
      { status: 500, headers: { ...buildCorsHeaders(req), "Content-Type": "application/json" } }
    );
  }
}
