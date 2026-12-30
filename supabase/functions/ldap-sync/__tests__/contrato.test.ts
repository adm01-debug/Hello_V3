// Contrato de corpo da edge ldap-sync.
//
// A validacao acontece em handler.ts (`validateBody` com `LdapSyncBodySchema`,
// de `_shared/numeric-body-schemas.ts:108`), DEPOIS do 401 de Authorization, do
// 401 de sessao e do 403 de admin. Por isso todo teste manda Authorization e o
// cenario responde papel admin em `get_user_role` — sem isso o 422 nunca seria
// exercitado. A ordem das checagens da edge nao muda aqui.
//
// O corpo da edge foi movido de `index.ts` para `handler.ts` nesta etapa (o
// `serve()` do std no topo do modulo subiria uma porta se o teste importasse
// `index.ts`); nenhuma linha de logica mudou.
//
// ATENCAO ao desenho do schema: os tres campos de topo sao `.optional()`
// (numeric-body-schemas.ts:109-111), entao NAO existe "campo obrigatorio
// ausente": `{}` passa e cai no default `action = 'get-config'`. Tambem nao ha
// enum: acao desconhecida nao e 422, e o 400 `Ação desconhecida` do fim do
// handler. O `config` e `.passthrough()` de proposito (A-129): chave extra la
// dentro PRECISA continuar passando. O que resta de falha de corpo e: tipo
// errado (inclusive aninhado), string longa demais, corpo nao-objeto e corpo
// nao-JSON.
//
// Nada toca banco, LDAP nem rede: `comBackendFalso` troca o `fetch` global e
// nenhum caso aqui chega a abrir cliente LDAP.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { LdapSyncBodySchema } from "../../_shared/numeric-body-schemas.ts";

/** Isola o ambiente: o valor semeado volta ao original no unload. */
function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

// handler.ts le SUPABASE_URL e SUPABASE_ANON_KEY com `!`; sem elas o createClient
// estoura e o catch generico devolveria 500 em vez do 422.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-obviamente-falsa");

// Import DINAMICO, depois do `semear`: `handler.ts:9` le SUPABASE_SERVICE_ROLE_KEY
// no topo do modulo (`const SERVICE_KEY`), e um `import` estatico seria avaliado
// antes do ambiente estar semeado — o createClient do admin estouraria com
// "supabaseKey is required" e tudo viraria 500 em vez de 422.
const { handler } = await import("../handler.ts");

const URL_FN = "https://test.invalid/functions/v1/ldap-sync";

// E196: papel admin em `get_user_role`: sem isso o handler para no 403 antes da
// validacao.
const CENARIO = { rpc: { get_user_role: { body: "admin" } } };

function chamar(body?: unknown): Promise<Response> {
  const req = new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
  });
  return comBackendFalso(CENARIO, () => handler(req));
}

/** Consistencia do formato unico: code, message e todo item de fields preenchido. */
// deno-lint-ignore no-explicit-any
function assertFormatoUnico(corpo: any) {
  assertEquals(corpo.code, VALIDATION_ERROR_CODE);
  assertEquals(corpo.message, VALIDATION_ERROR_MESSAGE);
  assert(Array.isArray(corpo.fields), "fields precisa ser lista");
  assert(corpo.fields.length > 0, "fields nunca pode vir vazio");
  for (const campo of corpo.fields) {
    assert(typeof campo.field === "string" && campo.field.length > 0, `field vazio: ${JSON.stringify(campo)}`);
    assert(typeof campo.message === "string" && campo.message.length > 0, `message vazia: ${JSON.stringify(campo)}`);
    assert(typeof campo.error === "string" && campo.error.length > 0, `error vazio: ${JSON.stringify(campo)}`);
  }
}

// 1. Payload valido.
Deno.test("ldap-sync: payload valido passa no schema", () => {
  const r = LdapSyncBodySchema.safeParse({
    action: "save-config",
    config: { serverUrl: "ldap.test.invalid", port: "389", useTLS: false, fieldMapping: { name: "cn" } },
    password: "segredo-de-teste",
  });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.config?.serverUrl, "ldap.test.invalid");
});

Deno.test("ldap-sync (handler): action get-config responde 200 com a configuracao", async () => {
  const res = await chamar({ action: "get-config" });
  assertEquals(res.status, 200);
  const corpo = await res.json();
  // DEFAULT_CONFIG de handler.ts, sem nada em system_settings.
  assertEquals(corpo.config.searchFilter, "(objectClass=person)");
  assertEquals(corpo.config.hasPassword, false);
  // O nome do segredo do Vault nunca sai no corpo.
  assertEquals(corpo.config.vaultSecretName, undefined);
});

Deno.test("ldap-sync (handler): action save-config com config aninhada responde 200", async () => {
  const res = await chamar({
    action: "save-config",
    config: { serverUrl: "ldap.test.invalid", baseDn: "dc=test,dc=invalid", useTLS: true },
  });
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.saved, true);
  assertEquals(corpo.config.serverUrl, "ldap.test.invalid");
  assertEquals(corpo.config.useTLS, true);
});

