// Login pelo servidor: quem confere a senha e registra o resultado e a funcao. Handler real, com banco e Auth falsos.
import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";

const antes: Record<string, string | undefined> = {};
for (const [k, v] of Object.entries({ SUPABASE_URL: "http://banco.invalid", SUPABASE_SERVICE_ROLE_KEY: "chave-servico", SUPABASE_ANON_KEY: "chave-publica" })) {
  antes[k] = Deno.env.get(k);
  Deno.env.set(k, v);
}
addEventListener("unload", () => {
  for (const [k, v] of Object.entries(antes)) v === undefined ? Deno.env.delete(k) : Deno.env.set(k, v);
});
const handler = await capturarHandler(() => import("../index.ts"));

const SENHA = "senha-secreta-do-teste";
const SESSAO = { access_token: "tk-acesso", refresh_token: "tk-renova", expires_in: 3600, token_type: "bearer", user: { id: "u1", aud: "authenticated" } };
const recusa = (status: number, code = "invalid_credentials") => () => Response.json({ code: status, error_code: code, msg: "x" }, { status });

type Mundo = {
  bloqueio?: unknown;
  errosDoEndereco?: number;
  auth?: () => Response | Promise<Response>;
  falha?: unknown;
  /** Trecho da URL que o banco responde com erro. */
  quebra?: string;
  limite?: boolean;
};

async function pedir(corpo: unknown, m: Mundo = {}) {
  const feito: string[] = [];
  const corpos: Record<string, unknown> = {};
  const logs: string[] = [];
  const [original, erroOriginal] = [globalThis.fetch, console.error];
  console.error = (...a: unknown[]) => void logs.push(a.map((x) => x instanceof Error ? x.message : JSON.stringify(x)).join(" "));
  globalThis.fetch = (async (alvo: Request | URL | string, init?: RequestInit) => {
    const req = new Request(alvo, init);
    const u = new URL(req.url);
    const nome = u.pathname.replace("/rest/v1/rpc/", "").replace("/rest/v1/", "").replace("/auth/v1/", "auth:");
    feito.push(nome);
    corpos[nome] = await req.text().then((t) => (t ? JSON.parse(t) : u.search));
    if (m.quebra && nome.includes(m.quebra)) return Response.json({ message: "banco fora" }, { status: 500 });
    if (nome === "check_rate_limit") return Response.json({ allowed: m.limite ?? true });
    if (nome === "check_login_lockout") return Response.json(m.bloqueio ?? { locked: false, attempts: 0 });
    if (nome === "login_attempts") return new Response(null, { headers: { "content-range": `*/${m.errosDoEndereco ?? 0}` } });
    if (nome === "auth:token") return await (m.auth ?? (() => Response.json(SESSAO)))();
    if (nome === "record_failed_login") return Response.json(m.falha ?? { locked: false, attempts: 1, remaining_attempts: 4 });
    return Response.json(null);
  }) as typeof fetch;
  try {
    const res = await handler(new Request("http://local/x", {
      method: "POST",
      headers: { "content-type": "application/json", "x-real-ip": "192.0.2.7", "user-agent": "navegador" },
      body: JSON.stringify(corpo),
    })) as Response;
    const texto = await res.text();
    // A senha so pode ir ao Auth.
    assert(!texto.includes(SENHA) && !logs.join("\n").includes(SENHA), "senha na resposta ou no log");
    for (const [nome, c] of Object.entries(corpos)) if (nome !== "auth:token") assert(!JSON.stringify(c).includes(SENHA), `senha em ${nome}`);
    return { status: res.status, corpo: JSON.parse(texto), feito: feito.filter((f) => f !== "check_rate_limit" && f !== "rate_limit_logs"), corpos, cache: res.headers.get("cache-control") };
  } finally {
    globalThis.fetch = original;
    console.error = erroOriginal;
  }
}
const entrar = (m?: Mundo) => pedir({ action: "login", email: " Ana@Teste.local ", password: SENHA }, m);

Deno.test("senha certa: devolve a sessao, sem guardar em cache, e zera a contagem", async () => {
  const r = await entrar();
  assertEquals([r.status, r.corpo, r.cache], [200, { access_token: "tk-acesso", refresh_token: "tk-renova" }, "no-store"]);
  assertEquals(r.feito, ["check_login_lockout", "login_attempts", "auth:token", "record_successful_login"]);
  assertEquals(r.corpos["record_successful_login"], { p_email: "ana@teste.local", p_ip_address: "192.0.2.7", p_user_agent: "navegador" });
});

