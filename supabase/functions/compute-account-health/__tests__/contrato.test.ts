// Contrato de corpo da edge compute-account-health.
//
// A validacao de corpo acontece em `validateBody(req, AccountIdBodySchema, ...)`
// (index.ts:23), depois de `exigirSessao` (index.ts:19-20), entao todo request
// deste arquivo chega autenticado pelo Supabase falso. O 422 do formato unico
// sai de `_shared/validator.ts:110-118`; o 400 INVALID_JSON de
// `_shared/validator.ts:122-132`.
//
// Cobre o HANDLER, nao so o schema: uma validacao removida de index.ts derruba
// os testes de 422/400 abaixo. Nada toca banco nem rede (`comBackendFalso` troca
// o `fetch` global; o handler vem do `Deno.serve` capturado).
//
// LIMITE CONHECIDO, nao mascarado: `AccountIdBodySchema`
// (_shared/numeric-body-schemas.ts:21-23) declara `account_id` como
// `z.string().max(100).optional()` — sem `min(1)` e sem obrigatoriedade. Por
// isso nao existe caso de "campo obrigatorio ausente" em 422: corpo `{}` e
// `account_id: ""` caem no 400 legado de index.ts:26-31, que NAO e o formato
// unico. Os dois testes marcados com [GAP] fixam esse comportamento de hoje
// para que a mudanca apareca se alguem fechar o buraco.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";

/** Isola o ambiente: o valor semeado volta ao original no unload. */
function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

// Sem estas tres o `createClient` de index.ts:33-36 e de `exigirSessao`
// (index.ts:161-165) estoura antes de qualquer 422 ser exercitado.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/compute-account-health";
const handler = await capturarHandler(() => import("../index.ts"));

// `accounts` precisa devolver UM objeto: `maybeSingle()` em index.ts:38-39 e
// `throw` em index.ts:40 quando a conta nao vem.
const CENARIO = { tabelas: { accounts: { body: { id: "acc-1" } } } };

/** Chamada autenticada (o usuario vem do Supabase falso) com o corpo pedido. */
function chamar(corpo?: unknown): Promise<Response> {
  const req = new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    ...(corpo === undefined ? {} : { body: typeof corpo === "string" ? corpo : JSON.stringify(corpo) }),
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
Deno.test("compute-account-health: payload valido responde 200 com health_score", async () => {
  const res = await chamar({ account_id: "acc-1" });
  assert(res.status !== 422 && res.status !== 400, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(typeof corpo.health_score, "number");
  assertEquals(typeof corpo.factors.sentiment, "number");
});

// 2. Tipo incorreto.
Deno.test("compute-account-health: account_id de tipo errado devolve 422", async () => {
  for (const valor of [42, true, [], { id: "acc-1" }]) {
    const res = await chamar({ account_id: valor });
    assertEquals(res.status, 422, `account_id ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["account_id"]);
  }
});

// 3. Valor fora do limite.
Deno.test("compute-account-health: account_id acima de 100 caracteres devolve 422", async () => {
  const res = await chamar({ account_id: "a".repeat(101) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "account_id");
});

Deno.test("compute-account-health: exatamente 100 caracteres segue aceito", async () => {
  const res = await chamar({ account_id: "a".repeat(100) });
  assertEquals(res.status, 200);
});

// 4. Valor vazio — [GAP] o schema nao tem `min(1)`.
Deno.test("[GAP] compute-account-health: account_id vazio cai no 400 legado, nao em 422", async () => {
  // _shared/numeric-body-schemas.ts:22 aceita "" (sem min); quem recusa e
  // index.ts:26-31, com `{ code: "BAD_REQUEST" }` — formato antigo, sem `fields`.
  const res = await chamar({ account_id: "" });
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, "BAD_REQUEST");
  assertEquals(corpo.fields, undefined);
});

Deno.test("[GAP] compute-account-health: corpo {} cai no 400 legado, nao em 422", async () => {
  // `account_id` e `.optional()`: corpo vazio passa pelo schema e so morre no
  // guarda de index.ts:26-31.
  const res = await chamar({});
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, "BAD_REQUEST");
});

Deno.test("[GAP] compute-account-health: account_id so com espacos segue aceito", async () => {
  // "   " e truthy: passa o guarda de index.ts:26 e vira filtro `.eq("id", "   ")`.
  const res = await chamar({ account_id: "   " });
  assertEquals(res.status, 200);
});

// 5. Corpo que nao e objeto.
Deno.test("compute-account-health: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("compute-account-health: corpo nao-JSON devolve 400 INVALID_JSON, nao 500", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("compute-account-health: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
