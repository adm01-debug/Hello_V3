// Cobertura do contrato unico de validacao das edges (`_shared/contract.ts`).
// Nenhum teste aqui toca banco nem rede: so schema puro e `Response` em memoria.
import {
  assert,
  assertEquals,
  assertFalse,
  assertStringIncludes,
} from "https://deno.land/std@0.203.0/assert/mod.ts";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

import {
  campo,
  CONTRACT_VERSIONS,
  type ContractErrorBody,
  DEFAULT_CONTRACT_VERSION,
  fieldErrorsFromZod,
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  invalidJsonResponse,
  parseContract,
  resolveContractVersion,
  resolveContractVersionDetalhada,
  unknownVersionResponse,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
  validationErrorBody,
  validationErrorResponse,
} from "../contract.ts";

/** Erro do Zod pronto para os testes, sem repetir safeParse em cada caso. */
function zodErro(schema: z.ZodTypeAny, payload: unknown): z.ZodError {
  const r = schema.safeParse(payload);
  assertFalse(r.success, "o schema deveria ter recusado este payload");
  return (r as { success: false; error: z.ZodError }).error;
}

/** Checa que todo item de `fields` tem os tres campos preenchidos. */
function assertFieldsConsistentes(fields: unknown) {
  assert(Array.isArray(fields), "fields deveria ser lista");
  assert(fields.length > 0, "fields nunca pode vir vazio");
  for (const item of fields as Record<string, unknown>[]) {
    assertEquals(typeof item.field, "string", `field vazio em ${JSON.stringify(item)}`);
    assert((item.field as string).length > 0, `field vazio em ${JSON.stringify(item)}`);
    assert(typeof item.message === "string" && item.message.length > 0, `message vazio em ${JSON.stringify(item)}`);
    assert(typeof item.error === "string" && item.error.length > 0, `error vazio em ${JSON.stringify(item)}`);
  }
}

Deno.test("campo devolve field, message e o alias error identico a message", () => {
  assertEquals(campo("cliente.nome", "Obrigatorio"), {
    field: "cliente.nome",
    message: "Obrigatorio",
    error: "Obrigatorio",
  });
});

Deno.test("fieldErrorsFromZod une caminho aninhado por ponto", () => {
  const schema = z.object({ a: z.object({ b: z.array(z.object({ c: z.string() })) }) });
  const fields = fieldErrorsFromZod(zodErro(schema, { a: { b: [{ c: 1 }] } }));
  assertEquals(fields.length, 1);
  assertEquals(fields[0].field, "a.b.0.c");
  assertFieldsConsistentes(fields);
});

Deno.test("fieldErrorsFromZod usa _body para erro sem caminho (falha na raiz)", () => {
  const fields = fieldErrorsFromZod(zodErro(z.string(), 42));
  assertEquals(fields.length, 1);
  assertEquals(fields[0].field, "_body");
  assertFieldsConsistentes(fields);
});

Deno.test("fieldErrorsFromZod nunca devolve lista vazia (strict com chave desconhecida)", () => {
  const fields = fieldErrorsFromZod(zodErro(z.object({}).strict(), { extra: 1 }));
  assertEquals(fields[0].field, "_body");
  assertFieldsConsistentes(fields);
});

Deno.test("fieldErrorsFromZod lista todos os campos quando ha varios erros", () => {
  const schema = z.object({ nome: z.string(), idade: z.number() });
  const fields = fieldErrorsFromZod(zodErro(schema, {}));
  assertEquals(fields.map((f) => f.field).sort(), ["idade", "nome"]);
  assertFieldsConsistentes(fields);
});

Deno.test("validationErrorBody traz code e message canonicos", () => {
  const body = validationErrorBody(zodErro(z.object({ nome: z.string() }), {}));
  assertEquals(body.code, VALIDATION_ERROR_CODE);
  assertEquals(body.code, "VALIDATION_ERROR");
  assertEquals(body.message, VALIDATION_ERROR_MESSAGE);
  assertEquals(body.message, "Validation failed");
  assertEquals(body.fields?.[0].field, "nome");
});

