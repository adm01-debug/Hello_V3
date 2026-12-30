// Contrato de corpo da edge compute-deal-health.
//
// A validacao de corpo acontece em `validateBody(req, ComputeDealHealthBodySchema, ...)`
// (index.ts:35), depois do header `Authorization` (index.ts:21) e do
// `auth.getUser` (index.ts:29-31), entao todo request deste arquivo chega
// autenticado pelo Supabase falso. O 422 do formato unico sai de
// `_shared/validator.ts:110-118`; o 400 INVALID_JSON de `_shared/validator.ts:122-132`.
//
// Cobre o HANDLER, nao so o schema: uma validacao removida de index.ts derruba
// os testes de 422/400 abaixo. Nada toca banco nem rede (`comBackendFalso` troca
// o `fetch` global; o handler vem do `Deno.serve` capturado).
//
// `__tests__/index.test.ts` ja existe nesta pasta e cobre so a aritmetica do
// health score, sem handler — os dois arquivos nao se sobrepoem.
//
// LIMITE CONHECIDO, nao mascarado: `ComputeDealHealthBodySchema`
// (_shared/numeric-body-schemas.ts:29-31) declara `dealId` como
// `z.string().max(100).optional()` — sem `min(1)` e sem obrigatoriedade. Por
// isso nao existe caso de "campo obrigatorio ausente" em 422: corpo `{}` e
// `dealId: ""` caem no 400 legado de index.ts:38, que NAO e o formato unico.
// Os testes marcados com [GAP] fixam esse comportamento de hoje.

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

// Sem elas o `createClient` de index.ts:23-24,29 estoura antes de qualquer
// 422 ser exercitado.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-obviamente-falsa");
// O helper comum de auth (E196) le a chave anonima para validar o JWT.
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/compute-deal-health";
const handler = await capturarHandler(() => import("../index.ts"));

// `deals` precisa devolver UM objeto: `maybeSingle()` em index.ts:40-41 e 404 em
// index.ts:42 quando o negocio nao vem.
const CENARIO = { tabelas: { deals: { body: { id: "deal-1", probability: 60 } } } };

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
Deno.test("compute-deal-health: payload valido responde 200 com healthScore", async () => {
  const res = await chamar({ dealId: "deal-1" });
  assert(res.status !== 422 && res.status !== 400, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(typeof corpo.healthScore, "number");
  // `probability: 60` do cenario chega em factors.probability_score (index.ts:81).
  assertEquals(corpo.factors.probability_score, 60);
});

// 2. Tipo incorreto.
Deno.test("compute-deal-health: dealId de tipo errado devolve 422", async () => {
  for (const valor of [42, true, [], { id: "deal-1" }]) {
    const res = await chamar({ dealId: valor });
    assertEquals(res.status, 422, `dealId ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["dealId"]);
  }
});

// 3. Valor fora do limite.
Deno.test("compute-deal-health: dealId acima de 100 caracteres devolve 422", async () => {
  const res = await chamar({ dealId: "d".repeat(101) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "dealId");
});

Deno.test("compute-deal-health: exatamente 100 caracteres segue aceito", async () => {
  const res = await chamar({ dealId: "d".repeat(100) });
  assertEquals(res.status, 200);
});

// 4. Valor vazio — [GAP] o schema nao tem `min(1)`.
Deno.test("[GAP] compute-deal-health: dealId vazio cai no 400 legado, nao em 422", async () => {
  // _shared/numeric-body-schemas.ts:30 aceita "" (sem min); quem recusa e
  // index.ts:38, com `{ error: "dealId required" }` — nem code nem fields.
  const res = await chamar({ dealId: "" });
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.error, "dealId required");
  assertEquals(corpo.code, undefined);
  assertEquals(corpo.fields, undefined);
});

Deno.test("[GAP] compute-deal-health: corpo {} cai no 400 legado, nao em 422", async () => {
  const res = await chamar({});
  assertEquals(res.status, 400);
  assertEquals((await res.json()).error, "dealId required");
});

Deno.test("[GAP] compute-deal-health: dealId so com espacos segue aceito", async () => {
  // "   " e truthy: passa o guarda de index.ts:38 e vira filtro `.eq("id", "   ")`.
  const res = await chamar({ dealId: "   " });
  assertEquals(res.status, 200);
});

// 5. Corpo que nao e objeto.
Deno.test("compute-deal-health: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("compute-deal-health: corpo nao-JSON devolve 400 INVALID_JSON, nao 500", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("compute-deal-health: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
