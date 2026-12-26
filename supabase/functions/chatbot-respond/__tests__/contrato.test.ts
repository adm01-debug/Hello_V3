// Contrato de corpo da edge chatbot-respond.
//
// A falha de SCHEMA ja saia em 422 com `fields`, mas com `message: "Dados
// invalidos"` — string que o front mostra ao usuario (`src/lib/edgeError.ts:113`)
// e que so esta edge e `chat-widget-session` falavam. Agora a resposta vem inteira
// de `validationErrorResponse` (`_shared/contract.ts`), com a `message` do contrato.
//
// Fora do escopo desta etapa, e por isso ASSERTADO COMO ESTA: os dois 400 do
// contrato historico da edge (campo obrigatorio ausente em index.ts:31 e
// `conversation_id` fora de uuid em index.ts:38), preservados de proposito para nao
// quebrar o chamador atual.
//
// Nada aqui toca banco nem rede: a validacao de corpo acontece ANTES do auth e do
// rate limit (index.ts:45 vs index.ts:84), entao o handler responde sem um fetch.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { ChatbotRespondSchema } from "../schema.ts";
import { handler } from "../index.ts";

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

const URL_FN = "https://test.invalid/functions/v1/chatbot-respond";
const CONV = "3f9d2b70-2f47-4f0a-9a5e-0f0f0f0f0f0f";

function post(body: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const chamar = (body: unknown): Promise<Response> => handler(post(body));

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
Deno.test("chatbot-respond: payload valido passa no schema", () => {
  const r = ChatbotRespondSchema.safeParse({ conversation_id: CONV, user_message: "qual o prazo?" });
  assertEquals(r.success, true);
});

Deno.test("chatbot-respond: payload valido nao cai em 422", async () => {
  // Sem visitor_token e sem sessao o handler para em 401 (index.ts:88) — o que
  // importa aqui e que o corpo valido nunca vira 422.
  const res = await chamar({ conversation_id: CONV, user_message: "qual o prazo?" });
  assert(res.status !== 422, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 401);
});

// 2. Falha de schema: 422 no formato unico, com a `message` do contrato.
Deno.test("chatbot-respond: user_message acima do teto devolve 422 no formato unico", async () => {
  const res = await chamar({ conversation_id: CONV, user_message: "x".repeat(4001) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["user_message"]);
});

Deno.test("chatbot-respond: visitor_token acima do teto devolve 422 no formato unico", async () => {
  const res = await chamar({
    conversation_id: CONV,
    user_message: "oi",
    visitor_token: "t".repeat(201),
  });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["visitor_token"]);
});

// 3. Tipo incorreto.
Deno.test("chatbot-respond: visitor_token numero devolve 422 no formato unico", async () => {
  const res = await chamar({ conversation_id: CONV, user_message: "oi", visitor_token: 123 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["visitor_token"]);
});

// 4. Contrato historico (400), fora do escopo desta etapa.
Deno.test("chatbot-respond: campo obrigatorio ausente segue no 400 proprio da edge", async () => {
  const res = await chamar({ user_message: "oi" });
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, "BAD_REQUEST");
});

Deno.test("chatbot-respond: conversation_id fora de uuid segue no 400 proprio da edge", async () => {
  const res = await chamar({ conversation_id: "abc", user_message: "oi" });
  assertEquals(res.status, 400);
  assertEquals((await res.json()).error, "conversation_id invalido");
});
