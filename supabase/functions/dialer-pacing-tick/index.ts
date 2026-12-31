// Tick do discador preditivo — invocado por pg_cron a cada minuto ou manualmente.
import { buildCorsHeaders } from "../_shared/cors.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { tokenCronValido, tokenDoBearer } from "../_shared/cron-db-token.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { chavePublica, chaveServico } from "../_shared/chaves.ts";

Deno.serve(async (req) => {
  const CORS = buildCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS });
  }

  const url = Deno.env.get("SUPABASE_URL")!;
  const service = chaveServico()!;

  const negado = await exigirPermissao(req, url, service, CORS);
  if (negado) return negado;

  try {
    const supabase = createClient(url, service);
    const { data, error } = await supabase.rpc("apply_predictive_pacing");
    if (error) throw error;

    return new Response(JSON.stringify(data ?? {}), {
      headers: { ...CORS, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (err) {
    return internalErrorResponse(err, getCorrelationId(req), CORS, { fn: 'dialer-pacing-tick' });
  }
});

// Sem isso a anon key publica bastava para reajustar o ritmo de discagem de todas
// as campanhas ativas. Aceita o cron (token dedicado) ou admin/supervisor.
async function exigirPermissao(
  req: Request,
  supabaseUrl: string,
  serviceKey: string,
  cors: Record<string, string>,
): Promise<Response | null> {
  const negar = (status: number, msg: string) =>
    new Response(JSON.stringify({ code: "BAD_REQUEST", error: msg }), {
      status,
      headers: { ...cors, "Content-Type": "application/json" },
    });

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return negar(401, "Nao autorizado");

  const adminClient = createClient(supabaseUrl, serviceKey);
  // Caminho do cron: o token mora no Vault e quem confere e o banco
  // (public.token_cron_valido).
  const veioDoCron = await tokenCronValido(
    adminClient,
    tokenDoBearer(authHeader),
    "dialer_cron_token",
  );
  if (veioDoCron) return null;

  const comoUsuario = createClient(
    supabaseUrl,
    chavePublica() ?? "",
    { global: { headers: { Authorization: authHeader } } },
  );
  const { data: { user }, error } = await comoUsuario.auth.getUser();
  if (error || !user) return negar(401, "Nao autorizado");

  const { data: isAdmin } = await adminClient.rpc("is_admin_user", { _user_id: user.id });
  if (!isAdmin) {
    return negar(403, "Acesso negado");
  }
  return null;
}
