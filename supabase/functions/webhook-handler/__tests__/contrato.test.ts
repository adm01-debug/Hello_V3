/**
 * Contrato do webhook generico: matriz de validacao de V1 e V2 e as funcoes de
 * resposta do formato unico aplicadas a esses schemas.
 *
 * Testa os SCHEMAS, nunca o servidor: `index.ts` chama `serve(...)` no topo, entao
 * importa-lo aqui subiria uma porta. A fiacao (versao -> schema, 422 de versao,
 * 400 de JSON invalido) e exercitada no handler de verdade em `./handler.test.ts`.
 * Nada aqui toca banco nem rede.
 */

import {
  assert,
  assertEquals,
} from "https://deno.land/std@0.208.0/assert/mod.ts";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";
import { WebhookHandlerV1Schema, WebhookHandlerV2Schema } from "../schema.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  invalidJsonResponse,
  parseContract,
  unknownVersionResponse,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
  validationErrorResponse,
} from "../../_shared/contract.ts";

interface CorpoErro {
  code: string;
  message: string;
  fields?: Array<{ field: string; message: string; error: string }>;
}

/** Payload minimo valido no V1 (contrato de hoje). */
const V1_MINIMO = { id: "evt_1", type: "contact.created" };

/** Payload valido no V2 (V1 + source, timestamp ISO-8601 e data). */
const V2_VALIDO = {
  id: "evt_2",
  type: "deal.updated",
  source: "crm-externo",
  timestamp: "2026-12-25T10:00:00.000Z",
  data: { deal_id: "d-1" },
};

/**
 * Roda o schema, exige falha e devolve o corpo 422 ja no formato unico, conferindo
 * code/message e que todo campo saiu com field, message e error preenchidos.
 */
async function corpo422(
  schema: z.ZodTypeAny,
  payload: unknown,
): Promise<CorpoErro> {
  const resultado = schema.safeParse(payload);
  assertEquals(resultado.success, false, "o schema deveria ter recusado o payload");
  const resposta = validationErrorResponse((resultado as { error: z.ZodError }).error);
  assertEquals(resposta.status, 422);
  const corpo = (await resposta.json()) as CorpoErro;
  assertEquals(corpo.code, VALIDATION_ERROR_CODE);
  assertEquals(corpo.message, VALIDATION_ERROR_MESSAGE);
  assert(Array.isArray(corpo.fields) && corpo.fields.length > 0, "fields nunca pode vir vazio");
  for (const campo of corpo.fields!) {
    assert(typeof campo.field === "string" && campo.field.length > 0, "field vazio");
    assert(typeof campo.message === "string" && campo.message.length > 0, "message vazio");
    assert(typeof campo.error === "string" && campo.error.length > 0, "error (alias) vazio");
  }
  return corpo;
}

const temCampo = (corpo: CorpoErro, nome: string) =>
  (corpo.fields ?? []).some((c) => c.field === nome);

// ─── V1: contrato de hoje, retrocompativel ────────────────────────────────

Deno.test("V1 - caso 1: payload valido e aceito", () => {
  const r = WebhookHandlerV1Schema.safeParse(V1_MINIMO);
  assertEquals(r.success, true);
});

Deno.test("V1 - caso 1: payload valido com campos extras (catchall) e aceito", () => {
  const r = WebhookHandlerV1Schema.safeParse({
    ...V1_MINIMO,
    campo_do_provedor: "valor",
    attempt: 2,
  });
  assertEquals(r.success, true);
});

Deno.test("V1 - caso 2: campo obrigatorio ausente (type) -> 422 apontando o campo", async () => {
  const corpo = await corpo422(WebhookHandlerV1Schema, { id: "evt_1" });
  assert(temCampo(corpo, "type"), "fields deveria conter 'type'");
});

Deno.test("V1 - caso 2: campo obrigatorio ausente (id) -> 422 apontando o campo", async () => {
  const corpo = await corpo422(WebhookHandlerV1Schema, { type: "contact.created" });
  assert(temCampo(corpo, "id"), "fields deveria conter 'id'");
});

