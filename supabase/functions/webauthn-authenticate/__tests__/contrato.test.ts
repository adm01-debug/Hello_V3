// Contrato de corpo da edge webauthn-authenticate.
//
// A validacao acontece em index.ts:34 (`validateBody` com
// `WebauthnAuthBodySchema`, de `_shared/numeric-body-schemas.ts:119`), DEPOIS do
// freio de taxa (index.ts:19-32). Por isso o cenario deixa `check_rate_limit`
// responder `allowed: true` (padrao de `comBackendFalso`) — com 429 nenhum 422
// seria exercitado. A ordem das checagens da edge nao muda aqui.
//
// ATENCAO ao desenho do schema: os seis campos sao `.optional()`
// (numeric-body-schemas.ts:120-125), entao NAO existe "campo obrigatorio
// ausente" nesta edge: `{}` passa no schema e e barrado logo depois, pelo
// `throw new Error('Missing required fields')` de index.ts:37-39, que o catch
// transforma em 400 `{ success: false, error }`. Os testes abaixo fixam essa
// fronteira, para ninguem trocar um pelo outro sem perceber.
//
// Nada toca banco, rede nem cripto de producao: `comBackendFalso` troca o
// `fetch` global e o handler vem do `Deno.serve` capturado.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { WebauthnAuthBodySchema } from "../../_shared/numeric-body-schemas.ts";

/** Isola o ambiente: o valor semeado volta ao original no unload. */
function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

// `checkRateLimitDB` (_shared/rate-limit.ts:40-42) le as duas com `!`.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-obviamente-falsa");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/webauthn-authenticate";
const DESAFIO = "desafio-de-teste";

/** base64url de um clientDataJSON coerente, para o payload valido ir ate a cripto. */
function base64Url(texto: string): string {
  return btoa(texto).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const CLIENT_DATA = base64Url(JSON.stringify({
  type: "webauthn.get",
  challenge: DESAFIO,
  origin: "https://hello-v3.vercel.app",
}));

const VALIDO = {
  credentialId: "cred-0001",
  clientDataJSON: CLIENT_DATA,
  authenticatorData: base64Url("a".repeat(40)),
  signature: base64Url("assinatura-que-nao-fecha"),
};

// Passkey e desafio existentes: o payload valido passa da validacao e chega a
// verificacao criptografica (index.ts:92), que recusa — e e esse 400 com
// mensagem propria que prova que o 422 ficou para tras.
const CENARIO = {
  tabelas: {
    user_passkeys: {
      body: { id: "pk-1", user_id: "u-alvo-1", public_key: base64Url("chave-falsa"), counter: 3 },
    },
    webauthn_challenges: {
      body: {
        id: "ch-1",
        challenge: DESAFIO,
        expires_at: new Date(Date.now() + 3_600_000).toISOString(),
      },
    },
  },
};

const handler = await capturarHandler(() => import("../index.ts"));

function chamar(body?: unknown): Promise<Response> {
  const req = new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
  });
  return comBackendFalso(CENARIO, () => handler(req) as Promise<Response>);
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
Deno.test("webauthn-authenticate: payload valido passa no schema", () => {
  const r = WebauthnAuthBodySchema.safeParse(VALIDO);
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.credentialId, "cred-0001");
});

Deno.test("webauthn-authenticate (handler): payload valido passa da validacao e chega a cripto", async () => {
  const res = await chamar(VALIDO);
  // 400 do catch (index.ts:219-230), NAO o 400 de JSON invalido: a mensagem so
  // existe depois de `verificarAssercao` (index.ts:105), muito alem do 422.
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.success, false);
  assert(
    String(corpo.error).startsWith("Passkey invalida ("),
    `payload valido nao chegou a verificacao: ${JSON.stringify(corpo)}`,
  );
  assert(corpo.code !== INVALID_JSON_CODE, "payload valido virou INVALID_JSON");
});

