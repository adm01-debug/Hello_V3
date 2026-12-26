// Contrato de corpo da edge whatsapp-rewrite.
//
// Antes desta etapa a edge respondia `400 { code: "BAD_REQUEST", error: "Dados
// inválidos", details }` (formato so dela) e corpo que nem era JSON virava 500 no
// catch generico. Agora toda falha de validacao de corpo sai no formato unico de
// `_shared/contract.ts` (422 VALIDATION_ERROR / 400 INVALID_JSON). Cobre o schema E
// o handler; nada aqui toca banco, nem a IA (Supabase e provedor falsos via
// comBackendFalso; o handler e funcao exportada de handler.ts).

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso, type Cenario } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { WhatsappRewriteBodySchema } from "../schema.ts";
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
// O controle de taxa (`onError: 'deny'`) usa o cliente de servico: sem a chave ele
// nega e a edge responde 429 antes de chegar na validacao de corpo.
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");
semear("DEEPSEEK_API_KEY", "chave-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/whatsapp-rewrite";

// O provedor de IA responde com a mensagem reescrita no caminho feliz.
const CENARIO: Cenario = {
  falhas: [{
    contem: "api.deepseek.com",
    status: 200,
    body: { choices: [{ message: { content: "Bom dia! Poderia confirmar o pedido?" } }] },
  }],
};

function post(body: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer jwt-falso" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function chamar(body: unknown): Promise<Response> {
  return comBackendFalso(CENARIO, () => handler(post(body)));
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
Deno.test("whatsapp-rewrite: payload valido passa no schema", () => {
  const r = WhatsappRewriteBodySchema.safeParse({
    message: "bom dia, confirma o pedido?",
    tone: "amigavel",
    context: "cliente aguardando entrega",
  });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.tone, "amigavel");
});

Deno.test("whatsapp-rewrite: payload valido nao cai em 422", async () => {
  const res = await chamar({ message: "bom dia, confirma o pedido?", tone: "amigavel", context: "entrega" });
  assert(res.status !== 422, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.tone, "amigavel");
  assert(typeof corpo.rewritten === "string" && corpo.rewritten.length > 0);
});

// 2. Campo obrigatorio ausente.
Deno.test("whatsapp-rewrite: message ausente devolve 422 apontando message", async () => {
  const res = await chamar({ tone: "amigavel" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["message"]);
});

// 3. Tipo incorreto.
Deno.test("whatsapp-rewrite: message numero devolve 422", async () => {
  const res = await chamar({ message: 42 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "message");
});

Deno.test("whatsapp-rewrite: tone objeto devolve 422", async () => {
  const res = await chamar({ message: "oi", tone: { nome: "amigavel" } });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "tone");
});

// 4. Valor vazio e acima do teto.
Deno.test("whatsapp-rewrite: message vazia devolve 422", async () => {
  const res = await chamar({ message: "" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "message");
});

Deno.test("whatsapp-rewrite: valores acima do teto viram 422", async () => {
  for (const [body, campo] of [
    [{ message: "a".repeat(4001) }, "message"],
    [{ message: "oi", tone: "a".repeat(21) }, "tone"],
    [{ message: "oi", context: "a".repeat(501) }, "context"],
  ] as Array<[Record<string, unknown>, string]>) {
    const res = await chamar(body);
    assertEquals(res.status, 422, `${campo} acima do teto nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, campo);
  }
});

// Fidelidade: `tone` e texto livre e o handler cai em 'profissional' quando nao
// reconhece; virar `z.enum` recusaria com 422 corpo que hoje responde 200.
Deno.test("whatsapp-rewrite: tone desconhecido segue aceito e cai em profissional", async () => {
  assertEquals(WhatsappRewriteBodySchema.safeParse({ message: "oi", tone: "jocoso" }).success, true);
  const res = await chamar({ message: "oi", tone: "jocoso" });
  assertEquals(res.status, 200);
  assertEquals((await res.json()).tone, "profissional");
});

Deno.test("whatsapp-rewrite: tone/context nulos e chave extra seguem aceitos", async () => {
  const res = await chamar({ message: "oi", tone: null, context: null, sobra: 1 });
  assertEquals(res.status, 200);
  assertEquals((await res.json()).tone, "profissional");
});

// 5. Corpo que nao e objeto.
Deno.test("whatsapp-rewrite: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON: antes virava 500 no catch generico.
Deno.test("whatsapp-rewrite: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("whatsapp-rewrite: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso(
    CENARIO,
    () => handler(new Request(URL_FN, { method: "POST", headers: { Authorization: "Bearer jwt-falso" } })),
  );
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
