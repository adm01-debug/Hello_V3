// Contrato de corpo da edge voip-anomaly-remediation.
//
// Antes desta etapa a edge validava com o validador declarativo legado inline e
// respondia `400 { code: "BAD_REQUEST", error: "Invalid params", details }`, um
// formato so dela. Agora responde o formato unico de `_shared/contract.ts`
// (422 VALIDATION_ERROR / 400 INVALID_JSON). Este arquivo prova as duas coisas,
// no SCHEMA e no HANDLER.
//
// Nada toca banco nem rede: o Supabase e falso (comBackendFalso) e o handler e
// capturado do `Deno.serve` (capture-handler.ts).

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { VoipAnomalyRemediationBodySchema } from "../schema.ts";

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

const URL_FN = "https://test.invalid/functions/v1/voip-anomaly-remediation";
const handler = await capturarHandler(() => import("../index.ts"));

const VALIDO = { anomalyId: "anom-0001", metric: "mos", kind: "outage", dryRun: true };

/** Chamada autenticada (o usuario vem do Supabase falso) com o corpo pedido. */
function chamar(body?: unknown): Promise<Response> {
  const req = new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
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
Deno.test("voip-anomaly-remediation: payload valido passa no schema", () => {
  const r = VoipAnomalyRemediationBodySchema.safeParse(VALIDO);
  assertEquals(r.success, true);
  if (r.success) {
    assertEquals(r.data.anomalyId, "anom-0001");
    assertEquals(r.data.metric, "mos");
    assertEquals(r.data.kind, "outage");
    assertEquals(r.data.dryRun, true);
    assertEquals(r.data.notes, undefined);
  }
});

Deno.test("voip-anomaly-remediation: chave extra segue ignorada (schema nao-estrito)", () => {
  // O validador legado so iterava as chaves do schema (validate-schema.ts:93):
  // recusar chave extra agora quebraria chamador que hoje funciona.
  assertEquals(VoipAnomalyRemediationBodySchema.safeParse({ ...VALIDO, sobra: 1 }).success, true);
});

Deno.test("voip-anomaly-remediation: null nos opcionais conta como ausente (como o legado)", () => {
  const r = VoipAnomalyRemediationBodySchema.safeParse({ ...VALIDO, dryRun: null, notes: null });
  assertEquals(r.success, true);
  if (r.success) {
    assertEquals(r.data.dryRun, undefined);
    assertEquals(r.data.notes, undefined);
  }
});

Deno.test("voip-anomaly-remediation (handler): payload valido responde 200 com o plano", async () => {
  const res = await chamar(VALIDO);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.applied, false);
  assertEquals(corpo.dryRun, true);
  // 'mos:outage' -> force_codec_opus_low na whitelist (index.ts:23-29).
  assertEquals(corpo.plan.action_type, "force_codec_opus_low");
});

// 2. Campo obrigatorio ausente.
Deno.test("voip-anomaly-remediation: corpo vazio aponta os tres obrigatorios", async () => {
  const res = await chamar({});
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(
    corpo.fields.map((f: { field: string }) => f.field).sort(),
    ["anomalyId", "kind", "metric"],
  );
});

Deno.test("voip-anomaly-remediation: metric ausente aponta metric", async () => {
  const res = await chamar({ anomalyId: "anom-0001", kind: "drift" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["metric"]);
});

// 3. Tipo incorreto.
Deno.test("voip-anomaly-remediation: tipos errados viram 422 nos campos certos", async () => {
  const res = await chamar({ anomalyId: 42, metric: ["mos"], kind: "outage", dryRun: "sim" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(
    corpo.fields.map((f: { field: string }) => f.field).sort(),
    ["anomalyId", "dryRun", "metric"],
  );
});

Deno.test("voip-anomaly-remediation: valor fora do enum vira 422", async () => {
  const res = await chamar({ ...VALIDO, metric: "latencia", kind: "queda" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field).sort(), ["kind", "metric"]);
});

// 4. Valor vazio e fora dos limites.
Deno.test("voip-anomaly-remediation: anomalyId vazio ou curto demais vira 422", async () => {
  for (const anomalyId of ["", "abc"]) {
    const res = await chamar({ ...VALIDO, anomalyId });
    assertEquals(res.status, 422, `anomalyId ${JSON.stringify(anomalyId)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "anomalyId");
  }
});

Deno.test("voip-anomaly-remediation: notes acima de 500 caracteres vira 422", async () => {
  const res = await chamar({ ...VALIDO, notes: "x".repeat(501) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "notes");
});

// 5. Corpo que nao e objeto.
Deno.test("voip-anomaly-remediation: corpo nao-objeto vira 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("voip-anomaly-remediation: corpo nao-JSON vira 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
  // Esta edge ja emitia `request_id` no corpo de erro — nao pode perde-lo.
  assert(typeof corpo.request_id === "string" && corpo.request_id.length > 0, "request_id sumiu do corpo");
});

Deno.test("voip-anomaly-remediation: corpo ausente vira 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
