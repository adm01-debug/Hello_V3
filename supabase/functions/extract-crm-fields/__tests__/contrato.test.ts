// Contrato de corpo da edge extract-crm-fields.
//
// Antes desta etapa a edge recusava corpo errado com
// `400 { code: "BAD_REQUEST", error: "Dados inválidos", details: {...} }` — formato
// so dela — e corpo que nem era JSON virava 500 (o `req.json()` cru estourava no
// catch generico). Agora vale o formato unico de `_shared/contract.ts`:
// 422 VALIDATION_ERROR / 400 INVALID_JSON.
//
// Cobre o SCHEMA e o HANDLER: so o schema nao prova o 422 (fixar o schema no
// index.ts ou apagar a validacao deixaria um teste so de schema verde).
// Nada aqui toca banco nem rede: o Supabase e o gateway de IA sao falsos
// (comBackendFalso).

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { ExtractCrmFieldsBodySchema } from "../schema.ts";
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
// A checagem da chave da IA vem ANTES da validacao do corpo (handler.ts): sem ela
// todo caso cairia em 503 e nunca exercitaria o contrato.
semear("DEEPSEEK_API_KEY", "chave-de-teste-nao-usada");

const URL_FN = "https://test.invalid/functions/v1/extract-crm-fields";
const TRANSCRICAO = "Cliente falou do orcamento e do prazo na reuniao de hoje.";

function post(body: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

/** Roda o handler com Supabase/IA falsos (rate limit libera por padrao). */
function chamar(body: unknown): Promise<Response> {
  return comBackendFalso({}, () => handler(post(body)));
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
Deno.test("extract-crm-fields: payload valido passa no schema", () => {
  const r = ExtractCrmFieldsBodySchema.safeParse({
    callSessionId: "cs-1",
    transcript: TRANSCRICAO,
    contactId: "ct-1",
  });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.contactId, "ct-1");
});

Deno.test("extract-crm-fields: opcional ausente, null e chave extra seguem aceitos", () => {
  // O validador legado ignorava chave extra e `optional()` aceitava null: apertar
  // qualquer um dos dois recusaria chamador que hoje responde 200.
  for (const payload of [
    { callSessionId: "cs-1", transcript: TRANSCRICAO },
    { callSessionId: "cs-1", transcript: TRANSCRICAO, contactId: null },
    { callSessionId: "cs-1", transcript: TRANSCRICAO, sobrando: true },
  ]) {
    const r = ExtractCrmFieldsBodySchema.safeParse(payload);
    assertEquals(r.success, true, `recusado: ${JSON.stringify(payload)}`);
    if (r.success) assertEquals(r.data.contactId, undefined);
  }
});

Deno.test("extract-crm-fields: payload valido nao cai em 422", async () => {
  const res = await chamar({ callSessionId: "cs-1", transcript: TRANSCRICAO });
  assert(res.status !== 422, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
});

// 2. Campo obrigatorio ausente.
Deno.test("extract-crm-fields: corpo vazio devolve 422 apontando os obrigatorios", async () => {
  const res = await chamar({});
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(
    corpo.fields.map((f: { field: string }) => f.field).sort(),
    ["callSessionId", "transcript"],
  );
});

Deno.test("extract-crm-fields: transcript ausente devolve 422 apontando transcript", async () => {
  const res = await chamar({ callSessionId: "cs-1" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["transcript"]);
});

// 3. Tipo incorreto.
Deno.test("extract-crm-fields: tipo incorreto devolve 422", async () => {
  for (const payload of [
    { callSessionId: 42, transcript: TRANSCRICAO },
    { callSessionId: "cs-1", transcript: ["a"] },
    { callSessionId: "cs-1", transcript: TRANSCRICAO, contactId: 7 },
  ]) {
    const res = await chamar(payload);
    assertEquals(res.status, 422, `aceitou ${JSON.stringify(payload)}`);
    assertFormatoUnico(await res.json());
  }
});

// 4. Valor vazio e acima do teto.
Deno.test("extract-crm-fields: callSessionId vazio devolve 422", async () => {
  const res = await chamar({ callSessionId: "", transcript: TRANSCRICAO });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "callSessionId");
});

Deno.test("extract-crm-fields: transcript curto demais devolve 422", async () => {
  // O piso de 20 caracteres ja existia no validador legado (index.ts:51).
  const res = await chamar({ callSessionId: "cs-1", transcript: "curta" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "transcript");
});

Deno.test("extract-crm-fields: campo acima do teto devolve 422", async () => {
  const res = await chamar({ callSessionId: "c".repeat(65), transcript: TRANSCRICAO });
  assertEquals(res.status, 422);
  assertFormatoUnico(await res.json());
});

// 5. Corpo que nao e objeto.
Deno.test("extract-crm-fields: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("extract-crm-fields: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("extract-crm-fields: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso({}, () =>
    handler(new Request(URL_FN, { method: "POST", headers: { Authorization: "Bearer token-de-teste" } })));
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
