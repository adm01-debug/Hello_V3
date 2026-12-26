// Contrato de corpo da edge score-call.
//
// Cobre o SCHEMA e o HANDLER: so o schema deixaria passar a fiacao errada
// (validacao removida de index.ts:34, ou formato de erro proprio). Nada toca
// banco nem rede: `comBackendFalso` troca o `fetch` global e o handler vem do
// `Deno.serve` capturado (index.ts:9).

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { type Cenario, comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { ScoreCallBodySchema } from "../../_shared/ai-body-schemas.ts";

function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

// index.ts:22-23 le as duas; sem elas o `createClient` estoura antes de qualquer 422.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");
semear("DEEPSEEK_API_KEY", "ia-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/score-call";
const handler = await capturarHandler(() => import("../index.ts"));

const VALIDO = { callSessionId: "sessao-1", templateId: "template-1" };

/** Banco falso com o minimo que index.ts:39-50 precisa para chegar ao 200. */
const CENARIO: Cenario = {
  tabelas: {
    call_sessions: { body: { id: "sessao-1", agent_name: "Ana" } },
    scorecard_criteria: { body: [{ id: "crit-1", label: "Abertura", max_score: 10, weight: 1, description: "" }] },
    call_transcripts_searchable: { body: { full_text: "Cliente: oi." } },
    call_summaries: { body: { summary: "resumo", overall_sentiment: "positive" } },
  },
  insercoes: { call_scorecards: { id: "scorecard-1", total_score: 8, max_total: 10 } },
  falhas: [{
    contem: "api.deepseek.com",
    status: 200,
    body: {
      choices: [{
        message: {
          content: JSON.stringify({
            responses: [{ criterion_id: "crit-1", score: 8, comment: "boa abertura" }],
            feedback: "resumo geral",
          }),
        },
      }],
    },
  }],
};

/** Chamada autenticada (o `/auth/v1/user` falso valida o token) com o corpo pedido. */
function chamar(corpo?: unknown): Promise<Response> {
  const req = new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    ...(corpo === undefined ? {} : { body: typeof corpo === "string" ? corpo : JSON.stringify(corpo) }),
  });
  return comBackendFalso(CENARIO, () => handler(req) as Promise<Response>);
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
Deno.test("score-call: payload valido passa no schema", () => {
  const r = ScoreCallBodySchema.safeParse(VALIDO);
  assertEquals(r.success, true);
  if (r.success) {
    assertEquals(r.data.callSessionId, "sessao-1");
    assertEquals(r.data.templateId, "template-1");
  }
});

Deno.test("score-call: chave extra segue ignorada (schema nao-estrito)", () => {
  assertEquals(ScoreCallBodySchema.safeParse({ ...VALIDO, sobra: 1 }).success, true);
});

Deno.test("score-call (handler): payload valido responde 200 com o scorecard gravado", async () => {
  const res = await chamar(VALIDO);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.scorecard.id, "scorecard-1");
  // So a resposta cujo criterion_id existe na rubrica sobrevive (index.ts:92-93).
  assertEquals(corpo.responses.length, 1);
  assertEquals(corpo.responses[0].criterion_id, "crit-1");
});

// 2. Campos obrigatorios ausentes.
Deno.test("score-call: corpo vazio aponta os dois obrigatorios", async () => {
  const res = await chamar({});
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(
    corpo.fields.map((f: { field: string }) => f.field).sort(),
    ["callSessionId", "templateId"],
  );
});

Deno.test("score-call: templateId ausente aponta so templateId", async () => {
  const res = await chamar({ callSessionId: "sessao-1" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["templateId"]);
});

// 3. Tipo incorreto.
Deno.test("score-call: tipos errados viram 422 nos campos certos", async () => {
  const res = await chamar({ callSessionId: 1, templateId: ["template-1"] });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(
    corpo.fields.map((f: { field: string }) => f.field).sort(),
    ["callSessionId", "templateId"],
  );
});

// 4. Valor vazio e fora do limite.
Deno.test("score-call: callSessionId vazio devolve 422", async () => {
  const res = await chamar({ ...VALIDO, callSessionId: "" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "callSessionId");
});

Deno.test("score-call: templateId vazio devolve 422", async () => {
  const res = await chamar({ ...VALIDO, templateId: "" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "templateId");
});

Deno.test("score-call: id so com espacos segue ACEITO (requiredId sem trim)", async () => {
  // `requiredId` (ai-body-schemas.ts:12) e `z.string().min(1).max(100)`, sem trim:
  // "   " tem comprimento 3 e passa. Fixa o comportamento de hoje, que so muda
  // junto com o schema compartilhado.
  assertEquals(ScoreCallBodySchema.safeParse({ ...VALIDO, callSessionId: "   " }).success, true);
  const res = await chamar({ ...VALIDO, callSessionId: "   " });
  assertEquals(res.status, 200);
});

Deno.test("score-call: id acima de 100 caracteres devolve 422", async () => {
  for (const campo of ["callSessionId", "templateId"]) {
    const res = await chamar({ ...VALIDO, [campo]: "x".repeat(101) });
    assertEquals(res.status, 422, `${campo} longo nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, campo);
  }
});

// 5. Corpo que nao e objeto.
Deno.test("score-call: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("score-call: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("score-call: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
