// Contrato de corpo da edge voice-command.
//
// A validacao de corpo acontece em `index.ts:40` (`validateBody` com
// `VoiceCommandBodySchema`), e o 422 do formato unico ja sai de
// `_shared/validator.ts:88-119`. O que faltava era a matriz de casos — e ela
// cobre o HANDLER, nao so o schema: o schema sozinho deixaria passar a fiacao
// errada (validacao removida, ou 400 antigo mantido no lugar do 422).
//
// Fato medido (nao e o que a entrada da ALLOWLIST_TESTE sugere): o unico campo
// do schema, `audio`, e `optional()` (`_shared/ai-body-schemas.ts:65-67`), entao
// `audio` AUSENTE nao vira 422 — cai no guard proprio da edge (`index.ts:43-48`),
// que responde `400 { code: "BAD_REQUEST", error: "Audio data required" }`.
//
// Nada toca banco nem rede: `comBackendFalso` troca o `fetch` global e o handler
// vem do `Deno.serve` capturado.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { VOICE_COMMAND_TEXT_MAX, VoiceCommandBodySchema } from "../../_shared/ai-body-schemas.ts";

function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

// Os dois `createClient` de `index.ts:23-31` estouram sem estas chaves, antes de
// qualquer validacao; sem DEEPSEEK_API_KEY o caminho valido para no 500 de
// `index.ts:52-57`.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");
semear("DEEPSEEK_API_KEY", "chave-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/voice-command";
const VALIDO = { audio: "ligar para o joao" };

const handler = await capturarHandler(() => import("../index.ts"));

function post(corpo: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    body: typeof corpo === "string" ? corpo : JSON.stringify(corpo),
  });
}

function chamar(corpo: unknown): Promise<Response> {
  return comBackendFalso({}, () => handler(post(corpo)) as Promise<Response>);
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
Deno.test("voice-command: payload valido passa no schema", () => {
  const r = VoiceCommandBodySchema.safeParse(VALIDO);
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.audio, "ligar para o joao");
});

Deno.test("voice-command (handler): payload valido responde 200 com o comando interpretado", async () => {
  const res = await chamar(VALIDO);
  assertEquals(res.status, 200);
  // O corpo e o JSON extraido da resposta do modelo (index.ts:96-105); com o
  // gateway falso vem objeto vazio, o que importa aqui e nao ser erro.
  assertEquals(typeof (await res.json()), "object");
});

// 2. Campo "obrigatorio" ausente: schema aceita, guard da edge recusa com 400.
Deno.test("voice-command: corpo vazio passa no schema e para no guard 400 da edge", async () => {
  assertEquals(VoiceCommandBodySchema.safeParse({}).success, true);
  const res = await chamar({});
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, "BAD_REQUEST");
  assertEquals(corpo.error, "Audio data required");
});

// 3. Tipo incorreto -> 422.
Deno.test("voice-command: audio de tipo errado devolve 422", async () => {
  for (const valor of [42, true, ["ola"], { a: 1 }]) {
    const res = await chamar({ audio: valor });
    assertEquals(res.status, 422, `audio ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "audio");
  }
});

// 4. Valor vazio: NAO e 422 (schema sem `min(1)`) — "" cai no guard 400 por ser
// falsy e "   " passa e segue para o modelo.
Deno.test("voice-command: audio vazio passa no schema e para em 400, nao em 422", async () => {
  assertEquals(VoiceCommandBodySchema.safeParse({ audio: "" }).success, true);
  const res = await chamar({ audio: "" });
  assertEquals(res.status, 400);
  assertEquals((await res.json()).error, "Audio data required");
});

Deno.test("voice-command: audio so com espacos segue aceito (nao e falsy)", async () => {
  const res = await chamar({ audio: "   " });
  assertEquals(res.status, 200);
});

// 5. Valor acima do limite do schema -> 422.
Deno.test("voice-command: audio acima de VOICE_COMMAND_TEXT_MAX devolve 422", async () => {
  const res = await chamar({ audio: "x".repeat(VOICE_COMMAND_TEXT_MAX + 1) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "audio");
});

Deno.test("voice-command: audio exatamente no teto segue aceito", async () => {
  const res = await chamar({ audio: "x".repeat(VOICE_COMMAND_TEXT_MAX) });
  assertEquals(res.status, 200);
});

// Fidelidade: chave extra nunca foi erro.
Deno.test("voice-command: chave extra segue aceita (schema nao-estrito)", async () => {
  const res = await chamar({ ...VALIDO, sobra: 1 });
  assertEquals(res.status, 200);
});

// 6. Corpo que nao e objeto.
Deno.test("voice-command: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 7. Corpo que nem e JSON.
Deno.test("voice-command: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("voice-command: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso({}, () =>
    handler(new Request(URL_FN, {
      method: "POST",
      headers: { Authorization: "Bearer token-de-teste" },
    })) as Promise<Response>);
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
