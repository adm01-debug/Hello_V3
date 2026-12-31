import { buildCorsHeaders } from "../_shared/cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { isIpLiteral } from "../_shared/client-ip.ts";
import { checkRateLimitDB } from "../_shared/rate-limit.ts";
import { getCorrelationId, internalErrorResponse } from "../_shared/errors.ts";
import { invalidJsonResponse, parseContract } from "../_shared/contract.ts";
import { LoginAttemptBodySchema } from "./schema.ts";
import { chavePublica, chaveServico } from "../_shared/chaves.ts";

// Login pelo servidor, no mesmo desenho do Zapp e do DP:
//   1. limite de pedidos por endereco;
//   2. a tentativa e reservada antes de conferir a senha, e ja conta. O banco decide, sob trava, por conta e endereco,
//      por conta e por endereco (login_reservar): pedidos ao mesmo tempo nao passam do limite;
//   3. o Auth confere a senha;
//   4. esta funcao diz ao banco o resultado (login_concluir). Auth fora do ar ou mal configurado nao conta (503).
// `check` diz se a conta esta bloqueada para quem pergunta. `fail` e `success` sao da tela antiga: respondem como `check`.

type Resposta = Record<string, unknown> & { permitido?: boolean; motivo?: string; reserva?: string; locked?: boolean };

/**
 * So estas recusas contam como senha errada. O resto (chave do projeto trocada, login por senha desligado, captcha) e
 * problema nosso: se contasse, travaria a conta de quem digitou certo.
 */
const RECUSAS = new Set(["invalid_credentials", "user_not_found", "email_not_confirmed", "user_banned"]);

function recusouCredencial(erro: { status?: number; code?: string } | null): boolean {
  // 400 sem codigo: resposta de versao antiga do Auth, que so dizia "invalid_grant".
  return erro !== null && (erro.code ? RECUSAS.has(erro.code) : erro.status === 400);
}

/**
 * De onde veio, para contar erros. So vale o endereco que o Cloudflare viu, na entrada do Supabase: `x-forwarded-for` e o que
 * o cliente quiser escrever, e serviria para fugir da contagem ou para se passar pelo endereco da dona da conta.
 */
function enderecoVisto(req: Request): string {
  const visto = req.headers.get("cf-connecting-ip")?.trim() ?? "";
  return isIpLiteral(visto) ? visto : "0.0.0.0";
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
    const ip = enderecoVisto(req);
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
    const servidor = createClient(url, chaveServico()!, semSessao);
    /** Erro do banco para o login: sem reserva, nao se tenta a senha. */
    const chamar = async (nome: string, args: Record<string, unknown>): Promise<Resposta> => {
      const { data, error } = await servidor.rpc(nome, args);
      if (error || !data) throw new Error(`${nome}: ${error?.message ?? "sem resposta"}`);
      return data as Resposta;
    };
    /** O que a pessoa pode saber: por quanto tempo, e quantas tentativas faltam. Nao de onde vieram os erros. */
    const paraATela = ({ permitido: _p, motivo: _m, reserva: _r, ...situacao }: Resposta) => situacao;

    if (action !== "login") return responder(200, paraATela(await chamar("login_situacao", { p_email: email, p_endereco: ip })));

    const vaga = await chamar("login_reservar", { p_email: email, p_endereco: ip, p_navegador: req.headers.get("user-agent") ?? "" });
    if (!vaga.permitido) {
      if (vaga.motivo === "endereco") return limiteExcedido();
      return responder(423, { code: "ACCOUNT_LOCKED", error: "Conta temporariamente bloqueada", ...paraATela(vaga) });
    }
    const concluir = (situacao: "certa" | "errada" | "indisponivel") =>
      chamar("login_concluir", { p_reserva: vaga.reserva, p_situacao: situacao });

    const visitante = createClient(url, chavePublica()!, semSessao);
    const { data: entrada, error: recusa } = await visitante.auth.signInWithPassword({ email, password: password! })
      .catch((erro) => ({ data: { session: null }, error: { status: 0, name: String(erro?.name) } as { status: number; name: string; code?: string } }));

    if (recusa || !entrada.session) {
      if (!recusouCredencial(recusa)) {
        console.error(`[login-attempt ${correlationId}] Auth indisponivel:`, recusa?.status, recusa?.code ?? recusa?.name);
        await concluir("indisponivel").catch((erro) => console.error(`[login-attempt ${correlationId}] reserva ficou contada:`, erro));
        return responder(503, { code: "AUTH_UNAVAILABLE", error: "O login está indisponível agora. Tente novamente em instantes." });
      }
      // A mesma resposta para senha errada, conta que nao existe e e-mail nao confirmado.
      return responder(401, { code: "INVALID_CREDENTIALS", error: "Email ou senha incorretos", ...paraATela(await concluir("errada")) });
    }

    // A senha estava certa: nao conseguir concluir a reserva nao tira a pessoa do sistema.
    await concluir("certa").catch((erro) => console.error(`[login-attempt ${correlationId}] reserva ficou contada:`, erro));
    const { access_token, refresh_token } = entrada.session;
    return responder(200, { access_token, refresh_token });
  } catch (err) {
    console.error(`[login-attempt ${correlationId}]`, err);
    return internalErrorResponse(req, correlationId);
  }
});