Deno.test("V1 - caso 3: tipo incorreto (numero onde espera string) -> 422", async () => {
  const corpo = await corpo422(WebhookHandlerV1Schema, { ...V1_MINIMO, id: 123 });
  assert(temCampo(corpo, "id"));
});

Deno.test("V1 - caso 3: tipo incorreto (string onde espera objeto em data) -> 422", async () => {
  const corpo = await corpo422(WebhookHandlerV1Schema, { ...V1_MINIMO, data: "nao-e-objeto" });
  assert(temCampo(corpo, "data"));
});

Deno.test("V1 - caso 3: numero nao finito em latency_ms -> 422", async () => {
  const corpo = await corpo422(WebhookHandlerV1Schema, { ...V1_MINIMO, latency_ms: Number.POSITIVE_INFINITY });
  assert(temCampo(corpo, "latency_ms"));
});

Deno.test("V1 - caso 4: valor vazio ('' em id) -> 422", async () => {
  const corpo = await corpo422(WebhookHandlerV1Schema, { ...V1_MINIMO, id: "" });
  assert(temCampo(corpo, "id"));
});

Deno.test("V1 - caso 4: array onde espera objeto (data: []) -> 422", async () => {
  const corpo = await corpo422(WebhookHandlerV1Schema, { ...V1_MINIMO, data: [] });
  assert(temCampo(corpo, "data"));
});

Deno.test("V1 - caso 5: corpo que nao e objeto -> 422 com fields[0].field === '_body'", async () => {
  for (const naoObjeto of ["texto cru", null, [1, 2, 3], 42, true]) {
    const corpo = await corpo422(WebhookHandlerV1Schema, naoObjeto);
    assertEquals(corpo.fields![0].field, "_body");
  }
});

// ─── V2: contrato apertado ────────────────────────────────────────────────

Deno.test("V2 - caso 1: payload valido e aceito", () => {
  const r = WebhookHandlerV2Schema.safeParse(V2_VALIDO);
  assertEquals(r.success, true);
});

Deno.test("V2 - caso 1: campos extras continuam aceitos (catchall herdado do V1)", () => {
  const r = WebhookHandlerV2Schema.safeParse({ ...V2_VALIDO, campo_do_provedor: "valor" });
  assertEquals(r.success, true);
});

Deno.test("V2 - caso 2: source ausente -> 422 apontando 'source'", async () => {
  const { source: _s, ...semSource } = V2_VALIDO;
  const corpo = await corpo422(WebhookHandlerV2Schema, semSource);
  assert(temCampo(corpo, "source"));
});

Deno.test("V2 - caso 2: timestamp ausente -> 422 apontando 'timestamp'", async () => {
  const { timestamp: _t, ...semTimestamp } = V2_VALIDO;
  const corpo = await corpo422(WebhookHandlerV2Schema, semTimestamp);
  assert(temCampo(corpo, "timestamp"));
});

Deno.test("V2 - caso 2: data ausente -> 422 apontando 'data'", async () => {
  const { data: _d, ...semData } = V2_VALIDO;
  const corpo = await corpo422(WebhookHandlerV2Schema, semData);
  assert(temCampo(corpo, "data"));
});

Deno.test("V2 - caso 3: tipo incorreto (numero em timestamp) -> 422", async () => {
  const corpo = await corpo422(WebhookHandlerV2Schema, { ...V2_VALIDO, timestamp: 1766656800 });
  assert(temCampo(corpo, "timestamp"));
});

Deno.test("V2 - caso 3: timestamp fora do ISO-8601 -> 422", async () => {
  const corpo = await corpo422(WebhookHandlerV2Schema, { ...V2_VALIDO, timestamp: "25/12/2026 10:00" });
  assert(temCampo(corpo, "timestamp"));
});

Deno.test("V2 - caso 3: tipo incorreto (array em data) -> 422", async () => {
  const corpo = await corpo422(WebhookHandlerV2Schema, { ...V2_VALIDO, data: [{ a: 1 }] });
  assert(temCampo(corpo, "data"));
});

