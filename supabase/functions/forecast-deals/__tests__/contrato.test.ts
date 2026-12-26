// Contrato de corpo da edge forecast-deals.
//
// A validacao de corpo acontece em `validateBody(req, ForecastDealsBodySchema, ...)`
// (index.ts:34), depois do header `Authorization` (index.ts:20) e do
// `auth.getUser` (index.ts:28-30), entao todo request deste arquivo chega
// autenticado pelo Supabase falso. O 422 do formato unico sai de
// `_shared/validator.ts:110-118`; o 400 INVALID_JSON de `_shared/validator.ts:122-132`.
//
// Cobre o HANDLER, nao so o schema: uma validacao removida de index.ts derruba
// os testes de 422/400 abaixo. Nada toca banco nem rede (`comBackendFalso` troca
// o `fetch` global; o handler vem do `Deno.serve` capturado).
//
// LIMITES CONHECIDOS, nao mascarados:
// 1. `ForecastDealsBodySchema` (_shared/numeric-body-schemas.ts:17-19) e
//    `period: z.string().max(20).optional()` — sem obrigatoriedade e sem enum,
//    enquanto `interface Body` em index.ts:7 declara "week" | "month" |
//    "quarter". Valor fora desse conjunto NAO vira 422: index.ts:37 cai no
//    default de 30 dias calado. Os testes [GAP] fixam isso.
// 2. Corpo `{}` e legitimo aqui (index.ts:36 usa `= "month"`), entao nao ha caso
//    de "campo obrigatorio ausente".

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

// Sem as duas o `createClient` de index.ts:22-23,28 estoura antes de qualquer
// 422 ser exercitado.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/forecast-deals";
const handler = await capturarHandler(() => import("../index.ts"));

// Uma oportunidade aberta, para o 200 sair com numeros e nao com pipeline zero.
const CENARIO = {
  tabelas: {
    deals: {
      body: [
        { id: "deal-1", name: "Negocio 1", value_cents: 100000, probability: 80, stage: "proposal", expected_close_date: "2099-01-01", health_score: 70, currency: "BRL" },
      ],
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
Deno.test("forecast-deals: payload valido responde 200 com o forecast", async () => {
  const res = await chamar({ period: "week" });
  assert(res.status !== 422 && res.status !== 400, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.period, "week");
  assertEquals(corpo.total_deals, 1);
  assertEquals(corpo.total_pipeline_cents, 100000);
  // 0.8*0.7 + 0.7*0.3 = 0.77 sobre 100000 (index.ts:48-53).
  assertEquals(corpo.weighted_forecast_cents, 77000);
});

Deno.test("forecast-deals: corpo {} usa o default 'month' e responde 200", async () => {
  // index.ts:36 — `period` e opcional de propósito; corpo vazio nao e erro.
  const res = await chamar({});
  assertEquals(res.status, 200);
  assertEquals((await res.json()).period, "month");
});

// 2. Tipo incorreto.
Deno.test("forecast-deals: period de tipo errado devolve 422", async () => {
  for (const valor of [7, true, ["week"], { period: "week" }]) {
    const res = await chamar({ period: valor });
    assertEquals(res.status, 422, `period ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["period"]);
  }
});

// 3. Valor fora do limite.
Deno.test("forecast-deals: period acima de 20 caracteres devolve 422", async () => {
  const res = await chamar({ period: "p".repeat(21) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "period");
});

Deno.test("forecast-deals: exatamente 20 caracteres segue aceito", async () => {
  const res = await chamar({ period: "p".repeat(20) });
  assertEquals(res.status, 200);
});

// 4. Valor vazio e fora do enum — [GAP] o schema nao e enum.
Deno.test("[GAP] forecast-deals: period fora do enum nao vira 422, cai no default de 30 dias", async () => {
  // `interface Body` (index.ts:7) promete "week" | "month" | "quarter", mas o
  // schema aceita qualquer string: index.ts:37 trata o resto como 30 dias e
  // devolve o valor cru em `period`, sem avisar o chamador.
  for (const period of ["", "   ", "decada", "WEEK"]) {
    const res = await chamar({ period });
    assertEquals(res.status, 200, `period ${JSON.stringify(period)} mudou de comportamento`);
    const corpo = await res.json();
    assertEquals(corpo.period, period);
    // 30 dias (o mesmo horizonte de "month"), apesar do valor desconhecido.
    assertEquals(corpo.horizon, new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  }
});

// 5. Corpo que nao e objeto.
Deno.test("forecast-deals: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("forecast-deals: corpo nao-JSON devolve 400 INVALID_JSON, nao 500", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("forecast-deals: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
