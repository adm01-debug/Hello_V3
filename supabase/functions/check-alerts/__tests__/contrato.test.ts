// Contrato de corpo da edge check-alerts.
//
// O 422 do formato unico ja vinha de `validateBody` (`_shared/validator.ts`), mas
// `callSessionId` e `.optional()` no schema compartilhado
// (`_shared/numeric-body-schemas.ts:34`), entao a falta do campo PASSAVA pelo
// validateBody e caia num `400 { code: "BAD_REQUEST", error: "Dados invalidos" }`
// sem `message` e sem `fields` — o front nao tinha campo para destacar
// (`src/lib/edgeError.ts:126`). Agora essa falta tambem e 422 no formato unico.
// O schema compartilhado NAO foi apertado (apertar la mudaria o criterio de quem o
// reusar); a regra ficou na propria edge, com `campo()` de `_shared/contract.ts`.
//
// Nada aqui toca banco nem rede: o Supabase e falso (comBackendFalso) e o handler e
// importado de `handler.ts` (o `index.ts` so chama `serve`).

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { CheckAlertsBodySchema } from "../../_shared/numeric-body-schemas.ts";
import { handler } from "../handler.ts";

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

const URL_FN = "https://test.invalid/functions/v1/check-alerts";
const SESSAO = "11111111-2222-4333-8444-555555555555";

function post(body: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      // A validacao so roda depois do requireRole (handler.ts:18): sem Bearer seria 401.
      Authorization: "Bearer jwt-de-teste",
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

/** Papel admin: `requireRole(['admin','supervisor'])` resolve pela rpc get_user_role. */
function chamar(body: unknown): Promise<Response> {
  return comBackendFalso(
    {
      rpc: { get_user_role: { body: "admin" } },
      insercoes: { call_alerts: [{ id: "a-1" }] },
    },
    () => handler(post(body)),
  );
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

// 1. Payload valido.
Deno.test("check-alerts: payload valido nao cai em 422", async () => {
  const res = await chamar({ callSessionId: SESSAO, sentiment: "neutral", satisfaction: 8 });
  assert(res.status !== 422, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  assertEquals((await res.json()).success, true);
});

// 2. Campo obrigatorio na pratica, mas `.optional()` no schema compartilhado: a
// falta chega ao handler e vira 422 apontando o campo.
Deno.test("check-alerts: callSessionId ausente devolve 422 apontando callSessionId", async () => {
  // O schema compartilhado aceita `{}` — e por isso que o caso chega ao handler.
  assertEquals(CheckAlertsBodySchema.safeParse({}).success, true);

  const res = await chamar({});
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["callSessionId"]);
});

Deno.test("check-alerts: callSessionId vazio devolve 422 apontando callSessionId", async () => {
  const res = await chamar({ callSessionId: "" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["callSessionId"]);
});

// 3. Falha do proprio schema: 422 que ja vinha de validateBody.
Deno.test("check-alerts: satisfaction fora da faixa devolve 422 apontando satisfaction", async () => {
  const res = await chamar({ callSessionId: SESSAO, satisfaction: 11 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["satisfaction"]);
});

Deno.test("check-alerts: callSessionId numero devolve 422 apontando callSessionId", async () => {
  const res = await chamar({ callSessionId: 42 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["callSessionId"]);
});

// 4. Corpo que nao e objeto.
Deno.test("check-alerts: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 5. Corpo que nem e JSON.
Deno.test("check-alerts: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});
