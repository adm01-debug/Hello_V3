// Contrato de corpo da edge data-lake-flush.
//
// A entrada da ALLOWLIST_TESTE dizia "DataLakeFlushBodySchema (../_shared/numeric-body-schemas.ts)
// consumido por validateBody() em index.ts:63" — confere (index.ts:9 importa o schema,
// index.ts:63 chama validateBody), e o 422 do formato unico vem de
// `_shared/validator.ts:88-131`. Faltava a matriz de casos.
//
// Cuidado de contrato: `DataLakeFlushBodySchema` (numeric-body-schemas.ts:51-53) tem UM campo,
// `datasets`, `.optional()`. Logo NAO existe "campo obrigatorio ausente": corpo `{}` passa o
// contrato e index.ts:66-68 exporta os tres datasets padrao. Nome de dataset desconhecido
// tambem NAO e 422 — o schema so limita tamanho, e o filtro de index.ts:67 descarta o que nao
// esta em `DATASETS`. Os testes cobram esse comportamento real.
//
// A validacao de corpo so e alcancada DEPOIS da autorizacao (index.ts:34-56): o caminho do
// cron (`token_cron_valido` no banco) e o mais curto, entao o Supabase falso responde `true`
// nessa RPC. A ordem das checagens da edge nao foi tocada.
//
// Nada toca banco, storage nem rede: `comBackendFalso` troca o `fetch` global e o handler vem
// do `Deno.serve` capturado por `capture-handler.ts`.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { DataLakeFlushBodySchema } from "../../_shared/numeric-body-schemas.ts";

/** Isola o ambiente: o valor semeado volta ao original no unload. */
function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

// index.ts:37/43/58-61 le as tres. Valores obviamente falsos: nenhuma e credencial de verdade.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/data-lake-flush";
const handler = await capturarHandler(() => import("../index.ts"));

/**
 * Chamada pelo caminho do cron: `tokenCronValido` (index.ts:36-40) pergunta
 * `token_cron_valido` ao banco ANTES da validacao de corpo — o falso responde `true`,
 * entao o teste chega no `validateBody` sem passar pelo fallback de admin.
 * `data_lake_exports` responde com o job criado; cada dataset responde lista vazia,
 * entao nenhum upload de storage acontece.
 */
function chamar(body?: unknown): Promise<Response> {
  const req = new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-cron-falso" },
    ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
  });
  return comBackendFalso(
    {
      rpc: { token_cron_valido: { body: true } },
      insercoes: { data_lake_exports: { id: "job-1" } },
    },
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
Deno.test("data-lake-flush: payload valido passa no schema", () => {
  const r = DataLakeFlushBodySchema.safeParse({ datasets: ["call_sessions", "deals"] });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.datasets?.length, 2);
});

Deno.test("data-lake-flush (handler): payload valido responde 200 so com o dataset pedido", async () => {
  const res = await chamar({ datasets: ["call_sessions"] });
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.status, "ok");
  assertEquals(corpo.results.length, 1);
  assertEquals(corpo.results[0].dataset, "call_sessions");
  assertEquals(corpo.results[0].rows, 0);
});

// 2. "Campo obrigatorio ausente" nao existe aqui: `datasets` e optional
//    (numeric-body-schemas.ts:52). Corpo vazio exporta os tres datasets padrao.
Deno.test("data-lake-flush (handler): corpo vazio nao vira 422 — exporta os tres datasets", async () => {
  const res = await chamar({});
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(
    corpo.results.map((r: { dataset: string }) => r.dataset),
    ["call_sessions", "call_summaries", "deals"],
  );
});

// 3. Tipo incorreto.
Deno.test("data-lake-flush (handler): datasets que nao e lista devolve 422", async () => {
  for (const valor of ["call_sessions", 1, true, { 0: "deals" }]) {
    const res = await chamar({ datasets: valor });
    assertEquals(res.status, 422, `datasets ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["datasets"]);
  }
});

Deno.test("data-lake-flush (handler): item de tipo errado aponta o indice", async () => {
  const res = await chamar({ datasets: ["call_sessions", 42] });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "datasets.1");
});

// 4. Valor vazio: aceito pelo contrato (nao ha `.min(1)` na string nem na lista) e
//    descartado pelo filtro de index.ts:67.
Deno.test("data-lake-flush (handler): nome vazio passa o contrato e some no filtro", async () => {
  assertEquals(DataLakeFlushBodySchema.safeParse({ datasets: ["", "   "] }).success, true);
  const res = await chamar({ datasets: ["", "   "] });
  assertEquals(res.status, 200);
  assertEquals((await res.json()).results, []);
});

Deno.test("data-lake-flush (handler): lista vazia cai no padrao dos tres datasets", async () => {
  const res = await chamar({ datasets: [] });
  assertEquals(res.status, 200);
  assertEquals((await res.json()).results.length, 3);
});

Deno.test("data-lake-flush (handler): dataset desconhecido nao e 422 — e filtrado", async () => {
  // O schema nao tem enum (numeric-body-schemas.ts:52); quem recusa e o filtro de
  // index.ts:67, devolvendo 200 com `results` vazio. Registrado como esta.
  const res = await chamar({ datasets: ["tabela_que_nao_existe"] });
  assertEquals(res.status, 200);
  assertEquals((await res.json()).results, []);
});

// 5. Valor fora do limite: 20 itens e 100 caracteres por item.
Deno.test("data-lake-flush (handler): acima de 20 itens devolve 422", async () => {
  const res = await chamar({ datasets: Array.from({ length: 21 }, () => "deals") });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "datasets");
});

Deno.test("data-lake-flush (handler): item acima de 100 caracteres devolve 422", async () => {
  const res = await chamar({ datasets: ["d".repeat(101)] });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "datasets.0");
});

Deno.test("data-lake-flush: exatamente 20 itens de 100 caracteres segue aceito", () => {
  const limite = Array.from({ length: 20 }, () => "d".repeat(100));
  assertEquals(DataLakeFlushBodySchema.safeParse({ datasets: limite }).success, true);
});

// 6. Corpo que nao e objeto.
Deno.test("data-lake-flush (handler): corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 7. Corpo que nem e JSON.
Deno.test("data-lake-flush (handler): corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("data-lake-flush (handler): corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