// 2. Nao ha campo obrigatorio: `{}` passa no schema e para no throw do handler.
Deno.test("webauthn-authenticate: schema nao tem campo obrigatorio (os seis sao optional)", () => {
  // numeric-body-schemas.ts:120-125 — `{}` e payload valido PARA O SCHEMA.
  assertEquals(WebauthnAuthBodySchema.safeParse({}).success, true);
});

Deno.test("webauthn-authenticate (handler): corpo vazio nao e 422, e o 400 'Missing required fields'", async () => {
  const res = await chamar({});
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.success, false);
  assertEquals(corpo.error, "Missing required fields");
});

Deno.test("webauthn-authenticate (handler): signature ausente tambem para no 400 do handler", async () => {
  const { signature: _ignorado, ...semAssinatura } = VALIDO;
  const res = await chamar(semAssinatura);
  assertEquals(res.status, 400);
  assertEquals((await res.json()).error, "Missing required fields");
});

// 3. Tipo incorreto.
Deno.test("webauthn-authenticate (handler): credentialId de tipo errado devolve 422", async () => {
  for (const valor of [42, true, [], { id: 1 }]) {
    const res = await chamar({ ...VALIDO, credentialId: valor });
    assertEquals(res.status, 422, `credentialId ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "credentialId");
  }
});

Deno.test("webauthn-authenticate (handler): varios campos de tipo errado saem no mesmo 422", async () => {
  const res = await chamar({
    credentialId: 1,
    clientDataJSON: 2,
    authenticatorData: [],
    signature: {},
    userId: 3,
    email: true,
  });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(
    corpo.fields.map((f: { field: string }) => f.field).sort(),
    ["authenticatorData", "clientDataJSON", "credentialId", "email", "signature", "userId"],
  );
});

// 4. Valor vazio: aceito pelo schema, barrado pelo handler (index.ts:37).
Deno.test("webauthn-authenticate (handler): credentialId vazio para no 400, nao no 422", async () => {
  const res = await chamar({ ...VALIDO, credentialId: "" });
  assert(res.status !== 422, `credentialId "" virou 422: ${res.status}`);
  assertEquals(res.status, 400);
  assertEquals((await res.json()).error, "Missing required fields");
});

Deno.test("webauthn-authenticate (handler): credentialId so com espacos segue para a busca da passkey", async () => {
  // "   " e truthy: passa o guarda de index.ts:37 e consulta o banco. Nao e 422.
  const res = await chamar({ ...VALIDO, credentialId: "   " });
  assert(res.status !== 422, `credentialId "   " virou 422: ${res.status}`);
  assertEquals(res.status, 400);
  assert(
    String((await res.json()).error).startsWith("Passkey invalida ("),
    "credentialId com espacos nao chegou a verificacao",
  );
});

// 5. Valor acima dos limites do schema.
Deno.test("webauthn-authenticate (handler): credentialId acima de 500 caracteres devolve 422", async () => {
  const res = await chamar({ ...VALIDO, credentialId: "x".repeat(501) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "credentialId");
});

Deno.test("webauthn-authenticate (handler): authenticatorData e signature acima de 4000 devolvem 422", async () => {
  for (const campo of ["authenticatorData", "signature"] as const) {
    const res = await chamar({ ...VALIDO, [campo]: "x".repeat(4_001) });
    assertEquals(res.status, 422, `${campo} longo demais nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, campo);
  }
});

Deno.test("webauthn-authenticate (handler): clientDataJSON acima de 20000 caracteres devolve 422", async () => {
  const res = await chamar({ ...VALIDO, clientDataJSON: "x".repeat(20_001) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "clientDataJSON");
});

// 6. Corpo que nao e objeto.
Deno.test("webauthn-authenticate (handler): corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 7. Corpo que nem e JSON.
Deno.test("webauthn-authenticate (handler): corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("webauthn-authenticate (handler): corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
