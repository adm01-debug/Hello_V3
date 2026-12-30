// Contrato de corpo da edge voip-diagnostic-voice-qa.
//
// Antes desta etapa a edge validava com o validador declarativo legado inline e
// respondia `400 { code: "BAD_REQUEST", error: "Invalid params", details }`, um
// formato so dela. Agora responde o formato unico de `_shared/contract.ts`
// (422 VALIDATION_ERROR / 400 INVALID_JSON). Prova no SCHEMA e no HANDLER.
//
// Nada toca banco nem rede: Supabase falso (comBackendFalso), handler capturado
// do `Deno.serve` e o AI Gateway tambem cai no fetch falso.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { VoipDiagnosticVoiceQaBodySchema } from "../schema.ts";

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
// O teto de requisicoes (G140) le esta chave para falar com o banco; sem ela o
// rate limit cai fechado e todo caso valido viraria 429. O fetch e falso.
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");
// Sem a chave a edge para em 500 antes de chegar ao 200: o valor e obviamente falso
// e o fetch e trocado por comBackendFalso, entao nenhuma chamada real acontece.
semear("DEEPSEEK_API_KEY", "chave-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/voip-diagnostic-voice-qa";
const handler = await capturarHandler(() => import("../index.ts"));

const VALIDO = { question: "Como esta o MOS esta semana?", period: "week" };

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
Deno.test("voip-diagnostic-voice-qa: payload valido passa no schema", () => {
  const r = VoipDiagnosticVoiceQaBodySchema.safeParse(VALIDO);
  assertEquals(r.success, true);
  if (r.success) {
    assertEquals(r.data.question, VALIDO.question);
    assertEquals(r.data.period, "week");
  }
});

Deno.test("voip-diagnostic-voice-qa: period ausente ou null segue opcional", () => {
  // O default 'week' mora no handler (index.ts:88); o schema NAO pode preenche-lo,
  // ou passaria a mandar `period` onde o legado deixava `undefined`.
  for (const corpo of [{ question: VALIDO.question }, { question: VALIDO.question, period: null }]) {
    const r = VoipDiagnosticVoiceQaBodySchema.safeParse(corpo);
    assertEquals(r.success, true, `${JSON.stringify(corpo)} foi recusado`);
    if (r.success) assertEquals(r.data.period, undefined);
  }
});

Deno.test("voip-diagnostic-voice-qa: chave extra segue ignorada (schema nao-estrito)", () => {
  assertEquals(VoipDiagnosticVoiceQaBodySchema.safeParse({ ...VALIDO, sobra: 1 }).success, true);
});

Deno.test("voip-diagnostic-voice-qa (handler): payload valido responde 200, nao 422", async () => {
  const res = await chamar(VALIDO);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assert(typeof corpo.answer === "string" && corpo.answer.length > 0, "answer vazia");
  assert(Array.isArray(corpo.citations), "citations precisa ser lista");
});

// 2. Campo obrigatorio ausente.
Deno.test("voip-diagnostic-voice-qa: question ausente vira 422 apontando question", async () => {
  const res = await chamar({ period: "week" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["question"]);
});

// 3. Tipo incorreto.
Deno.test("voip-diagnostic-voice-qa: tipos errados viram 422 nos campos certos", async () => {
  const res = await chamar({ question: 42, period: 7 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field).sort(), ["period", "question"]);
});

Deno.test("voip-diagnostic-voice-qa: period fora do enum vira 422", async () => {
  const res = await chamar({ ...VALIDO, period: "ano" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "period");
});

// 4. Valor vazio / fora dos limites.
Deno.test("voip-diagnostic-voice-qa: question vazia ou curta demais vira 422", async () => {
  for (const question of ["", "oi"]) {
    const res = await chamar({ ...VALIDO, question });
    assertEquals(res.status, 422, `question ${JSON.stringify(question)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "question");
  }
});

Deno.test("voip-diagnostic-voice-qa: question acima de 500 caracteres vira 422", async () => {
  const res = await chamar({ ...VALIDO, question: "x".repeat(501) });
  assertEquals(res.status, 422);
  assertFormatoUnico(await res.json());
});

// 5. Corpo que nao e objeto.
Deno.test("voip-diagnostic-voice-qa: corpo nao-objeto vira 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("voip-diagnostic-voice-qa: corpo nao-JSON vira 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("voip-diagnostic-voice-qa: corpo ausente vira 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});

// 7. `request_id` no CORPO do erro de validacao.
// Antes da migracao o 400 de validacao desta edge ja levava o id
// (`git show HEAD:supabase/functions/voip-diagnostic-voice-qa/index.ts`, linha 84),
// e todo outro erro dela ainda leva (401, 405, 5xx).
Deno.test("voip-diagnostic-voice-qa: 422 de validacao repete o x-request-id no corpo", async () => {
  const res = await chamar({ period: "week" }, "req-de-teste-422");
  assertEquals(res.status, 422);
  assertEquals(res.headers.get("x-request-id"), "req-de-teste-422");
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "question");
  assertEquals(corpo.request_id, "req-de-teste-422");
});

Deno.test("voip-diagnostic-voice-qa: 400 INVALID_JSON repete o x-request-id no corpo", async () => {
  const res = await chamar("isto nao e json {", "req-de-teste-400");
  assertEquals(res.status, 400);
  assertEquals(res.headers.get("x-request-id"), "req-de-teste-400");
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.request_id, "req-de-teste-400");
});