Deno.test("validationErrorResponse: 422, JSON, headers extras e corpo igual a validationErrorBody", async () => {
  const erro = zodErro(z.object({ nome: z.string() }), {});
  const res = validationErrorResponse(erro, { "x-request-id": "r-1" });
  assertEquals(res.status, 422);
  assertEquals(res.headers.get("Content-Type"), "application/json");
  assertEquals(res.headers.get("x-request-id"), "r-1");
  const body = await res.json() as ContractErrorBody;
  assertEquals(body, validationErrorBody(erro));
  assertFieldsConsistentes(body.fields);
});

Deno.test("invalidJsonResponse: 400, INVALID_JSON e sem a chave fields", async () => {
  const res = invalidJsonResponse({ "x-request-id": "r-2" });
  assertEquals(res.status, 400);
  assertEquals(res.headers.get("Content-Type"), "application/json");
  assertEquals(res.headers.get("x-request-id"), "r-2");
  const body = await res.json() as Record<string, unknown>;
  assertEquals(body, { code: INVALID_JSON_CODE, message: INVALID_JSON_MESSAGE });
  assertEquals(body.code, "INVALID_JSON");
  assertEquals(body.message, "Invalid JSON payload");
  assertFalse("fields" in body, "invalidJsonResponse nao deve mandar fields");
});

Deno.test("parseContract devolve o dado tipado no caminho feliz", () => {
  const schema = z.object({ nome: z.string(), idade: z.number() });
  const r = parseContract(schema, { nome: "ana", idade: 30 });
  assert(r.ok);
  assertEquals(r.data, { nome: "ana", idade: 30 });
  // tipagem: `r.data.nome` so compila se o generico veio do schema
  assertEquals(r.data.nome.toUpperCase(), "ANA");
});

Deno.test("parseContract devolve 422 no formato unico quando o schema recusa", async () => {
  const schema = z.object({ nome: z.string() });
  const r = parseContract(schema, { nome: 1 }, { "x-request-id": "r-3" });
  assertFalse(r.ok);
  if (r.ok) return;
  assertEquals(r.response.status, 422);
  assertEquals(r.response.headers.get("x-request-id"), "r-3");
  const body = await r.response.json() as ContractErrorBody;
  assertEquals(body.code, "VALIDATION_ERROR");
  assertEquals(body.message, "Validation failed");
  assertEquals(body.fields?.[0].field, "nome");
  assertFieldsConsistentes(body.fields);
});

Deno.test("parseContract aponta _body quando o corpo nao e objeto", async () => {
  const schema = z.object({ nome: z.string() });
  for (const cru of ["texto cru", null, [1, 2]]) {
    const r = parseContract(schema, cru);
    assertFalse(r.ok, `deveria recusar ${JSON.stringify(cru)}`);
    if (r.ok) continue;
    assertEquals(r.response.status, 422);
    const body = await r.response.json() as ContractErrorBody;
    assertEquals(body.code, "VALIDATION_ERROR");
    assertEquals(body.message, "Validation failed");
    assertEquals(body.fields?.[0].field, "_body", `corpo cru ${JSON.stringify(cru)}`);
    assertFieldsConsistentes(body.fields);
  }
});

function pedido(url: string, headers: HeadersInit = {}): Request {
  return new Request(url, { headers });
}

Deno.test("resolveContractVersion sem parametro cai no default v1", () => {
  assertEquals(resolveContractVersion(pedido("https://edge.test/x")), "v1");
  assertEquals(DEFAULT_CONTRACT_VERSION, "v1");
  assertEquals([...CONTRACT_VERSIONS], ["v1", "v2"]);
});

Deno.test("resolveContractVersion aceita ?v=v2 e so a forma literal", () => {
  assertEquals(resolveContractVersion(pedido("https://edge.test/x?v=v2")), "v2");
  // `2` e `V2` NAO sao v2: normalizar ligaria o schema estrito do V2 para um `?v=`
  // que o provedor use para outro fim e recusaria com 422 payload que hoje da 200.
  assertEquals(resolveContractVersion(pedido("https://edge.test/x?v=2")), null);
  assertEquals(resolveContractVersion(pedido("https://edge.test/x?v=V2")), null);
});

Deno.test("resolveContractVersion le o header x-contract-version", () => {
  assertEquals(resolveContractVersion(pedido("https://edge.test/x", { "x-contract-version": "v2" })), "v2");
});

Deno.test("resolveContractVersion devolve null para versao desconhecida", () => {
  assertEquals(resolveContractVersion(pedido("https://edge.test/x?v=v9")), null);
  assertEquals(resolveContractVersion(pedido("https://edge.test/x?v=banana")), null);
});

