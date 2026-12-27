// Contrato de corpo da edge compute-adherence.
//
// A validacao de corpo acontece em `validateBody(req, ComputeAdherenceBodySchema, ...)`
// (index.ts:35), depois do `Authorization: Bearer` (index.ts:20-22) e do
// `auth.getUser` (index.ts:30-32), entao todo request deste arquivo chega
// autenticado pelo Supabase falso. O 422 do formato unico sai de
// `_shared/validator.ts:110-118`; o 400 INVALID_JSON de `_shared/validator.ts:122-132`.
//
// Cobre o HANDLER, nao so o schema: uma validacao removida de index.ts derruba
// os testes de 422/400 abaixo. Nada toca banco nem rede (`comBackendFalso` troca
// o `fetch` global; o handler vem do `Deno.serve` capturado).
//
// LIMITES CONHECIDOS, nao mascarados:
// 1. `ComputeAdherenceBodySchema` (_shared/numeric-body-schemas.ts:25-38) tem
//    `date` opcional: corpo `{}` e legitimo (index.ts:38 usa a data de hoje),
//    entao nao ha caso de "campo obrigatorio ausente".
// 2. `""` continua passando: index.ts:38 troca `""` pela data de hoje. Qualquer
//    outro texto que nao seja uma data AAAA-MM-DD valida sai em 422 pelo
//    `refine` do schema; o teste [GAP] que resta e so o do vazio.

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

// Sem as duas o `createClient` de index.ts:24-28 estoura antes de qualquer 422
// ser exercitado.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/compute-adherence";
const handler = await capturarHandler(() => import("../index.ts"));

// Uma escala, para o 200 sair com um agente em `adherence` e nao com objeto vazio.
const CENARIO = {
  tabelas: {
    agent_shifts: {
      body: [{ agent_name: "Ana", start_time: "09:00:00", end_time: "18:00:00", break_minutes: 60 }],
    },
  },
};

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
Deno.test("compute-adherence: payload valido responde 200 com a aderencia do dia", async () => {
  const res = await chamar({ date: "2026-12-01" });
  assert(res.status !== 422 && res.status !== 400, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.date, "2026-12-01");
  assertEquals(Object.keys(corpo.adherence), ["Ana"]);
  assertEquals(typeof corpo.generated_at, "string");
});

Deno.test("compute-adherence: corpo {} usa a data de hoje e responde 200", async () => {
  // index.ts:38 — `date` e opcional de propósito; corpo vazio nao e erro.
  const res = await chamar({});
  assertEquals(res.status, 200);
  assertEquals((await res.json()).date, new Date().toISOString().split("T")[0]);
});

// 2. Tipo incorreto.
Deno.test("compute-adherence: date de tipo errado devolve 422", async () => {
  for (const valor of [20261201, true, ["2026-12-01"], { date: "2026-12-01" }]) {
    const res = await chamar({ date: valor });
    assertEquals(res.status, 422, `date ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["date"]);
  }
});

// 3. Valor fora do limite.
Deno.test("compute-adherence: date acima de 40 caracteres devolve 422", async () => {
  const res = await chamar({ date: "2".repeat(41) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "date");
});

// 4. Valor vazio ([GAP] do `||` de index.ts:38) e texto que nao e data (422).
Deno.test("[GAP] compute-adherence: date vazia nao vira 422, vira a data de hoje", async () => {
  // `""` e falsy: index.ts:38 (`body.date || hoje`) troca em silencio.
  const res = await chamar({ date: "" });
  assertEquals(res.status, 200);
  assertEquals((await res.json()).date, new Date().toISOString().split("T")[0]);
});

Deno.test("compute-adherence: date fora do formato AAAA-MM-DD devolve 422 apontando date", async () => {
  // O `refine` de _shared/numeric-body-schemas.ts:33-36 recusa na entrada. Antes
  // o texto seguia cru ate `new Date(`${date}T00:00:00.000Z`)` (index.ts:63):
  // Invalid Date fazia `toISOString()` (index.ts:69) estourar RangeError, que o
  // catch de index.ts:97 transformava em 500 INTERNAL_ERROR.
  for (const date of ["   ", "ontem", "31/12/2026"]) {
    const res = await chamar({ date });
    assertEquals(res.status, 422, `date ${JSON.stringify(date)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "date");
  }
});

// 5. Corpo que nao e objeto.
Deno.test("compute-adherence: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("compute-adherence: corpo nao-JSON devolve 400 INVALID_JSON, nao 500", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("compute-adherence: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
