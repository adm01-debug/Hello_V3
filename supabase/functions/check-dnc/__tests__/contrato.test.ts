// Contrato de corpo da edge check-dnc.
//
// A entrada da ALLOWLIST_TESTE dizia "CheckDncBodySchema (../_shared/numeric-body-schemas.ts)
// consumido por validateBody() em index.ts:35" — confere (index.ts:7 importa o schema,
// index.ts:35 chama validateBody), e o 422 do formato unico vem de
// `_shared/validator.ts:88-131`. Faltava a matriz de casos, que e o que este arquivo cobre,
// exercitando o HANDLER (nao so o schema).
//
// Cuidado de contrato: `CheckDncBodySchema` (numeric-body-schemas.ts:47-49) tem UM campo,
// `phone`, e ele e `.optional()` sem `.min(1)`. Logo NAO existe "campo obrigatorio ausente"
// nem 422 para string vazia nesta edge: corpo `{}` e `phone: ""` passam pelo contrato e
// morrem na regra de negocio de `index.ts:38-39` (400 `{ error: "phone é obrigatório" }`).
// Os testes abaixo cobram esse comportamento real em vez de inventar um 422 que a edge
// nao da.
//
// Nada toca banco nem rede: `comBackendFalso` troca o `fetch` global e o handler vem do
// `Deno.serve` capturado por `capture-handler.ts`.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { CheckDncBodySchema } from "../../_shared/numeric-body-schemas.ts";

/** Isola o ambiente: o valor semeado volta ao original no unload. */
function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

// Sem estas duas o `createClient` de index.ts:29 estoura antes de qualquer validacao.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/check-dnc";
const handler = await capturarHandler(() => import("../index.ts"));

/**
 * Chamada autenticada: index.ts:22-33 exige `Authorization` e um usuario de
 * `auth.getUser()` ANTES da validacao de corpo — o Supabase falso responde
 * `/auth/v1/user`, entao o teste chega no `validateBody`.
 */
function chamar(body?: unknown): Promise<Response> {
  const req = new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
  });
  return comBackendFalso(
    { rpc: { check_dnc: { body: true } } },
    () => handler(req) as Promise<Response>,
  );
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
Deno.test("check-dnc: payload valido passa no schema", () => {
  const r = CheckDncBodySchema.safeParse({ phone: "+5511999999999" });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.phone, "+5511999999999");
});

Deno.test("check-dnc (handler): payload valido responde 200 com o veredito do banco", async () => {
  const res = await chamar({ phone: "+5511999999999" });
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.phone, "+5511999999999");
  assertEquals(corpo.blocked, true);
});

// 2. "Campo obrigatorio ausente" nao existe aqui: `phone` e optional
//    (numeric-body-schemas.ts:48). O corpo vazio passa o contrato e cai na regra
//    de negocio de index.ts:38-39.
Deno.test("check-dnc (handler): corpo vazio nao vira 422 — cai no 400 de negocio", async () => {
  const res = await chamar({});
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.error, "phone é obrigatório");
});

// 3. Tipo incorreto.
Deno.test("check-dnc (handler): phone de tipo errado devolve 422 apontando phone", async () => {
  for (const valor of [42, true, [], { numero: "1" }]) {
    const res = await chamar({ phone: valor });
    assertEquals(res.status, 422, `phone ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["phone"]);
  }
});

// 4. Valor vazio: aceito pelo contrato, recusado pelo negocio.
Deno.test("check-dnc (handler): phone vazio ou so com espaco cai no 400 de negocio", async () => {
  for (const phone of ["", "   "]) {
    assertEquals(CheckDncBodySchema.safeParse({ phone }).success, true);
    const res = await chamar({ phone });
    assertEquals(res.status, 400, `phone ${JSON.stringify(phone)} nao virou 400`);
    const corpo = await res.json();
    assertEquals(corpo.error, "phone é obrigatório");
  }
});

// 5. Valor fora do limite (nao ha enum neste schema; ha o teto de 30 caracteres).
Deno.test("check-dnc (handler): phone acima de 30 caracteres devolve 422", async () => {
  const res = await chamar({ phone: "9".repeat(31) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "phone");
});

Deno.test("check-dnc: exatamente 30 caracteres segue aceito", () => {
  assertEquals(CheckDncBodySchema.safeParse({ phone: "9".repeat(30) }).success, true);
});

// 6. Corpo que nao e objeto.
Deno.test("check-dnc (handler): corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 7. Corpo que nem e JSON.
Deno.test("check-dnc (handler): corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("check-dnc (handler): corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
