// Contrato de corpo da edge auto-scorecard.
//
// Esta edge nao tinha schema nenhum: lia `body.call_session_id ??
// body.callSessionId`, checava a mao e respondia `400 { error:
// "call_session_id required" }`, sem `code`. Agora o schema e Zod
// (`../schema.ts`, com AS DUAS grafias) e a falha sai em 422 VALIDATION_ERROR /
// 400 INVALID_JSON de `_shared/contract.ts`. Nada aqui toca banco, rede ou IA:
// o Supabase e falso (comBackendFalso) e o handler vem do `Deno.serve`
// capturado.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { AutoScorecardBodySchema } from "../schema.ts";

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
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");
// Chamador de cron: e o caminho do trigger `trigger_auto_scorecard`, e evita
// depender do papel do usuario para chegar na validacao de corpo.
const TOKEN_CRON = "token-de-cron-de-teste";
semear("AUTO_SCORECARD_CRON_TOKEN", TOKEN_CRON);

const handler = await capturarHandler(() => import("../index.ts"));
const URL_FN = "https://test.invalid/functions/v1/auto-scorecard";
const SESSAO = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";

function post(body: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      // A validacao so roda depois de recusaDoChamador (index.ts:52).
      Authorization: `Bearer ${TOKEN_CRON}`,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

/**
 * Sem tabelas no cenario, `call_sessions` volta vazia e o payload valido para em
 * 404 `session_not_found` — antes de qualquer chamada de IA. E o que interessa
 * aqui: provar que o corpo passou pela validacao.
 */
function chamar(body: unknown): Promise<Response> {
  return comBackendFalso({}, () => handler(post(body)) as Promise<Response>);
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

// deno-lint-ignore no-explicit-any
const campos = (corpo: any): string[] => corpo.fields.map((f: { field: string }) => f.field);

// 1. Payload valido — nas duas grafias.
Deno.test("auto-scorecard: as duas grafias passam no schema", () => {
  for (const corpo of [{ call_session_id: SESSAO }, { callSessionId: SESSAO }]) {
    const r = AutoScorecardBodySchema.safeParse(corpo);
    assertEquals(r.success, true, `${JSON.stringify(corpo)} foi recusado`);
    if (r.success) assertEquals(r.data.call_session_id ?? r.data.callSessionId, SESSAO);
  }
});

Deno.test("auto-scorecard: call_session_id valido nao cai em 422", async () => {
  const res = await chamar({ call_session_id: SESSAO });
  assert(res.status !== 422, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 404); // sessao inexistente no cenario
  assertEquals((await res.json()).error, "session_not_found");
});

Deno.test("auto-scorecard: callSessionId (camelCase) nao cai em 422", async () => {
  // Grafia que o trigger nao usa mas que hoje funciona: recusa-la quebraria
  // chamador em producao.
  const res = await chamar({ callSessionId: SESSAO });
  assert(res.status !== 422, `camelCase recusado: ${res.status}`);
  assertEquals(res.status, 404);
});

// 2. Campo obrigatorio ausente.
Deno.test("auto-scorecard: corpo vazio devolve 422 apontando call_session_id", async () => {
  const res = await chamar({});
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["call_session_id"]);
});

Deno.test("auto-scorecard: as duas grafias em null devolvem 422", async () => {
  // `null` era tratado como ausente pelo `??`: continua caindo na obrigatoriedade,
  // nao em erro de tipo.
  const res = await chamar({ call_session_id: null, callSessionId: null });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["call_session_id"]);
});

// 3. Tipo incorreto.
Deno.test("auto-scorecard: call_session_id numero devolve 422", async () => {
  const res = await chamar({ call_session_id: 42 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["call_session_id"]);
});

Deno.test("auto-scorecard: callSessionId objeto devolve 422", async () => {
  const res = await chamar({ callSessionId: { id: SESSAO } });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["callSessionId"]);
});

// 4. Valor vazio.
Deno.test("auto-scorecard: call_session_id vazio devolve 422", async () => {
  const res = await chamar({ call_session_id: "" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["call_session_id"]);
});

Deno.test("auto-scorecard: call_session_id acima do teto devolve 422", async () => {
  const res = await chamar({ call_session_id: "a".repeat(101) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["call_session_id"]);
});

// 5. Corpo que nao e objeto.
Deno.test("auto-scorecard: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("auto-scorecard: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("auto-scorecard: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso({}, () =>
    handler(new Request(URL_FN, { method: "POST", headers: { Authorization: `Bearer ${TOKEN_CRON}` } })) as Promise<Response>);
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
