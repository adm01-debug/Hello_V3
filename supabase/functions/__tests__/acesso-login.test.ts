// Decisao pura de acesso (achado 9 da E527): IP e pais no servidor, antes do token.
// Espelha as regras do validate-ip e do validate-geo, que passam a valer na entrada.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { decidirAcessoPorIp, restricaoLigada } from "../_shared/acesso-por-ip.ts";
import {
  decidirPaisNoLogin,
  mensagemRecusaLogin,
  paisDaBorda,
  registrarAcessoDoLogin,
  type DecisaoLogin,
} from "../_shared/acesso-login.ts";
import { ipMatchesRange, type WhitelistEntry } from "../_shared/ip-range.ts";

// Mesmo casamento do validate-ip (ponto a ponto), escrito aqui de proposito: o
// teste nao empresta o matcher que a regra usa.
const casar = (ip: string | null, lista: readonly WhitelistEntry[] | null | undefined) =>
  !!ip && (lista ?? []).some((e) => ipMatchesRange(ip, e.ip_address));

const RANGES = [
  { ip_address: "192.0.2.0/24", is_cidr: true },
  { ip_address: "198.51.100.9", is_cidr: false },
];

Deno.test("acesso-login: restricao desligada ou sem linha libera tudo", () => {
  assertEquals(decidirAcessoPorIp(false, null, [], [], casar).permitido, true);
  assertEquals(decidirAcessoPorIp(true, null, RANGES, [], casar).permitido, false);
  assertEquals(restricaoLigada(null), false);
  assertEquals(restricaoLigada({ enabled: "true" }), false);
  assertEquals(restricaoLigada({ enabled: true }), true);
});

Deno.test("acesso-login: IP da lista global (CIDR ou literal) ou da lista do usuario passa; fora barra", () => {
  assertEquals(decidirAcessoPorIp(true, "192.0.2.7", RANGES, [], casar).permitido, true);
  assertEquals(decidirAcessoPorIp(true, "198.51.100.9", [{ ip_address: "198.51.100.9" }], [], casar).permitido, true);
  // Literal no meio de outras faixas tambem casa.
  assertEquals(decidirAcessoPorIp(true, "198.51.100.9", RANGES, [], casar).permitido, true);
  // Lista global nao vazia e o allowlist do ambiente: a do usuario nao fura isso.
  const fora = decidirAcessoPorIp(true, "203.0.113.5", RANGES, [{ ip_address: "203.0.113.5" }], casar);
  assertEquals([fora.permitido, fora.motivo], [false, "IP not in whitelist"]);
  // Sem lista global, vale a lista do usuario.
  assertEquals(decidirAcessoPorIp(true, "203.0.113.5", [], [{ ip_address: "203.0.113.5" }], casar).permitido, true);
  // Listas vazias: tudo barrado com a restricao ligada.
  assertEquals(decidirAcessoPorIp(true, "192.0.2.7", null, undefined, casar).permitido, false);
});

Deno.test("acesso-login: pais da borda e validado (Vercel ou Cloudflare, nunca lixo)", () => {
  assertEquals(paisDaBorda(new Headers({ "cf-ipcountry": "br" })), "BR");
  assertEquals(paisDaBorda(new Headers({ "x-vercel-ip-country": "PT" })), "PT");
  assertEquals(paisDaBorda(new Headers({ "cf-ipcountry": "BRASIL" })), null);
  assertEquals(paisDaBorda(new Headers({ "cf-ipcountry": "T1" })), null);
  assertEquals(paisDaBorda(new Headers()), null);
});

