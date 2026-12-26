// Contrato de corpo da edge analyze-sentiment.
//
// Antes desta etapa a edge respondia `400 { code: "BAD_REQUEST", details }` com um
// formato so dela; agora toda falha de validacao de corpo sai no formato unico
// (`422 VALIDATION_ERROR` / `400 INVALID_JSON` de `_shared/contract.ts`).
//
// Cobre o SCHEMA e o HANDLER: so o schema deixaria passar a fiacao errada
// (validacao removida do handler, ou 400 antigo mantido). Nada toca banco nem
// rede: `comBackendFalso` troca o `fetch` global.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { AnalyzeSentimentBodySchema } from "../schema.ts";
import { handler } from "../handler.ts";

/** Isola o ambiente: o valor semeado volta ao original no unload. */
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
semear("DEEPSEEK_API_KEY", "chave-de-teste");

const URL_FN = "https://test.invalid/functions/v1/analyze-sentiment";

function post(corpo: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer token-de-teste",
    },
    body: typeof corpo === "string" ? corpo : JSON.stringify(corpo),
  });
}

/** Roda o handler com Supabase falso (a RPC de rate limit libera por padrao). */
function chamar(corpo: unknown): Promise<Response> {
  return comBackendFalso({}, () => handler(post(corpo)));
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
Deno.test("analyze-sentiment: payload valido passa no schema", () => {
  const r = AnalyzeSentimentBodySchema.safeParse({
    transcription: "cliente elogiou o atendimento",
    callSessionId: "sessao-1",
  });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.callSessionId, "sessao-1");
});

Deno.test("analyze-sentiment: callSessionId ausente ou null segue aceito", () => {
  // `optional()` legado (validate-schema.ts:44-49) tratava null como ausente:
  // apertar isso agora recusaria chamador que ja manda null.
  for (const valor of [undefined, null]) {
    const r = AnalyzeSentimentBodySchema.safeParse({ transcription: "oi", callSessionId: valor });
    assertEquals(r.success, true, `callSessionId ${String(valor)} foi recusado`);
  }
});

Deno.test("analyze-sentiment: callSessionId null nao vira 422 no handler", async () => {
  // Caso real de producao: `src/hooks/useRecordings.ts:163` manda
  // `recording?.call_session_id`, coluna anulavel. Com `.optional()` puro no
  // schema este pedido passaria a receber 422.
  const res = await chamar({ transcription: "oi", callSessionId: null });
  assert(res.status !== 422, `callSessionId null recusado: ${res.status}`);
  assertEquals(res.status, 200);
});

Deno.test("analyze-sentiment: chave extra continua ignorada", () => {
  const r = AnalyzeSentimentBodySchema.safeParse({ transcription: "oi", extra: 1 });
  assertEquals(r.success, true);
});

Deno.test("analyze-sentiment: payload valido nao cai em 422 nem 400", async () => {
  const res = await chamar({ transcription: "cliente elogiou o atendimento" });
  assert(res.status !== 422 && res.status !== 400, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  assertEquals((await res.json()).success, true);
});

// 2. Campo obrigatorio ausente.
Deno.test("analyze-sentiment: transcription ausente devolve 422 apontando o campo", async () => {
  const res = await chamar({ callSessionId: "sessao-1" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["transcription"]);
});

// 3. Tipo incorreto.
Deno.test("analyze-sentiment: transcription de tipo errado devolve 422", async () => {
  for (const valor of [42, true, ["texto"], { a: 1 }]) {
    const res = await chamar({ transcription: valor });
    assertEquals(res.status, 422, `transcription ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "transcription");
  }
});

Deno.test("analyze-sentiment: callSessionId de tipo errado devolve 422", async () => {
  const res = await chamar({ transcription: "oi", callSessionId: 7 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "callSessionId");
});

// 4. Valor vazio e acima do teto.
Deno.test("analyze-sentiment: transcription vazia devolve 422", async () => {
  const res = await chamar({ transcription: "" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "transcription");
});

Deno.test("analyze-sentiment: transcription acima de 50000 devolve 422", async () => {
  const res = await chamar({ transcription: "a".repeat(50001) });
  assertEquals(res.status, 422);
  assertFormatoUnico(await res.json());
});

Deno.test("analyze-sentiment: callSessionId acima de 100 devolve 422", async () => {
  const res = await chamar({ transcription: "oi", callSessionId: "s".repeat(101) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "callSessionId");
});

// 5. Corpo que nao e objeto.
Deno.test("analyze-sentiment: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("analyze-sentiment: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("analyze-sentiment: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso({}, () =>
    handler(new Request(URL_FN, {
      method: "POST",
      headers: { "Authorization": "Bearer token-de-teste" },
    })));
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
