import { buildCorsHeaders } from "../_shared/cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { clientIpFromHeaders } from "../_shared/client-ip.ts";
import { checkRateLimitDB } from "../_shared/rate-limit.ts";
import { getCorrelationId, internalErrorResponse } from "../_shared/errors.ts";
import { invalidJsonResponse, parseContract } from "../_shared/contract.ts";
import { LoginAttemptBodySchema } from "./schema.ts";

// Login pelo servidor, no mesmo desenho do Zapp e do DP:
//   1. limite de pedidos por endereco;
//   2. conta bloqueada nem chega ao Auth (423);
//   3. muitas senhas erradas do mesmo endereco, em qualquer conta, param aqui (429);
//   4. o Auth confere a senha, e quem registra o resultado e esta funcao;
//   5. Auth fora do ar ou mal configurado nao conta como senha errada (503).
// `check` diz se a conta esta bloqueada. `fail` e `success` sao da tela antiga: respondem como `check` e nao gravam nada.

/** O escritorio inteiro sai por um endereco so: folga para varias pessoas errando, sem abrir para tentativa em serie. */
const ERROS_POR_ENDERECO = 30;
const JANELA_MINUTOS = 15;

type Bloqueio = { locked: boolean; attempts: number } & Record<string, unknown>;

/**
 * So estas recusas contam como senha errada. O resto (chave do projeto trocada, login por senha desligado, captcha) e
 * problema nosso: se contasse, travaria a conta de quem digitou certo.
 */
const RECUSAS = new Set(["invalid_credentials", "user_not_found", "email_not_confirmed", "user_banned"]);

function recusouCredencial(erro: { status?: number; code?: string } | null): boolean {
  // 400 sem codigo: resposta de versao antiga do Auth, que so dizia "invalid_grant".
  return erro !== null && (erro.code ? RECUSAS.has(erro.code) : erro.status === 400);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: buildCorsHeaders(req) });
  }

  const correlationId = getCorrelationId(req);
  const responder = (status: number, corpo: unknown) =>
    new Response(JSON.stringify(corpo), {
      status,
      headers: { ...buildCorsHeaders(req), "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  const limiteExcedido = () =>
    responder(429, { code: "RATE_LIMITED", error: "Limite excedido, tente novamente em instantes." });

  try {
    const ip = clientIpFromHeaders(req.headers) ?? "0.0.0.0";
    const rl = await checkRateLimitDB(ip, "login-attempt", undefined, { onError: "deny" });
    if (!rl.allowed) return limiteExcedido();

    let bruto: unknown;
    try {
      bruto = await req.json();
    } catch {
      return invalidJsonResponse(buildCorsHeaders(req));
    }

    const validado = parseContract(LoginAttemptBodySchema, bruto, buildCorsHeaders(req));
    if (!validado.ok) return validado.response;
    const { email, action, password } = validado.data;

    const url = Deno.env.get("SUPABASE_URL")!;
    const semSessao = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
    const servidor = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, semSessao);
    /** Erro do banco para o login: sem saber se a conta esta bloqueada, nao se tenta a senha. */
    const chamar = async (nome: string, args: Record<string, unknown>): Promise<Bloqueio | null> => {
      const { data, error } = await servidor.rpc(nome, args);
      if (error) throw new Error(`${nome}: ${error.message}`);
      return data as Bloqueio | null;
    };

    const bloqueio = await chamar("check_login_lockout", { p_email: email }) ?? { locked: false, attempts: 0 };
    if (action !== "login") return responder(200, bloqueio);
    if (bloqueio.locked) return responder(423, { code: "ACCOUNT_LOCKED", error: "Conta temporariamente bloqueada", ...bloqueio });

    const { count, error: contagemErro } = await servidor.from("login_attempts")
      .select("id", { count: "exact", head: true })
      .eq("ip_address", ip).eq("success", false)
      .gte("created_at", new Date(Date.now() - JANELA_MINUTOS * 60_000).toISOString());
    if (contagemErro) throw new Error(`login_attempts: ${contagemErro.message}`);
    if ((count ?? 0) >= ERROS_POR_ENDERECO) return limiteExcedido();

    const tentativa = {
      p_email: email,
      p_ip_address: ip,
      p_user_agent: (req.headers.get("user-agent") ?? "").slice(0, 500),
    };
    const visitante = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, semSessao);
    const { data: entrada, error: recusa } = await visitante.auth.signInWithPassword({ email, password: password! });

    if (recusa || !entrada.session) {
      if (!recusouCredencial(recusa)) {
        console.error(`[login-attempt ${correlationId}] Auth indisponivel:`, recusa?.status, recusa?.code ?? recusa?.name);
        return responder(503, { code: "AUTH_UNAVAILABLE", error: "O login está indisponível agora. Tente novamente em instantes." });
      }
      const situacao = await chamar("record_failed_login", tentativa) ?? { locked: false, attempts: 1 };
      // A mesma resposta para senha errada, conta que nao existe e e-mail nao confirmado.
      return responder(401, { code: "INVALID_CREDENTIALS", error: "Email ou senha incorretos", ...situacao });
    }

    // A senha estava certa: nao conseguir zerar a contagem nao tira a pessoa do sistema.
    await chamar("record_successful_login", tentativa).catch((erro) =>
      console.error(`[login-attempt ${correlationId}] contagem nao zerada:`, erro)
    );
    const { access_token, refresh_token } = entrada.session;
    return responder(200, { access_token, refresh_token });
  } catch (err) {
    console.error(`[login-attempt ${correlationId}]`, err);
    return internalErrorResponse(req, correlationId);
  }
});