/** Cliente falso minimo: cada consulta devolve a resposta configurada para a tabela. */
function servidorFalso(tabelas: Record<string, { data: unknown; error?: unknown }>, gravadas: Record<string, unknown[]>) {
  const construtor = (nome: string) => {
    const resposta = tabelas[nome] ?? { data: [] };
    const q: Record<string, unknown> = {};
    for (const m of ["select", "eq", "limit", "order"]) q[m] = () => q;
    q.maybeSingle = () => Promise.resolve(resposta);
    q.single = () => Promise.resolve(resposta);
    q.insert = (linha: unknown) => {
      (gravadas[nome] ??= []).push(linha);
      return Promise.resolve({ error: null });
    };
    q.then = (ok: (v: unknown) => unknown, erro?: (e: unknown) => unknown) => Promise.resolve(resposta).then(ok, erro);
    return q;
  };
  return { from: construtor } as unknown as Parameters<typeof decidirPaisNoLogin>[0];
}

const LEITURA = { ip: "192.0.2.7", pais: "US", paisNome: "Estados Unidos", regiao: "", cidade: "", userAgent: "teste" };

Deno.test("acesso-login: allowlist e blocklist decidem pelo pais; invalido ou erro fecha", async () => {
  const g = {};
  const allow = servidorFalso({
    geo_settings: { data: { enabled: true, mode: "allowlist", log_blocked_attempts: false, notify_on_block: false } },
    geo_restrictions: { data: [{ country_code: "BR" }] },
  }, g);
  const barrado = await decidirPaisNoLogin(allow, "US");
  assertEquals([barrado.permitido, barrado.motivo, barrado.acaoGeo], [false, "GEO_BLOCKED", "blocked"]);
  assertEquals((await decidirPaisNoLogin(allow, "BR")).permitido, true);
  // Pais desconhecido nao bloqueia em allowlist.
  assertEquals((await decidirPaisNoLogin(allow, null)).permitido, true);

  const block = servidorFalso({
    geo_settings: { data: { enabled: true, mode: "blocklist", log_blocked_attempts: false, notify_on_block: false } },
    geo_restrictions: { data: [{ country_code: "KP" }] },
  }, g);
  assertEquals((await decidirPaisNoLogin(block, "KP")).motivo, "GEO_BLOCKED");
  assertEquals((await decidirPaisNoLogin(block, "US")).permitido, true);

  const invalido = servidorFalso({ geo_settings: { data: { enabled: true, mode: "blacklist", log_blocked_attempts: false, notify_on_block: false } } }, g);
  assertEquals((await decidirPaisNoLogin(invalido, "BR")).motivo, "GEO_BLOCKED");
  assertEquals((await decidirPaisNoLogin(invalido, null)).motivo, "GEO_BLOCKED");

  const desligado = servidorFalso({ geo_settings: { data: { enabled: false, mode: "allowlist", log_blocked_attempts: false, notify_on_block: false } } }, g);
  assertEquals((await decidirPaisNoLogin(desligado, "US")).permitido, true);

  const erroLista = servidorFalso({
    geo_settings: { data: { enabled: true, mode: "allowlist", log_blocked_attempts: false, notify_on_block: false } },
    geo_restrictions: { data: null, error: { message: "fora" } },
  }, g);
  assertEquals((await decidirPaisNoLogin(erroLista, "BR")).motivo, "ACCESS_CHECK_UNAVAILABLE");
  const erroSettings = servidorFalso({ geo_settings: { data: null, error: { message: "fora" } } }, g);
  assertEquals((await decidirPaisNoLogin(erroSettings, "BR")).motivo, "ACCESS_CHECK_UNAVAILABLE");
});

