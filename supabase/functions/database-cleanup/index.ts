import { buildCorsHeaders } from "../_shared/cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: buildCorsHeaders(req) });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ code: "UNAUTHORIZED", error: "Missing authorization header" }),
        { status: 401, headers: { ...buildCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnon = Deno.env.get("SUPABASE_ANON_KEY")!;

    const userClient = createClient(supabaseUrl, supabaseAnon, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ code: "UNAUTHORIZED", error: "Unauthorized" }),
        { status: 401, headers: { ...buildCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Check admin role
    const { data: roleData } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .eq("is_active", true)
      .maybeSingle();

    if (!roleData) {
      return new Response(
        JSON.stringify({ code: "FORBIDDEN", error: "Admin access required" }),
        { status: 403, headers: { ...buildCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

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
      user_id: user.id,
      user_email: user.email,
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
});
