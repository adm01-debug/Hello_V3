// Contrato de corpo da edge transcribe-recording.
//
// O 422 do formato unico ja vinha de `validateBody` (`_shared/validator.ts`), mas
// `recordingId` e `filePath` sao `.optional()` no schema compartilhado
// (`_shared/ai-body-schemas.ts:76-77`), entao a falta deles PASSAVA pelo validateBody
// e caia num `400 { code: "BAD_REQUEST", error: "Dados invalidos" }` sem `message` e
// sem `fields` — o front nao tinha campo para destacar (`src/lib/edgeError.ts:126`).
// Agora essa falta tambem e 422 no formato unico, apontando cada campo que falta.
// O schema compartilhado NAO foi apertado: `ai-body-schemas_test.ts:114` cobra que
// `{}` passe nele, e a regra de obrigatoriedade e desta edge, nao do schema.
//
// Nada aqui toca banco, storage nem rede: o `fetch` global e falso
// (comBackendFalso), o handler vem de `handler.ts` (o `index.ts` so chama `serve`) e
// o payload valido para no 503 de `ELEVENLABS_API_KEY` ausente, logo apos a validacao.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { TranscribeRecordingBodySchema } from "../../_shared/ai-body-schemas.ts";
import { handler } from "../handler.ts";

function semear(nome: string, valor: string | null) {
  const anterior = Deno.env.get(nome);
  if (valor === null) Deno.env.delete(nome);
  else Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");
// Sem a chave do ElevenLabs o caminho feliz para em 503 logo depois da validacao
// (handler.ts, `ELEVENLABS_API_KEY`), sem tocar storage nem terceiro.
semear("ELEVENLABS_API_KEY", null);

const URL_FN = "https://test.invalid/functions/v1/transcribe-recording";

function post(body: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      // A validacao so roda depois do getUser (handler.ts, `auth.getUser`).
      Authorization: "Bearer jwt-de-teste",
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const chamar = (body: unknown): Promise<Response> => comBackendFalso({}, () => handler(post(body)));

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

const CORPO_VALIDO = { recordingId: "rec-1", filePath: "gravacoes/rec-1.mp3" };

// 1. Payload valido.
Deno.test("transcribe-recording: payload valido nao cai em 422", async () => {
  const res = await chamar(CORPO_VALIDO);
  assert(res.status !== 422, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 503); // sem ELEVENLABS_API_KEY, ja depois da validacao
});

// 2. Campos obrigatorios na pratica, mas `.optional()` no schema compartilhado: a
// falta chega ao handler e vira 422 apontando cada um.
Deno.test("transcribe-recording: corpo vazio devolve 422 apontando os dois campos", async () => {
  // O schema compartilhado aceita `{}` — e por isso que o caso chega ao handler.
  assertEquals(TranscribeRecordingBodySchema.safeParse({}).success, true);

  const res = await chamar({});
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo).sort(), ["filePath", "recordingId"]);
});

Deno.test("transcribe-recording: so recordingId devolve 422 apontando filePath", async () => {
  const res = await chamar({ recordingId: "rec-1" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["filePath"]);
});

Deno.test("transcribe-recording: filePath vazio devolve 422 apontando filePath", async () => {
  const res = await chamar({ ...CORPO_VALIDO, filePath: "" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["filePath"]);
});

// 3. Falha do proprio schema: 422 que ja vinha de validateBody.
Deno.test("transcribe-recording: recordingId numero devolve 422 apontando recordingId", async () => {
  const res = await chamar({ ...CORPO_VALIDO, recordingId: 42 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["recordingId"]);
});

Deno.test("transcribe-recording: filePath acima do teto devolve 422 apontando filePath", async () => {
  const res = await chamar({ ...CORPO_VALIDO, filePath: "a".repeat(513) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["filePath"]);
});

// 4. Corpo que nao e objeto.
Deno.test("transcribe-recording: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 5. Corpo que nem e JSON.
Deno.test("transcribe-recording: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});