Deno.test("resolveContractVersion: parametro de URL tem precedencia sobre o header", () => {
  assertEquals(
    resolveContractVersion(pedido("https://edge.test/x?v=v1", { "x-contract-version": "v2" })),
    "v1",
  );
  assertEquals(
    resolveContractVersion(pedido("https://edge.test/x?v=v2", { "x-contract-version": "v1" })),
    "v2",
  );
});

Deno.test("unknownVersionResponse: 422 em _version citando as versoes aceitas", async () => {
  const res = unknownVersionResponse("v9", { "x-request-id": "r-4" });
  assertEquals(res.status, 422);
  assertEquals(res.headers.get("Content-Type"), "application/json");
  assertEquals(res.headers.get("x-request-id"), "r-4");
  const body = await res.json() as ContractErrorBody;
  assertEquals(body.code, "VALIDATION_ERROR");
  assertEquals(body.message, "Validation failed");
  assertEquals(body.fields?.[0].field, "_version");
  assertStringIncludes(body.fields![0].message, "v9");
  assertStringIncludes(body.fields![0].message, "v1, v2");
  assertFieldsConsistentes(body.fields);
});

Deno.test("unknownVersionResponse trunca a versao pedida em 16 caracteres", async () => {
  const longa = "abcdefghijklmnopqrstuvwxyz";
  const body = await unknownVersionResponse(longa).json() as ContractErrorBody;
  assertStringIncludes(body.fields![0].message, "abcdefghijklmnop");
  assertFalse(
    body.fields![0].message.includes("abcdefghijklmnopq"),
    "o 17o caractere da versao pedida nao pode vazar na mensagem",
  );
  assertFieldsConsistentes(body.fields);
});

// ─── Versao COM a fonte do pedido ──────────────────────────────────────────
// A fonte decide o que a edge faz com uma versao desconhecida: vinda da query
// (URL ja cadastrada em provedor) nao pode virar 4xx, porque 4xx nao e
// reentregue e o evento se perde; vinda do header novo pode.

Deno.test("resolveContractVersionDetalhada: sem pedido nenhum -> default v1, fonte 'default'", () => {
  assertEquals(resolveContractVersionDetalhada(pedido("https://edge.test/x")), {
    version: "v1",
    pedida: "",
    fonte: "default",
  });
});

Deno.test("resolveContractVersionDetalhada: ?v=v2 -> v2 com fonte 'query'", () => {
  assertEquals(resolveContractVersionDetalhada(pedido("https://edge.test/x?v=v2")), {
    version: "v2",
    pedida: "v2",
    fonte: "query",
  });
});

Deno.test("resolveContractVersionDetalhada: ?v=2 e ?v=V2 sao desconhecidos (sem normalizar)", () => {
  // Quem chama decide o que fazer: na query o webhook-handler cai no v1 para nao
  // descartar o evento; no header vira 422.
  assertEquals(resolveContractVersionDetalhada(pedido("https://edge.test/x?v=2")), {
    version: null,
    pedida: "2",
    fonte: "query",
  });
  assertEquals(resolveContractVersionDetalhada(pedido("https://edge.test/x?v=V2")), {
    version: null,
    pedida: "V2",
    fonte: "query",
  });
});

Deno.test("resolveContractVersionDetalhada: header -> fonte 'header' com a versao resolvida", () => {
  assertEquals(
    resolveContractVersionDetalhada(pedido("https://edge.test/x", { "x-contract-version": "v2" })),
    { version: "v2", pedida: "v2", fonte: "header" },
  );
});

Deno.test("resolveContractVersionDetalhada: desconhecida na query devolve version null, pedida crua e fonte 'query'", () => {
  for (const bruto of ["1.0", "2.0", "abc", "v9"]) {
    assertEquals(
      resolveContractVersionDetalhada(pedido(`https://edge.test/x?v=${bruto}`)),
      { version: null, pedida: bruto, fonte: "query" },
      `?v=${bruto}`,
    );
  }
});

Deno.test("resolveContractVersionDetalhada: desconhecida no header devolve fonte 'header'", () => {
  assertEquals(
    resolveContractVersionDetalhada(pedido("https://edge.test/x", { "x-contract-version": "v9" })),
    { version: null, pedida: "v9", fonte: "header" },
  );
});