Deno.test("ldap-sync: chave extra dentro de config segue aceita (passthrough, A-129)", () => {
  // numeric-body-schemas.ts:117 — strip silencioso perderia configuracao.
  const r = LdapSyncBodySchema.safeParse({ config: { campoNovoDoPainel: "valor" } });
  assertEquals(r.success, true);
  if (r.success) {
    assertEquals((r.data.config as Record<string, unknown>).campoNovoDoPainel, "valor");
  }
});

// 2. Nao ha campo obrigatorio: `{}` e payload valido de ponta a ponta.
Deno.test("ldap-sync: schema nao tem campo obrigatorio (os tres de topo sao optional)", () => {
  // numeric-body-schemas.ts:108-112 — `{}` e payload valido PARA O SCHEMA.
  assertEquals(LdapSyncBodySchema.safeParse({}).success, true);
});

Deno.test("ldap-sync (handler): corpo vazio nao e 422 — cai no default get-config", async () => {
  const res = await chamar({});
  assert(res.status !== 422, `corpo vazio virou 422: ${res.status}`);
  assertEquals(res.status, 200);
  assertEquals((await res.json()).config.searchFilter, "(objectClass=person)");
});

Deno.test("ldap-sync (handler): acao desconhecida nao e 422, e o 400 'Ação desconhecida'", async () => {
  // Nao ha enum no schema: qualquer string de ate 30 chars passa a validacao.
  const res = await chamar({ action: "fazer-cafe" });
  assert(res.status !== 422, `acao desconhecida virou 422: ${res.status}`);
  assertEquals(res.status, 400);
  assertEquals((await res.json()).error, "Ação desconhecida: fazer-cafe");
});

Deno.test("ldap-sync (handler): save-config sem config e o 400 do handler, nao 422", async () => {
  const res = await chamar({ action: "save-config" });
  assert(res.status !== 422, `save-config sem config virou 422: ${res.status}`);
  assertEquals(res.status, 400);
  assertEquals((await res.json()).error, "config é obrigatório");
});

// 3. Tipo incorreto, no topo e aninhado.
Deno.test("ldap-sync (handler): action de tipo errado devolve 422", async () => {
  for (const valor of [42, true, [], { action: "get-config" }]) {
    const res = await chamar({ action: valor });
    assertEquals(res.status, 422, `action ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["action"]);
  }
});

Deno.test("ldap-sync (handler): config de tipo errado devolve 422 apontando config", async () => {
  for (const valor of ["uma-string", 42, [], true]) {
    const res = await chamar({ action: "save-config", config: valor });
    assertEquals(res.status, 422, `config ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "config");
  }
});

Deno.test("ldap-sync (handler): campo aninhado de tipo errado aponta o caminho completo", async () => {
  const res = await chamar({ action: "save-config", config: { useTLS: "sim", serverUrl: 1 } });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(
    corpo.fields.map((f: { field: string }) => f.field).sort(),
    ["config.serverUrl", "config.useTLS"],
  );
});

Deno.test("ldap-sync (handler): fieldMapping com valor nao-string aponta a chave", async () => {
  const res = await chamar({ action: "save-config", config: { fieldMapping: { name: 42 } } });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "config.fieldMapping.name");
});

Deno.test("ldap-sync (handler): password de tipo errado devolve 422", async () => {
  const res = await chamar({ action: "encrypt-password", password: 123456 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "password");
});

// 4. Valor vazio: aceito pelo schema, tratado pelo handler.
Deno.test("ldap-sync (handler): password vazia nao e 422 — e o `saved: false` do handler", async () => {
  const res = await chamar({ action: "encrypt-password", password: "" });
  assert(res.status !== 422, `password "" virou 422: ${res.status}`);
  assertEquals(res.status, 200);
  assertEquals((await res.json()).saved, false);
});

Deno.test("ldap-sync (handler): action vazia nao e 422 — cai no 400 de acao desconhecida", async () => {
  // "" nao aciona o default (`??` so pega null/undefined) e nao casa com nenhum ramo.
  const res = await chamar({ action: "" });
  assert(res.status !== 422, `action "" virou 422: ${res.status}`);
  assertEquals(res.status, 400);
  assertEquals((await res.json()).error, "Ação desconhecida: ");
});

// 5. Valores acima dos limites do schema.
Deno.test("ldap-sync (handler): action acima de 30 caracteres devolve 422", async () => {
  const res = await chamar({ action: "x".repeat(31) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "action");
});

Deno.test("ldap-sync (handler): password acima de 512 caracteres devolve 422", async () => {
  const res = await chamar({ action: "encrypt-password", password: "x".repeat(513) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "password");
});

Deno.test("ldap-sync (handler): config.serverUrl acima de 255 e baseDn acima de 500 devolvem 422", async () => {
  const res = await chamar({
    action: "save-config",
    config: { serverUrl: "x".repeat(256), baseDn: "y".repeat(501) },
  });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(
    corpo.fields.map((f: { field: string }) => f.field).sort(),
    ["config.baseDn", "config.serverUrl"],
  );
});

// 6. Corpo que nao e objeto.
Deno.test("ldap-sync (handler): corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 7. Corpo que nem e JSON.
Deno.test("ldap-sync (handler): corpo nao-JSON devolve 400 INVALID_JSON, nao 500", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("ldap-sync (handler): corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
