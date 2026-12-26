// Contrato de corpo da edge elevenlabs-conversation-token.
//
// A validacao acontece em handler.ts (`validateBody` com
// `ElevenLabsTokenBodySchema`, de `_shared/numeric-body-schemas.ts:128`), DEPOIS
// do 401 de Authorization, do 401 de sessao e do 503 de `ELEVENLABS_API_KEY`
// ausente. Por isso todo teste manda Authorization e o ambiente semeia a chave —
// sem isso o 422 nunca seria exercitado. A ordem das checagens nao muda aqui.
//
// O corpo da edge foi movido de `index.ts` para `handler.ts` nesta etapa (o
// `serve()` do std no topo do modulo subiria uma porta se o teste importasse
// `index.ts`); nenhuma linha de logica mudou.
//
// ATENCAO ao desenho do schema: os dois campos sao `.optional()`
// (numeric-body-schemas.ts:129-130), entao NAO existe "campo obrigatorio
// ausente": `{}` passa no schema e para no 400 BAD_REQUEST de handler.ts
// (`!resolvedAgentId`). Nao ha enum nem valor vazio recusado pelo schema:
// `z.string().max(100)` aceita "" e "   ", e quem recusa "" e o `||` do handler.
//
// Nada toca rede: `comBackendFalso` troca o `fetch` global, inclusive o da
// ElevenLabs.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { ElevenLabsTokenBodySchema } from "../../_shared/numeric-body-schemas.ts";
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
// Sem esta, o handler responde 503 antes de chegar na validacao.
semear("ELEVENLABS_API_KEY", "chave-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/elevenlabs-conversation-token";
const VALIDO = { agentId: "agente-0001" };

// A unica chamada externa da edge e a da ElevenLabs; aqui ela e falsa.
const CENARIO = {
  falhas: [{
    contem: "api.elevenlabs.io",
    status: 200,
    body: { signed_url: "wss://test.invalid/convai/assinado" },
  }],
};

function chamar(body?: unknown): Promise<Response> {
  const req = new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
  });
  return comBackendFalso(CENARIO, () => handler(req));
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
Deno.test("elevenlabs-conversation-token: payload valido passa no schema", () => {
  const r = ElevenLabsTokenBodySchema.safeParse({ agentId: "agente-0001", useDefaultAgent: true });
  assertEquals(r.success, true);
  if (r.success) {
    assertEquals(r.data.agentId, "agente-0001");
    assertEquals(r.data.useDefaultAgent, true);
  }
});

Deno.test("elevenlabs-conversation-token (handler): payload valido responde 200 com a URL assinada", async () => {
  const res = await chamar(VALIDO);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.signed_url, "wss://test.invalid/convai/assinado");
});

Deno.test("elevenlabs-conversation-token (handler): useDefaultAgent usa o agente padrao do ambiente", async () => {
  semear("ELEVENLABS_AGENT_ID", "agente-padrao");
  const res = await chamar({ useDefaultAgent: true });
  assertEquals(res.status, 200);
  assertEquals((await res.json()).signed_url, "wss://test.invalid/convai/assinado");
});

// 2. Nao ha campo obrigatorio: `{}` passa no schema e para no 400 do handler.
Deno.test("elevenlabs-conversation-token: schema nao tem campo obrigatorio (os dois sao optional)", () => {
  // numeric-body-schemas.ts:129-130 — `{}` e payload valido PARA O SCHEMA.
  assertEquals(ElevenLabsTokenBodySchema.safeParse({}).success, true);
});

Deno.test("elevenlabs-conversation-token (handler): sem agentId e sem padrao e 400 BAD_REQUEST, nao 422", async () => {
  Deno.env.delete("ELEVENLABS_AGENT_ID");
  const res = await chamar({});
  assert(res.status !== 422, `corpo vazio virou 422: ${res.status}`);
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, "BAD_REQUEST");
  assert(corpo.code !== INVALID_JSON_CODE, "corpo vazio virou INVALID_JSON");
});

// 3. Tipo incorreto.
Deno.test("elevenlabs-conversation-token (handler): agentId de tipo errado devolve 422", async () => {
  for (const valor of [42, true, [], { id: 1 }]) {
    const res = await chamar({ agentId: valor });
    assertEquals(res.status, 422, `agentId ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "agentId");
  }
});

Deno.test("elevenlabs-conversation-token (handler): useDefaultAgent de tipo errado devolve 422", async () => {
  for (const valor of ["sim", 1, []]) {
    const res = await chamar({ ...VALIDO, useDefaultAgent: valor });
    assertEquals(res.status, 422, `useDefaultAgent ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "useDefaultAgent");
  }
});

Deno.test("elevenlabs-conversation-token (handler): os dois campos errados saem no mesmo 422", async () => {
  const res = await chamar({ agentId: 1, useDefaultAgent: "talvez" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field).sort(), ["agentId", "useDefaultAgent"]);
});

// 4. Valor vazio: aceito pelo schema, tratado pelo handler.
Deno.test("elevenlabs-conversation-token (handler): agentId vazio cai no 400 do handler, nao no 422", async () => {
  // `agentId || ...` (handler.ts) trata "" como ausente; o schema aceita "".
  Deno.env.delete("ELEVENLABS_AGENT_ID");
  const res = await chamar({ agentId: "" });
  assert(res.status !== 422, `agentId "" virou 422: ${res.status}`);
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, "BAD_REQUEST");
});

Deno.test("elevenlabs-conversation-token (handler): agentId so com espacos e aceito e vira chamada", async () => {
  // "   " e truthy: o handler o usa como agente. Nao e 422 — se virar, alguem
  // apertou o schema e mudou o contrato sem dizer.
  const res = await chamar({ agentId: "   " });
  assert(res.status !== 422, `agentId "   " virou 422: ${res.status}`);
  assertEquals(res.status, 200);
});

// 5. Valor acima do limite do schema.
Deno.test("elevenlabs-conversation-token (handler): agentId acima de 100 caracteres devolve 422", async () => {
  const res = await chamar({ agentId: "x".repeat(101) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "agentId");
});

// 6. Corpo que nao e objeto.
Deno.test("elevenlabs-conversation-token (handler): corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 7. Corpo que nem e JSON.
Deno.test("elevenlabs-conversation-token (handler): corpo nao-JSON devolve 400 INVALID_JSON, nao 500", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("elevenlabs-conversation-token (handler): corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
