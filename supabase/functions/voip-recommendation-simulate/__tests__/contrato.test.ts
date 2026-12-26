// Contrato de corpo da edge voip-recommendation-simulate.
//
// Antes desta etapa a edge tinha DOIS formatos proprios de erro de corpo:
// `400 { code: "BAD_REQUEST", error: "Invalid JSON" }` (index.ts:156) e
// `400 { code: "BAD_REQUEST", error: "Invalid params", details }` (index.ts:167).
// Agora responde o formato unico de `_shared/contract.ts` (422 VALIDATION_ERROR /
// 400 INVALID_JSON). Prova no SCHEMA e no HANDLER.
//
// Nada toca banco nem rede: Supabase falso (comBackendFalso) e handler capturado
// do `Deno.serve`.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { VoipRecommendationSimulateBodySchema } from "../schema.ts";

function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/voip-recommendation-simulate";
const handler = await capturarHandler(() => import("../index.ts"));

const VALIDO = { recommendationId: "rec-1", mos: 0.5, jitter: -10, packetLoss: -1 };

function chamar(body?: unknown, idDeRequisicao?: string): Promise<Response> {
  const req = new Request(URL_FN, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer token-de-teste",
      ...(idDeRequisicao === undefined ? {} : { "x-request-id": idDeRequisicao }),
    },
    ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
  });
  return comBackendFalso({}, () => handler(req) as Promise<Response>);
}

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
Deno.test("voip-recommendation-simulate: payload valido passa no schema", () => {
  const r = VoipRecommendationSimulateBodySchema.safeParse(VALIDO);
  assertEquals(r.success, true);
  if (r.success) {
    assertEquals(r.data.recommendationId, "rec-1");
    assertEquals(r.data.mos, 0.5);
    assertEquals(r.data.jitter, -10);
    assertEquals(r.data.packetLoss, -1);
  }
});

Deno.test("voip-recommendation-simulate: deltas ausentes ou null contam como ausentes", () => {
  for (const corpo of [{ recommendationId: "rec-1" }, { recommendationId: "rec-1", mos: null, jitter: null, packetLoss: null }]) {
    const r = VoipRecommendationSimulateBodySchema.safeParse(corpo);
    assertEquals(r.success, true, `${JSON.stringify(corpo)} foi recusado`);
    if (r.success) {
      assertEquals(r.data.mos, undefined);
      assertEquals(r.data.jitter, undefined);
      assertEquals(r.data.packetLoss, undefined);
    }
  }
});

Deno.test("voip-recommendation-simulate: string numerica segue aceita (criterio do number() legado)", () => {
  const r = VoipRecommendationSimulateBodySchema.safeParse({ recommendationId: "rec-1", mos: "1.5" });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.mos, 1.5);
});

Deno.test("voip-recommendation-simulate: chave extra segue ignorada (schema nao-estrito)", () => {
  assertEquals(VoipRecommendationSimulateBodySchema.safeParse({ ...VALIDO, sobra: 1 }).success, true);
});

Deno.test("voip-recommendation-simulate (handler): payload valido responde 200, nao 422", async () => {
  const res = await chamar(VALIDO);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.recommendationId, "rec-1");
  assertEquals(corpo.delta, { mos: 0.5, jitter: -10, packetLoss: -1 });
  assertEquals(corpo.baseline.sampleSize, 0);
});

// 2. Campo obrigatorio ausente.
Deno.test("voip-recommendation-simulate: recommendationId ausente vira 422 no campo", async () => {
  const res = await chamar({ mos: 1 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["recommendationId"]);
});

// 3. Tipo incorreto.
Deno.test("voip-recommendation-simulate: tipos errados viram 422 nos campos certos", async () => {
  const res = await chamar({ recommendationId: 42, mos: "muito", jitter: true, packetLoss: {} });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(
    corpo.fields.map((f: { field: string }) => f.field).sort(),
    ["jitter", "mos", "packetLoss", "recommendationId"],
  );
});

// 4. Valor vazio e fora dos limites.
Deno.test("voip-recommendation-simulate: recommendationId vazio vira 422", async () => {
  const res = await chamar({ recommendationId: "" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "recommendationId");
});

Deno.test("voip-recommendation-simulate: string vazia em delta numerico vira 422", async () => {
  // O number() legado so convertia string com `trim() !== ''` (validate-schema.ts:29):
  // '' nunca virou 0, e nao pode virar agora.
  const res = await chamar({ recommendationId: "rec-1", mos: "   " });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "mos");
});

Deno.test("voip-recommendation-simulate: delta fora do intervalo vira 422", async () => {
  const casos: Array<[string, unknown]> = [["mos", 3], ["mos", -3], ["jitter", 201], ["packetLoss", -101]];
  for (const [campo, valor] of casos) {
    const res = await chamar({ recommendationId: "rec-1", [campo]: valor });
    assertEquals(res.status, 422, `${campo}=${valor} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, campo, `${campo}=${valor} apontou outro campo`);
  }
});

// 5. Corpo que nao e objeto.
Deno.test("voip-recommendation-simulate: corpo nao-objeto vira 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON — era o 400 "Invalid JSON" proprio desta edge.
Deno.test("voip-recommendation-simulate: corpo nao-JSON vira 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("voip-recommendation-simulate: corpo ausente vira 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});

// 7. `request_id` no CORPO do erro de validacao.
// Antes da migracao o 400 de validacao desta edge ja levava o id
// (`git show HEAD:supabase/functions/voip-recommendation-simulate/index.ts`, linha 156/167),
// e todo outro erro dela ainda leva (401, 405, 5xx).
Deno.test("voip-recommendation-simulate: 422 de validacao repete o x-request-id no corpo", async () => {
  const res = await chamar({ mos: 1 }, "req-de-teste-422");
  assertEquals(res.status, 422);
  assertEquals(res.headers.get("x-request-id"), "req-de-teste-422");
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "recommendationId");
  assertEquals(corpo.request_id, "req-de-teste-422");
});

Deno.test("voip-recommendation-simulate: 400 INVALID_JSON repete o x-request-id no corpo", async () => {
  const res = await chamar("isto nao e json {", "req-de-teste-400");
  assertEquals(res.status, 400);
  assertEquals(res.headers.get("x-request-id"), "req-de-teste-400");
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.request_id, "req-de-teste-400");
});