Deno.test("acesso-login: registro grava bloqueio de IP, geo e alerta conforme a configuracao", async () => {
  const gravadas: Record<string, unknown[]> = {};
  const servidor = servidorFalso({ geo_settings: { data: { log_blocked_attempts: true, notify_on_block: true } } }, gravadas);
  const decisao: DecisaoLogin = {
    permitido: false, motivo: "GEO_BLOCKED", pais: "US", paisNome: "Estados Unidos", regiao: "CA", cidade: "LA",
    logGeo: "geo_blocked", acaoGeo: "blocked",
  };
  await registrarAcessoDoLogin(servidor, decisao, { userId: "u1", email: "a@b.com" }, LEITURA);
  assertEquals(gravadas.geo_access_logs.length, 1);
  assertEquals(gravadas.security_alerts.length, 1);
  assertEquals(gravadas.blocked_access_logs, undefined);
  assertEquals((gravadas.geo_access_logs[0] as Record<string, unknown>).action, "blocked");
  assertEquals((gravadas.security_alerts[0] as Record<string, unknown>).alert_type, "geo_blocked");

  // Permitido nao gera alerta; bloqueio de IP vai para blocked_access_logs sem geo.
  const gravadas2: Record<string, unknown[]> = {};
  const servidor2 = servidorFalso({ geo_settings: { data: { log_blocked_attempts: true, notify_on_block: true } } }, gravadas2);
  await registrarAcessoDoLogin(servidor2, { permitido: true, motivo: null, pais: "BR", paisNome: "", regiao: "", cidade: "", logGeo: "allowed", acaoGeo: "allowed" }, { userId: "u1", email: null }, LEITURA);
  assertEquals([gravadas2.geo_access_logs.length, gravadas2.security_alerts, gravadas2.blocked_access_logs], [1, undefined, undefined]);

  const gravadas3: Record<string, unknown[]> = {};
  await registrarAcessoDoLogin(servidorFalso({ geo_settings: { data: { log_blocked_attempts: false, notify_on_block: false } } }, gravadas3), decisao, { userId: "u1", email: null }, LEITURA);
  assertEquals([gravadas3.geo_access_logs, gravadas3.security_alerts], [undefined, undefined]);
});

Deno.test("acesso-login: mensagem unica ao cliente nao revela IP, pais nem configuracao", () => {
  for (const motivo of ["GEO_BLOCKED", "IP_BLOCKED", "ACCESS_CHECK_UNAVAILABLE"] as const) {
    const msg = mensagemRecusaLogin(motivo);
    assertEquals(msg.length > 10, true);
    assertEquals(/US|BR|192\.0\.2|allowlist|blocklist/i.test(msg), false);
  }
});

Deno.test("acesso-login: fails closed quando a leitura da trava falha", async () => {
  // Banco fora nas tabelas de IP: nao ha como dizer que o IP e permitido.
  const { decidirAcessoDoLogin, decidirIpNoLogin } = await import("../_shared/acesso-login.ts");
  const servidor = servidorFalso({ user_ip_restrictions: { data: null, error: { message: "fora" } } }, {});
  const r = await decidirIpNoLogin(servidor, "u1", "192.0.2.7");
  assertEquals([r.permitido, r.motivo], [false, "ACCESS_CHECK_UNAVAILABLE"]);
  // Sem usuario (sessao sem id) a trava de IP nao se aplica.
  assertEquals((await decidirIpNoLogin(servidor, null, "192.0.2.7")).permitido, true);
  // Restricao ligada, listas com erro: fecha.
  const servidor2 = servidorFalso({ user_ip_restrictions: { data: { enabled: true } }, ip_whitelist: { data: null, error: { message: "x" } } }, {});
  assertEquals((await decidirIpNoLogin(servidor2, "u1", "192.0.2.7")).motivo, "ACCESS_CHECK_UNAVAILABLE");
  const servidor3 = servidorFalso({ user_ip_restrictions: { data: { enabled: true } }, ip_whitelist: { data: [] }, user_allowed_ips: { data: null, error: { message: "x" } } }, {});
  assertEquals((await decidirIpNoLogin(servidor3, "u1", "192.0.2.7")).motivo, "ACCESS_CHECK_UNAVAILABLE");
  // Pais e decidido depois do IP: IP barrado nem le geo.
  const servidor4 = servidorFalso({ user_ip_restrictions: { data: { enabled: true } }, ip_whitelist: { data: [] }, user_allowed_ips: { data: [] }, geo_settings: { data: null, error: { message: "nao deveria ler" } } }, {});
  const decisao = await decidirAcessoDoLogin(servidor4, "u1", LEITURA);
  assertEquals([decisao.permitido, decisao.motivo], [false, "IP_BLOCKED"]);
});
