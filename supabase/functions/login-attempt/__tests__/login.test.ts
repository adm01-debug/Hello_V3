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
  /** Resposta de login_reservar; sem ela, a tentativa e permitida. */
  vaga?: unknown;
  situacao?: unknown;
  auth?: () => Response | Promise<Response>;
  /** Trecho da URL que o banco responde com erro. */
  quebra?: string;
  limite?: boolean;
  cabecalhos?: Record<string, string>;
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
    if (nome === "login_situacao") return Response.json(m.situacao ?? { locked: false, attempts: 0 });
    if (nome === "login_reservar") return Response.json(m.vaga ?? { permitido: true, reserva: "r1" });
    if (nome === "auth:token") return await (m.auth ?? (() => Response.json(SESSAO)))();
    if (nome === "login_concluir") return Response.json({ locked: false, attempts: 1, remaining_attempts: 4 });
    return Response.json(null);
  }) as typeof fetch;
  try {
    const res = await handler(new Request("http://local/x", {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": "navegador", ...(m.cabecalhos ?? { "cf-connecting-ip": "192.0.2.7" }) },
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

const concluida = (r: { corpos: Record<string, unknown> }) => r.corpos["login_concluir"];

Deno.test("senha certa: devolve a sessao, sem guardar em cache, e conclui a reserva", async () => {
  const r = await entrar();
  assertEquals([r.status, r.corpo, r.cache], [200, { access_token: "tk-acesso", refresh_token: "tk-renova" }, "no-store"]);
  assertEquals(r.feito, ["login_reservar", "auth:token", "login_concluir"]);
  assertEquals(r.corpos["login_reservar"], { p_email: "ana@teste.local", p_endereco: "192.0.2.7", p_navegador: "navegador" });
  assertEquals(concluida(r), { p_reserva: "r1", p_situacao: "certa" });
});

Deno.test("o endereco e o que o Cloudflare viu, e nao o que o cliente escreveu", async () => {
  const forjados = { "x-forwarded-for": "198.51.100.1", "x-real-ip": "198.51.100.1" };
  const de = async (cabecalhos: Record<string, string>) => (((await entrar({ cabecalhos })).corpos["login_reservar"]) as { p_endereco: string }).p_endereco;
  assertEquals(await de({ ...forjados, "cf-connecting-ip": "192.0.2.7" }), "192.0.2.7");
  assertEquals(await de(forjados), "0.0.0.0");
  assertEquals(await de({ ...forjados, "cf-connecting-ip": "casa.exemplo/api" }), "0.0.0.0");
});

Deno.test("senha errada: 401 com quantas faltam", async () => {
  const r = await entrar({ auth: recusa(400) });
  assertEquals([r.status, r.corpo], [401, { code: "INVALID_CREDENTIALS", error: "Email ou senha incorretos", locked: false, attempts: 1, remaining_attempts: 4 }]);
  assertEquals(concluida(r), { p_reserva: "r1", p_situacao: "errada" });
});

Deno.test("conta inexistente, nao confirmada ou suspensa respondem igual a senha errada", async () => {
  const base = await entrar({ auth: recusa(400) });
  for (const code of ["user_not_found", "email_not_confirmed", "user_banned"]) {
    const r = await entrar({ auth: recusa(400, code) });
    assertEquals([r.status, r.corpo, concluida(r)], [base.status, base.corpo, concluida(base)], code);
  }
});

Deno.test("bloqueada: 423 com o tempo, sem dizer o motivo nem chegar ao Auth", async () => {
  for (const motivo of ["conta", "conta_e_endereco"]) {
    const r = await entrar({ vaga: { permitido: false, locked: true, attempts: 6, remaining_seconds: 90, motivo } });
    assertEquals([r.status, r.corpo, r.feito], [423, { code: "ACCOUNT_LOCKED", error: "Conta temporariamente bloqueada", locked: true, attempts: 6, remaining_seconds: 90 }, ["login_reservar"]]);
  }
});

Deno.test("muitas senhas erradas do mesmo endereco: 429, sem chegar ao Auth", async () => {
  const r = await entrar({ vaga: { permitido: false, locked: false, attempts: 0, motivo: "endereco" } });
  assertEquals([r.status, r.corpo.code, r.feito], [429, "RATE_LIMITED", ["login_reservar"]]);
});

Deno.test("limite de pedidos do endereco: 429 antes de ler qualquer coisa", async () => {
  const r = await entrar({ limite: false });
  assertEquals([r.status, r.feito], [429, []]);
});

Deno.test("Auth no formato antigo, sem codigo: 400 conta como senha errada", async () => {
  const r = await entrar({ auth: () => Response.json({ error: "invalid_grant", error_description: "Invalid login credentials" }, { status: 400 }) });
  assertEquals([r.status, concluida(r)], [401, { p_reserva: "r1", p_situacao: "errada" }]);
});

Deno.test("Auth fora do ar ou mal configurado: 503, e a reserva deixa de contar", async () => {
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
    assertEquals([r.status, r.corpo.code, concluida(r)], [503, "AUTH_UNAVAILABLE", { p_reserva: "r1", p_situacao: "indisponivel" }]);
  }
});

Deno.test("banco fora: sem reserva, nao tenta a senha", async () => {
  for (const quebra of ["login_reservar", "check_rate_limit"]) {
    const r = await entrar({ quebra });
    assertEquals([r.status >= 429, r.feito.includes("auth:token")], [true, false], quebra);
  }
  // Senha certa entra mesmo que a reserva nao se conclua; senha errada nao vira acerto.
  assertEquals((await entrar({ quebra: "login_concluir" })).status, 200);
  assertEquals((await entrar({ quebra: "login_concluir", auth: recusa(400) })).status, 500);
  assertEquals((await entrar({ quebra: "login_concluir", auth: recusa(500, "x") })).status, 503);
});

Deno.test("sem senha, ou longa demais: 422 no campo, sem chegar ao banco", async () => {
  for (const password of [undefined, "", "x".repeat(257)]) {
    const r = await pedir({ action: "login", email: "ana@teste.local", password });
    assertEquals([r.status, r.corpo.fields[0].field, r.feito], [422, "password", []]);
  }
});

Deno.test("check, e fail e success da tela antiga: so dizem a situacao de quem pergunta", async () => {
  for (const action of ["check", "fail", "success"]) {
    const r = await pedir({ action, email: "ana@teste.local" }, { situacao: { locked: true, attempts: 5, remaining_seconds: 60, motivo: "conta" } });
    assertEquals([r.status, r.corpo, r.feito], [200, { locked: true, attempts: 5, remaining_seconds: 60 }, ["login_situacao"]], action);
    assertEquals(r.corpos["login_situacao"], { p_email: "ana@teste.local", p_endereco: "192.0.2.7" });
  }
});
