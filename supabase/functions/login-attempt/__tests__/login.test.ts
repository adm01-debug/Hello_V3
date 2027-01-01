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
  /** Trava de IP/pais do achado 9 da E527: sem eles, tudo liberado. */
  ipRestricao?: unknown;
  listaIp?: unknown;
  geo?: unknown;
  geoPaises?: unknown;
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
    if (nome === "user_ip_restrictions") return Response.json(m.ipRestricao ?? []);
    if (nome === "ip_whitelist" || nome === "user_allowed_ips") return Response.json(m.listaIp ?? []);
    if (nome === "geo_settings") return Response.json(m.geo ?? []);
    if (nome === "geo_restrictions") return Response.json(m.geoPaises ?? []);
    if (nome === "blocked_access_logs" || nome === "geo_access_logs" || nome === "security_alerts") return Response.json({});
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
    return {
      status: res.status,
      corpo: JSON.parse(texto),
      feito: feito.filter((f) => !["check_rate_limit", "rate_limit_logs", "user_ip_restrictions", "ip_whitelist", "user_allowed_ips", "geo_settings", "geo_restrictions"].includes(f)),
      corpos,
      cache: res.headers.get("cache-control"),
    };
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


// ---------------------------------------------------------------- achado 9 da E527
// A senha certa nao basta: IP e pais sao decididos no servidor, ANTES de o token
// existir. Barrado, NENHUM token sai, a reserva vira "indisponivel" (nao e senha
// errada, nao pode alimentar o bloqueio por tentativas) e o motivo vai no corpo.
const LIGADO = [{ user_id: "u1", enabled: true }];
const GEO_PERMITINDO = { geo: [{ enabled: true, mode: "allowlist", log_blocked_attempts: true, notify_on_block: true }], geoPaises: [{ country_code: "BR" }] };

Deno.test("IP barrado: 403 IP_BLOCKED, nenhum token, reserva nao conta como senha errada", async () => {
  // Restricao ligada, listas vazias e IP fora: o usuario nao sai daqui com sessao.
  const r = await entrar({ ipRestricao: LIGADO });
  assertEquals(r.status, 403);
  assertEquals(r.corpo.code, "IP_BLOCKED");
  assertEquals("access_token" in r.corpo, false);
  assertEquals(concluida(r), { p_reserva: "r1", p_situacao: "indisponivel" });
  assertEquals(r.corpos["login_concluir"] !== undefined && (r.corpos["login_concluir"] as { p_situacao: string }).p_situacao === "certa", false);
});

Deno.test("IP liberado pela lista global (inclusive CIDR) ou pela lista do usuario", async () => {
  const peloGlobal = await entrar({ ipRestricao: LIGADO, listaIp: [{ ip_address: "192.0.2.0/24", is_cidr: true }] });
  assertEquals([peloGlobal.status, peloGlobal.corpo.access_token], [200, "tk-acesso"]);
  // `listaIp` responde as duas consultas (global e do usuario): vale como permitido em qualquer uma.
  const peloUsuario = await entrar({ ipRestricao: LIGADO, listaIp: [{ ip_address: "192.0.2.7", is_cidr: false }] });
  assertEquals([peloUsuario.status, peloUsuario.corpo.access_token], [200, "tk-acesso"]);
});

Deno.test("IP barrado: a tentativa fica em blocked_access_logs", async () => {
  const r = await entrar({ ipRestricao: LIGADO });
  assertEquals(r.status, 403);
  const gravado = r.corpos["blocked_access_logs"] as Record<string, unknown>;
  assertEquals(gravado.ip_address, "192.0.2.7");
  assertEquals(gravado.reason, "IP not in whitelist");
});

Deno.test("IP fora da lista com a restricao DESLIGADA passa", async () => {
  const r = await entrar({ ipRestricao: [{ user_id: "u1", enabled: false }] });
  assertEquals([r.status, r.corpo.access_token], [200, "tk-acesso"]);
});

Deno.test("pais fora do allowlist: 403 GEO_BLOCKED antes do token, com log e alerta", async () => {
  const r = await entrar({ cabecalhos: { "cf-connecting-ip": "192.0.2.7", "cf-ipcountry": "US" }, ...GEO_PERMITINDO });
  assertEquals([r.status, r.corpo.code, "access_token" in r.corpo], [403, "GEO_BLOCKED", false]);
  assertEquals(concluida(r), { p_reserva: "r1", p_situacao: "indisponivel" });
  const log = r.corpos["geo_access_logs"] as Record<string, unknown>;
  assertEquals([log.action, log.country_code, log.ip_address], ["blocked", "US", "192.0.2.7"]);
  const alerta = r.corpos["security_alerts"] as Record<string, unknown>;
  assertEquals(alerta.alert_type, "geo_blocked");
});

Deno.test("pais no allowlist passa e registra allowed; pais desconhecido nao bloqueia", async () => {
  const r = await entrar({ cabecalhos: { "cf-connecting-ip": "192.0.2.7", "cf-ipcountry": "BR" }, ...GEO_PERMITINDO });
  assertEquals([r.status, r.corpo.access_token], [200, "tk-acesso"]);
  assertEquals((r.corpos["geo_access_logs"] as Record<string, unknown>).action, "allowed");

  const semPais = await entrar({ ...GEO_PERMITINDO });
  assertEquals([semPais.status, semPais.corpo.access_token], [200, "tk-acesso"]);
});

Deno.test("blocklist: pais listado e barrado; fora dela passa", async () => {
  const geo = [{ enabled: true, mode: "blocklist", log_blocked_attempts: true, notify_on_block: false }];
  const barrado = await entrar({ cabecalhos: { "cf-connecting-ip": "192.0.2.7", "cf-ipcountry": "KP" }, geo, geoPaises: [{ country_code: "KP" }] });
  assertEquals([barrado.status, barrado.corpo.code], [403, "GEO_BLOCKED"]);
  const livre = await entrar({ cabecalhos: { "cf-connecting-ip": "192.0.2.7", "cf-ipcountry": "BR" }, geo, geoPaises: [{ country_code: "KP" }] });
  assertEquals([livre.status, livre.corpo.access_token], [200, "tk-acesso"]);
});

Deno.test("geo desligado: pais fora nao bloqueia", async () => {
  const r = await entrar({ cabecalhos: { "cf-connecting-ip": "192.0.2.7", "cf-ipcountry": "US" }, geo: [{ enabled: false, mode: "allowlist", log_blocked_attempts: true, notify_on_block: true }], geoPaises: [{ country_code: "BR" }] });
  assertEquals([r.status, r.corpo.access_token], [200, "tk-acesso"]);
});

Deno.test("erro ao ler a trava: 503 ACCESS_CHECK_UNAVAILABLE, sem token", async () => {
  const r = await entrar({ quebra: "geo_settings" });
  // `quebra` responde 500 para a tabela; a leitura da trava falha e fecha.
  assertEquals(r.status, 503);
  assertEquals(r.corpo.code, "ACCESS_CHECK_UNAVAILABLE");
  assertEquals("access_token" in r.corpo, false);
});