Deno.test("senha errada: 401 com quantas faltam, registrada com o endereco do pedido", async () => {
  const r = await entrar({ auth: recusa(400) });
  assertEquals([r.status, r.corpo.code, r.corpo.remaining_attempts], [401, "INVALID_CREDENTIALS", 4]);
  assertEquals(r.feito.at(-1), "record_failed_login");
  assertEquals((r.corpos["record_failed_login"] as { p_ip_address: string }).p_ip_address, "192.0.2.7");
});

Deno.test("conta inexistente, nao confirmada ou suspensa respondem igual a senha errada", async () => {
  const base = await entrar({ auth: recusa(400) });
  for (const code of ["user_not_found", "email_not_confirmed", "user_banned"]) {
    const r = await entrar({ auth: recusa(400, code) });
    assertEquals([r.status, r.corpo], [base.status, base.corpo], code);
  }
});

Deno.test("conta bloqueada nao chega ao Auth nem conta de novo", async () => {
  const r = await entrar({ bloqueio: { locked: true, attempts: 6, remaining_seconds: 90 } });
  assertEquals([r.status, r.corpo.code, r.corpo.remaining_seconds, r.feito], [423, "ACCOUNT_LOCKED", 90, ["check_login_lockout"]]);
});

Deno.test("muitas senhas erradas do mesmo endereco: 429, sem tentar a senha nem contar na conta", async () => {
  const r = await entrar({ errosDoEndereco: 30 });
  assertEquals([r.status, r.corpo.code, r.feito], [429, "RATE_LIMITED", ["check_login_lockout", "login_attempts"]]);
  const filtro = decodeURIComponent(String(r.corpos["login_attempts"]));
  assert(filtro.includes("ip_address=eq.192.0.2.7") && filtro.includes("success=eq.false") && filtro.includes("created_at=gte."), filtro);
  assertEquals((await entrar({ errosDoEndereco: 29 })).status, 200);
});

Deno.test("limite de pedidos do endereco: 429 antes de ler qualquer coisa", async () => {
  const r = await entrar({ limite: false });
  assertEquals([r.status, r.feito], [429, []]);
});

Deno.test("Auth no formato antigo, sem codigo: 400 conta como senha errada", async () => {
  const r = await entrar({ auth: () => Response.json({ error: "invalid_grant", error_description: "Invalid login credentials" }, { status: 400 }) });
  assertEquals([r.status, r.feito.at(-1)], [401, "record_failed_login"]);
});

Deno.test("Auth fora do ar ou mal configurado nao conta como senha errada", async () => {
  for (
    const auth of [
      recusa(500, "unexpected_failure"),
      recusa(503, "x"),
      recusa(429, "over_request_rate_limit"),
      () => Promise.reject(new TypeError("rede")),
      // Configuracao errada: a senha pode estar certa.
      recusa(401, "no_authorization"),
      recusa(422, "email_provider_disabled"),
      recusa(400, "captcha_failed"),
      () => Response.json({ message: "Invalid API key" }, { status: 401 }),
    ]
  ) {
    const r = await entrar({ auth });
    assertEquals([r.status, r.corpo.code], [503, "AUTH_UNAVAILABLE"]);
    assertEquals(r.feito.some((f) => f.startsWith("record_")), false);
  }
});

Deno.test("banco fora: sem saber do bloqueio, nao tenta a senha", async () => {
  for (const quebra of ["check_login_lockout", "login_attempts", "check_rate_limit"]) {
    const r = await entrar({ quebra });
    assertEquals([r.status >= 429, r.feito.includes("auth:token")], [true, false], quebra);
  }
  assertEquals((await entrar({ quebra: "record_failed_login", auth: recusa(400) })).status, 500);
  // Senha certa entra mesmo que a contagem nao zere.
  assertEquals((await entrar({ quebra: "record_successful_login" })).status, 200);
});

Deno.test("sem senha, ou longa demais: 422 no campo, sem chegar ao banco", async () => {
  for (const password of [undefined, "", "x".repeat(257)]) {
    const r = await pedir({ action: "login", email: "ana@teste.local", password });
    assertEquals([r.status, r.corpo.fields[0].field, r.feito], [422, "password", []]);
  }
});

Deno.test("tela antiga: check, fail e success so dizem se a conta esta bloqueada", async () => {
  for (const action of ["check", "fail", "success"]) {
    const r = await pedir({ action, email: "ana@teste.local" }, { bloqueio: { locked: false, attempts: 3 } });
    assertEquals([r.status, r.corpo, r.feito], [200, { locked: false, attempts: 3 }, ["check_login_lockout"]], action);
  }
});
