// Contrato de corpo da edge send-survey.
//
// A entrada da ALLOWLIST_TESTE dizia "SendSurveyBodySchema (../_shared/ai-body-schemas.ts)
// consumido por validateBody() em index.ts:15" — confere (index.ts:6 importa o schema,
// index.ts:15 chama validateBody), e o 422 do formato unico vem de
// `_shared/validator.ts:88-131`. Faltava a matriz de casos.
//
// Cuidado de contrato: em `SendSurveyBodySchema` (ai-body-schemas.ts:84-90) os CINCO campos
// sao `.optional()` e nenhum tem `.min(1)`. Logo NAO existe "campo obrigatorio ausente" no
// contrato: corpo `{}` e `survey_id: ""` passam a validacao e morrem na regra de negocio de
// index.ts:24-29 (400 `{ code: "BAD_REQUEST", error: "survey_id required" }`). Os testes
// cobram esse comportamento real em vez de inventar um 422 que a edge nao da.
//
// Nada toca banco nem rede: `comBackendFalso` troca o `fetch` global e o handler vem do
// `Deno.serve` capturado por `capture-handler.ts`.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { ID_MAX, SendSurveyBodySchema } from "../../_shared/ai-body-schemas.ts";

/** Isola o ambiente: o valor semeado volta ao original no unload. */
function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

// `exigirSessao` (index.ts:80-104) e o `createClient` de index.ts:31-34 precisam destas tres.
// Valores obviamente falsos: nenhuma delas e credencial de verdade.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/send-survey";
const handler = await capturarHandler(() => import("../index.ts"));

const PESQUISA = { id: "sv-1", name: "NPS pos-chamada", is_active: true };

/**
 * Chamada autenticada: `exigirSessao` (index.ts:11-12, 80-104) exige `Authorization` e um
 * usuario de `auth.getUser()` ANTES da validacao de corpo — o Supabase falso responde
 * `/auth/v1/user`, entao o teste chega no `validateBody`.
 */
function chamar(body?: unknown): Promise<Response> {
  const req = new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
  });
  return comBackendFalso(
    {
      tabelas: { surveys: { body: PESQUISA } },
      insercoes: { survey_responses: { id: "resp-1" } },
      // E196: o handler so age para admin, supervisor ou agent (RPC get_user_role).
      rpc: { get_user_role: { body: "agent" } },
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
Deno.test("send-survey: payload valido passa no schema", () => {
  const r = SendSurveyBodySchema.safeParse({
    survey_id: "sv-1",
    account_id: "acc-1",
    contact_id: "ct-1",
    call_session_id: "cs-1",
    channel: "in_app",
  });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.survey_id, "sv-1");
});

Deno.test("send-survey (handler): payload valido responde 200 com o response_id", async () => {
  const res = await chamar({ survey_id: "sv-1", channel: "in_app" });
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.ok, true);
  assertEquals(corpo.response_id, "resp-1");
  assertEquals(corpo.survey_name, "NPS pos-chamada");
});

// 2. "Campo obrigatorio ausente" nao existe no contrato: os cinco campos sao optional
//    (ai-body-schemas.ts:85-89). Corpo vazio passa a validacao e cai no 400 de negocio.
Deno.test("send-survey (handler): corpo vazio nao vira 422 — cai no 400 de negocio", async () => {
  const res = await chamar({});
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, "BAD_REQUEST");
  assertEquals(corpo.error, "survey_id required");
});

// 3. Tipo incorreto.
Deno.test("send-survey (handler): survey_id de tipo errado devolve 422 apontando survey_id", async () => {
  for (const valor of [7, true, [], { id: "sv-1" }]) {
    const res = await chamar({ survey_id: valor });
    assertEquals(res.status, 422, `survey_id ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["survey_id"]);
  }
});

Deno.test("send-survey (handler): varios campos de tipo errado viram 422 com todos listados", async () => {
  const res = await chamar({ survey_id: 1, account_id: [], contact_id: true, channel: {} });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(
    corpo.fields.map((f: { field: string }) => f.field).sort(),
    ["account_id", "channel", "contact_id", "survey_id"],
  );
});

// 4. Valor vazio: aceito pelo contrato, recusado pelo negocio (`!survey_id`, index.ts:24).
Deno.test("send-survey (handler): survey_id vazio cai no 400 de negocio", async () => {
  assertEquals(SendSurveyBodySchema.safeParse({ survey_id: "" }).success, true);
  const res = await chamar({ survey_id: "" });
  assertEquals(res.status, 400);
  assertEquals((await res.json()).error, "survey_id required");
});

Deno.test("send-survey (handler): survey_id so com espaco passa o contrato e chega no banco", async () => {
  // index.ts:24 so testa `!survey_id`: "   " e truthy, entao a edge consulta a tabela
  // `surveys` com esse id. O falso devolve a pesquisa ativa, logo 200 — sem trim em
  // lugar nenhum. Registrado como esta, sem mudar a logica.
  assertEquals(SendSurveyBodySchema.safeParse({ survey_id: "   " }).success, true);
  const res = await chamar({ survey_id: "   " });
  assertEquals(res.status, 200);
  assertEquals((await res.json()).response_id, "resp-1");
});

// 5. Valor fora do limite (nao ha enum neste schema; ha os tetos de 100 e 30 caracteres).
Deno.test("send-survey (handler): survey_id acima de ID_MAX devolve 422", async () => {
  const res = await chamar({ survey_id: "s".repeat(ID_MAX + 1) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "survey_id");
});

Deno.test("send-survey (handler): channel acima de 30 caracteres devolve 422", async () => {
  const res = await chamar({ survey_id: "sv-1", channel: "c".repeat(31) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "channel");
});

// 6. Corpo que nao e objeto.
Deno.test("send-survey (handler): corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 7. Corpo que nem e JSON.
Deno.test("send-survey (handler): corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("send-survey (handler): corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
