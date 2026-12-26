// Contrato de corpo da edge redact-sensitive-audio.
//
// Antes desta etapa a edge recusava corpo errado com
// `400 { code: "BAD_REQUEST", error: "Dados inválidos", details: {...} }` — formato
// so dela — e corpo que nem era JSON virava 500 (o `req.json()` cru estourava no
// catch generico). Agora vale o formato unico de `_shared/contract.ts`:
// 422 VALIDATION_ERROR / 400 INVALID_JSON. Esta edge trata dado sensivel
// (mascaramento de transcricao), entao o pedido malformado nao pode se disfarcar
// de erro do servidor.
//
// Cobre o SCHEMA e o HANDLER: so o schema nao prova o 422. Nada aqui toca banco
// nem rede (comBackendFalso).

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { RedactSensitiveAudioBodySchema } from "../schema.ts";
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

const URL_FN = "https://test.invalid/functions/v1/redact-sensitive-audio";

function post(body: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

/** Roda o handler com Supabase falso (rate limit libera por padrao). */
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
Deno.test("redact-sensitive-audio: payload valido passa no schema", () => {
  const r = RedactSensitiveAudioBodySchema.safeParse({ callSessionId: "cs-1" });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.callSessionId, "cs-1");
});

Deno.test("redact-sensitive-audio: chave extra e id nao-UUID seguem aceitos", () => {
  // O validador legado so exigia texto de 1 a 64 e ignorava chave extra: exigir
  // UUID ou recusar chave extra agora quebraria chamador em producao.
  const r = RedactSensitiveAudioBodySchema.safeParse({ callSessionId: "sessao-123", sobrando: true });
  assertEquals(r.success, true);
});

Deno.test("redact-sensitive-audio: payload valido nao cai em 422", async () => {
  const res = await chamar({ callSessionId: "cs-1" });
  assert(res.status !== 422, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
});

// 2. Campo obrigatorio ausente.
Deno.test("redact-sensitive-audio: callSessionId ausente devolve 422 apontando o campo", async () => {
  const res = await chamar({});
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["callSessionId"]);
});

// 3. Tipo incorreto.
Deno.test("redact-sensitive-audio: tipo incorreto devolve 422", async () => {
  for (const payload of [{ callSessionId: 42 }, { callSessionId: ["cs-1"] }, { callSessionId: { id: "cs-1" } }]) {
    const res = await chamar(payload);
    assertEquals(res.status, 422, `aceitou ${JSON.stringify(payload)}`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "callSessionId");
  }
});

// 4. Valor vazio e acima do teto.
Deno.test("redact-sensitive-audio: callSessionId vazio devolve 422", async () => {
  const res = await chamar({ callSessionId: "" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "callSessionId");
});

Deno.test("redact-sensitive-audio: callSessionId acima do teto devolve 422", async () => {
  const res = await chamar({ callSessionId: "c".repeat(65) });
  assertEquals(res.status, 422);
  assertFormatoUnico(await res.json());
});

// 5. Corpo que nao e objeto.
Deno.test("redact-sensitive-audio: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("redact-sensitive-audio: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("redact-sensitive-audio: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso({}, () =>
    handler(new Request(URL_FN, { method: "POST", headers: { Authorization: "Bearer token-de-teste" } })));
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