Deno.test("resolveContractVersionDetalhada: query vence o header quando as duas vem", () => {
  const r = resolveContractVersionDetalhada(
    pedido("https://edge.test/x?v=v1", { "x-contract-version": "v2" }),
  );
  assertEquals(r, { version: "v1", pedida: "v1", fonte: "query" });
});

Deno.test("resolveContractVersionDetalhada: ?v= vazio ou so espaco conta como ausente e segue para o header", () => {
  for (const vazia of ["?v=", "?v=%20", "?v=++"]) {
    assertEquals(
      resolveContractVersionDetalhada(pedido(`https://edge.test/x${vazia}`, { "x-contract-version": "v2" })),
      { version: "v2", pedida: "v2", fonte: "header" },
      `query vazia ${vazia} nao podia engolir o header`,
    );
    // e sem header nenhum a versao vazia cai no default, nao em null
    assertEquals(resolveContractVersionDetalhada(pedido(`https://edge.test/x${vazia}`)).version, "v1", vazia);
  }
});

Deno.test("resolveContractVersion segue devolvendo so a versao (inclusive com ?v= vazio + header)", () => {
  assertEquals(resolveContractVersion(pedido("https://edge.test/x?v=", { "x-contract-version": "v2" })), "v2");
  assertEquals(resolveContractVersion(pedido("https://edge.test/x?v=v9")), null);
  assertEquals(resolveContractVersion(pedido("https://edge.test/x")), "v1");
});

// ─── request_id opcional no CORPO do erro ─────────────────────────────────
// O front le `request_id` do corpo (src/lib/edgeError.ts:132); as edges que
// mandavam esse campo nao podem perde-lo ao migrar para o formato unico.

Deno.test("validationErrorBody: sem requestId nao inventa a chave request_id", () => {
  const body = validationErrorBody(zodErro(z.object({ nome: z.string() }), {}));
  assertFalse("request_id" in body, "request_id nao pode aparecer quando a edge nao passa um");
});

Deno.test("validationErrorBody: com requestId repete o id no corpo", () => {
  const body = validationErrorBody(zodErro(z.object({ nome: z.string() }), {}), "r-10");
  assertEquals(body.request_id, "r-10");
  assertEquals(body.code, VALIDATION_ERROR_CODE);
  assertFieldsConsistentes(body.fields);
});

Deno.test("validationErrorResponse: request_id sai no corpo alem do header", async () => {
  const erro = zodErro(z.object({ nome: z.string() }), {});
  const comId = await validationErrorResponse(erro, { "x-request-id": "r-11" }, "r-11").json() as ContractErrorBody;
  assertEquals(comId.request_id, "r-11");
  const semId = await validationErrorResponse(erro, { "x-request-id": "r-11" }).json() as Record<string, unknown>;
  assertFalse("request_id" in semId, "sem o parametro o corpo segue sem request_id");
});

Deno.test("invalidJsonResponse: request_id opcional no corpo, sem mexer em code/message", async () => {
  const comId = await invalidJsonResponse({}, "r-12").json() as Record<string, unknown>;
  assertEquals(comId, { code: INVALID_JSON_CODE, message: INVALID_JSON_MESSAGE, request_id: "r-12" });
  const semId = await invalidJsonResponse().json() as Record<string, unknown>;
  assertEquals(semId, { code: INVALID_JSON_CODE, message: INVALID_JSON_MESSAGE });
});

Deno.test("unknownVersionResponse: request_id opcional no corpo", async () => {
  const comId = await unknownVersionResponse("v9", {}, "r-13").json() as ContractErrorBody;
  assertEquals(comId.request_id, "r-13");
  assertEquals(comId.fields?.[0].field, "_version");
  const semId = await unknownVersionResponse("v9").json() as Record<string, unknown>;
  assertFalse("request_id" in semId, "sem o parametro o corpo segue sem request_id");
});

Deno.test("parseContract: repassa o requestId para o corpo do 422", async () => {
  const r = parseContract(z.object({ nome: z.string() }), {}, { "x-request-id": "r-14" }, "r-14");
  assertFalse(r.ok);
  if (r.ok) return;
  const body = await r.response.json() as ContractErrorBody;
  assertEquals(body.request_id, "r-14");
  assertEquals(body.code, VALIDATION_ERROR_CODE);
});
