// Contrato de corpo da edge publica chat-widget-session.
//
// A falha de SCHEMA ja saia em 422 com `fields`, mas com `message: "Dados
// invalidos"` — string que o front mostra ao usuario (`src/lib/edgeError.ts:113`) e
// que so esta edge e `chatbot-respond` falavam. Agora a resposta vem inteira de
// `validationErrorResponse` (`_shared/contract.ts`), com a `message` do contrato.
//
// Fora do escopo desta etapa: corpo que nem e JSON NAO vira 400 INVALID_JSON aqui —
// o `.catch(() => ({}))` de `index.ts:29` e deliberado (o widget chama sem body e
// isso significa "sessao nova"), por isso nenhum caso abaixo o exercita.
//
// Nada aqui toca banco nem rede: o Supabase e falso (comBackendFalso) e o handler e
// capturado do `Deno.serve`.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { ChatWidgetSessionSchema } from "../schema.ts";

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

const handler = await capturarHandler(() => import("../index.ts"));
const URL_FN = "https://test.invalid/functions/v1/chat-widget-session";

// Edge publica e anonima: nao ha header de auth: a unica barreira antes da
// validacao e o rate limit por IP (index.ts:17), que o backend falso libera.
function post(body: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function chamar(body: unknown): Promise<Response> {
  return comBackendFalso(
    { insercoes: { chat_sessions: { id: "s-1", visitor_token: "vt-1" } } },
    () => handler(post(body)) as Promise<Response>,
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
Deno.test("chat-widget-session: payload valido passa no schema", () => {
  const r = ChatWidgetSessionSchema.safeParse({ action: "create", visitor_name: "Joao" });
  assertEquals(r.success, true);
});

Deno.test("chat-widget-session: payload valido nao cai em 422", async () => {
  const res = await chamar({ action: "create", visitor_name: "Joao" });
  assert(res.status !== 422, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  assertEquals((await res.json()).visitor_token, "vt-1");
});

Deno.test("chat-widget-session: corpo vazio segue sendo sessao nova", () => {
  // Todo campo e opcional: `{}` vira action 'create' (index.ts:40).
  assertEquals(ChatWidgetSessionSchema.safeParse({}).success, true);
});

// 2. Valor fora do enum.
Deno.test("chat-widget-session: action desconhecida devolve 422 no formato unico", async () => {
  const res = await chamar({ action: "explodir" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["action"]);
});

// 3. Tipo incorreto.
Deno.test("chat-widget-session: visitor_name numero devolve 422 no formato unico", async () => {
  const res = await chamar({ action: "create", visitor_name: 42 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["visitor_name"]);
});

Deno.test("chat-widget-session: device_info texto devolve 422 no formato unico", async () => {
  const res = await chamar({ action: "create", device_info: "mobile" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["device_info"]);
});

// 4. Teto de tamanho.
Deno.test("chat-widget-session: message acima do teto devolve 422 no formato unico", async () => {
  const res = await chamar({ action: "send_message", visitor_token: "vt-1", message: "x".repeat(4001) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["message"]);
});

// 5. Corpo que nao e objeto.
Deno.test("chat-widget-session: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});