Deno.test("V2 - caso 4: valor vazio ('' em source) -> 422", async () => {
  const corpo = await corpo422(WebhookHandlerV2Schema, { ...V2_VALIDO, source: "" });
  assert(temCampo(corpo, "source"));
});

Deno.test("V2 - caso 4: valor vazio ('' em timestamp) -> 422", async () => {
  const corpo = await corpo422(WebhookHandlerV2Schema, { ...V2_VALIDO, timestamp: "" });
  assert(temCampo(corpo, "timestamp"));
});

Deno.test("V2 - caso 5: corpo que nao e objeto -> 422 com fields[0].field === '_body'", async () => {
  for (const naoObjeto of ["texto cru", null, [1, 2, 3]]) {
    const corpo = await corpo422(WebhookHandlerV2Schema, naoObjeto);
    assertEquals(corpo.fields![0].field, "_body");
  }
});

// ─── Retrocompatibilidade V1 -> V2 ────────────────────────────────────────

Deno.test("retrocompatibilidade: payload so com id+type segue valido em V1 e e recusado em V2", async () => {
  assertEquals(WebhookHandlerV1Schema.safeParse(V1_MINIMO).success, true);

  const corpo = await corpo422(WebhookHandlerV2Schema, V1_MINIMO);
  assert(temCampo(corpo, "source"), "V2 deveria cobrar 'source'");
  assert(temCampo(corpo, "timestamp"), "V2 deveria cobrar 'timestamp'");
  assert(temCampo(corpo, "data"), "V2 deveria cobrar 'data'");
});

Deno.test("retrocompatibilidade: timestamp em epoch continua valido no V1 e cai no V2", async () => {
  const comEpoch = { ...V1_MINIMO, timestamp: 1766656800 };
  assertEquals(WebhookHandlerV1Schema.safeParse(comEpoch).success, true);
  const corpo = await corpo422(WebhookHandlerV2Schema, comEpoch);
  assert(temCampo(corpo, "timestamp"));
});

// ─── Funcoes de resposta do contrato aplicadas a estes schemas ────────────

Deno.test("parseContract: V1 valido devolve ok com o dado tipado", () => {
  const r = parseContract(WebhookHandlerV1Schema, V1_MINIMO);
  assertEquals(r.ok, true);
  if (r.ok) assertEquals(r.data.id, "evt_1");
});

Deno.test("parseContract: V2 invalido devolve 422 no formato unico com os headers passados", async () => {
  const r = parseContract(WebhookHandlerV2Schema, V1_MINIMO, { "x-request-id": "req-1" });
  assertEquals(r.ok, false);
  if (r.ok) return;
  assertEquals(r.response.status, 422);
  assertEquals(r.response.headers.get("x-request-id"), "req-1");
  assertEquals(r.response.headers.get("Content-Type"), "application/json");
  const corpo = (await r.response.json()) as CorpoErro;
  assertEquals(corpo.code, VALIDATION_ERROR_CODE);
  assertEquals(corpo.message, VALIDATION_ERROR_MESSAGE);
  assert((corpo.fields ?? []).length >= 3);
});

Deno.test("caso 6: corpo que nao e JSON -> 400 INVALID_JSON", async () => {
  const resposta = invalidJsonResponse({ "x-request-id": "req-2" });
  assertEquals(resposta.status, 400);
  assertEquals(resposta.headers.get("x-request-id"), "req-2");
  const corpo = (await resposta.json()) as CorpoErro;
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("versao desconhecida -> 422 com fields[0].field === '_version'", async () => {
  const resposta = unknownVersionResponse("v9", { "x-request-id": "req-3" });
  assertEquals(resposta.status, 422);
  const corpo = (await resposta.json()) as CorpoErro;
  assertEquals(corpo.code, VALIDATION_ERROR_CODE);
  assertEquals(corpo.message, VALIDATION_ERROR_MESSAGE);
  assertEquals(corpo.fields![0].field, "_version");
  assert(corpo.fields![0].message.includes("v9"));
  assertEquals(corpo.fields![0].error, corpo.fields![0].message);
});
