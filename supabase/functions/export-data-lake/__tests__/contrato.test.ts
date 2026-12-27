// Contrato de corpo da edge export-data-lake.
//
// A entrada da ALLOWLIST_TESTE dizia "ExportDataLakeBodySchema (../_shared/numeric-body-schemas.ts)
// consumido por validateBody() em index.ts:33". Confere quanto ao schema e a chamada, MAS o
// `index.ts` usava `serve()` do std (std@0.168.0/http/server.ts) no topo do modulo: importa-lo
// subiria uma porta, entao o handler nao era chamavel em teste. Nesta etapa o corpo foi movido
// para `handler.ts` (padrao de `webhook-handler/handler.ts`), sem uma linha de logica alterada,
// e `index.ts` ficou so com `serve(handler)`. As linhas citadas abaixo sao as de `handler.ts`.
//
// Cuidado de contrato: `ExportDataLakeBodySchema` (numeric-body-schemas.ts:11-15) tem tres
// campos, todos `.optional()` e sem `.min(1)`. Logo NAO existe "campo obrigatorio ausente" nem
// 422 para string vazia, e `dataset`/`format` NAO tem enum no schema: corpo `{}`, valor vazio e
// nome invalido passam a validacao e morrem na regra de negocio de handler.ts:47-52
// (400 `{ code: "BAD_REQUEST", error: "dataset/format inválido" }`). Os testes cobram esse
// comportamento real em vez de inventar um 422 que a edge nao da.
//
// A validacao de corpo so e alcancada DEPOIS da autorizacao (handler.ts:21-41): auth header,
// `auth.getUser()` e papel admin em `user_roles`. A ordem das checagens da edge nao foi tocada.
//
// Nada toca banco, storage nem rede: `comBackendFalso` troca o `fetch` global.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { ExportDataLakeBodySchema } from "../../_shared/numeric-body-schemas.ts";

/** Isola o ambiente: o valor semeado volta ao original no unload. */
function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

// handler.ts:24-26 le as tres. Valores obviamente falsos: nenhuma e credencial de verdade.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/export-data-lake";
const { handler } = await import("../handler.ts");

/**
 * Chamada autenticada como admin: `user_roles` responde o papel que handler.ts:33-36 exige,
 * `data_lake_exports` responde o registro criado e cada dataset responde lista vazia.
 */
function chamar(body?: unknown): Promise<Response> {
  const req = new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
  });
  return comBackendFalso(
    {
      tabelas: { user_roles: { body: { role: "admin" } } },
      insercoes: { data_lake_exports: { id: "exp-1" } },
    },
    () => handler(req),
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
Deno.test("export-data-lake: payload valido passa no schema", () => {
  const r = ExportDataLakeBodySchema.safeParse({
    dataset: "call_sessions",
    format: "csv",
    since: "2026-12-01T00:00:00Z",
  });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.dataset, "call_sessions");
});

Deno.test("export-data-lake (handler): payload valido responde 200 com o export_id", async () => {
  const res = await chamar({ dataset: "call_sessions", format: "ndjson" });
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.export_id, "exp-1");
  assertEquals(corpo.rows, 0);
  assertEquals(corpo.file_path, "u-teste-1/exp-1.ndjson");
});

Deno.test("export-data-lake (handler): format ausente cai no default ndjson", async () => {
  // handler.ts:42 usa `?? 'ndjson'`; so `dataset` basta para um 200.
  const res = await chamar({ dataset: "deals" });
  assertEquals(res.status, 200);
  assertEquals((await res.json()).file_path, "u-teste-1/exp-1.ndjson");
});

// 2. "Campo obrigatorio ausente" nao existe no contrato: os tres campos sao optional
//    (numeric-body-schemas.ts:12-14). Corpo vazio passa e cai no 400 de negocio.
Deno.test("export-data-lake (handler): corpo vazio nao vira 422 — cai no 400 de negocio", async () => {
  const res = await chamar({});
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, "BAD_REQUEST");
  assertEquals(corpo.error, "dataset/format inválido");
});

// 3. Tipo incorreto.
Deno.test("export-data-lake (handler): dataset de tipo errado devolve 422 apontando dataset", async () => {
  for (const valor of [1, true, [], { nome: "deals" }]) {
    const res = await chamar({ dataset: valor });
    assertEquals(res.status, 422, `dataset ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["dataset"]);
  }
});

Deno.test("export-data-lake (handler): os tres campos de tipo errado viram 422 com todos listados", async () => {
  const res = await chamar({ dataset: 1, format: [], since: true });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(
    corpo.fields.map((f: { field: string }) => f.field).sort(),
    ["dataset", "format", "since"],
  );
});

// 4. Valor vazio e valor fora da lista: aceitos pelo contrato, recusados pelo negocio.
Deno.test("export-data-lake (handler): dataset vazio ou so com espaco cai no 400 de negocio", async () => {
  for (const dataset of ["", "   "]) {
    assertEquals(ExportDataLakeBodySchema.safeParse({ dataset }).success, true);
    const res = await chamar({ dataset });
    assertEquals(res.status, 400, `dataset ${JSON.stringify(dataset)} nao virou 400`);
    assertEquals((await res.json()).error, "dataset/format inválido");
  }
});

Deno.test("export-data-lake (handler): dataset/format fora da lista nao e 422 — e 400 de negocio", async () => {
  // O schema nao tem enum (numeric-body-schemas.ts:12-13); quem recusa e handler.ts:47-52.
  const res = await chamar({ dataset: "tabela_que_nao_existe", format: "xlsx" });
  assertEquals(res.status, 400);
  assertEquals((await res.json()).error, "dataset/format inválido");
});

Deno.test("export-data-lake (handler): parquet e recusado com 400 proprio, nao 422", async () => {
  const res = await chamar({ dataset: "deals", format: "parquet" });
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, "BAD_REQUEST");
  assertEquals(corpo.error, "Parquet ainda não suportado. Use csv ou ndjson.");
});

// 5. Valor fora do limite: 100 (dataset), 20 (format) e 40 (since) caracteres.
Deno.test("export-data-lake (handler): campo acima do teto devolve 422 apontando o campo", async () => {
  const casos: Array<[string, Record<string, unknown>]> = [
    ["dataset", { dataset: "d".repeat(101) }],
    ["format", { dataset: "deals", format: "f".repeat(21) }],
    ["since", { dataset: "deals", since: "s".repeat(41) }],
  ];
  for (const [campo, corpoEnviado] of casos) {
    const res = await chamar(corpoEnviado);
    assertEquals(res.status, 422, `${campo} acima do teto nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, campo);
  }
});

Deno.test("export-data-lake: exatamente nos tetos segue aceito", () => {
  const r = ExportDataLakeBodySchema.safeParse({
    dataset: "d".repeat(100),
    format: "f".repeat(20),
    since: "s".repeat(40),
  });
  assertEquals(r.success, true);
});

// 6. Corpo que nao e objeto.
Deno.test("export-data-lake (handler): corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 7. Corpo que nem e JSON. Antes do split este caminho nao era testavel: o `await req.json()`
//    cru so existia dentro do `serve()` do modulo.
Deno.test("export-data-lake (handler): corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("export-data-lake (handler): corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
