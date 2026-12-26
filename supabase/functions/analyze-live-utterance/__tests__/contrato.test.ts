// Contrato de corpo da edge analyze-live-utterance.
//
// Antes desta etapa a edge respondia `400 { code: "BAD_REQUEST", details }` com um
// formato so dela, e corpo que nem era JSON virava 500 (o `await req.json()` cru
// estourava no catch generico). Agora toda falha de validacao de corpo sai no
// formato unico (`422 VALIDATION_ERROR` / `400 INVALID_JSON`).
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
import { AnalyzeLiveUtteranceBodySchema } from "../schema.ts";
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
// A edge checa a chave ANTES de ler o corpo (handler.ts, bloco do DEEPSEEK_API_KEY):
// sem ela todo caso cairia em 503 e nenhum 422 seria exercitado.
semear("DEEPSEEK_API_KEY", "chave-de-teste");

const URL_FN = "https://test.invalid/functions/v1/analyze-live-utterance";
const VALIDO = { callSessionId: "sessao-1", latestUtterance: "quanto custa?" };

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
Deno.test("analyze-live-utterance: payload valido passa no schema", () => {
  const r = AnalyzeLiveUtteranceBodySchema.safeParse({
    ...VALIDO,
    recentContext: "oi",
    speaker: "customer",
    agentName: "Fulano",
    timestampSeconds: 12,
  });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.timestampSeconds, 12);
});

const SO_NULOS = { recentContext: null, speaker: null, agentName: null, timestampSeconds: null };

Deno.test("analyze-live-utterance: opcionais ausentes ou null seguem aceitos", () => {
  // `optional()` legado (validate-schema.ts:44-49) tratava null como ausente; por
  // isso os opcionais sao `.nullish()` e nao `.optional()`.
  assertEquals(AnalyzeLiveUtteranceBodySchema.safeParse(VALIDO).success, true);
  assertEquals(AnalyzeLiveUtteranceBodySchema.safeParse({ ...VALIDO, ...SO_NULOS }).success, true);
});

Deno.test("analyze-live-utterance: opcionais em null nao viram 422 no handler", async () => {
  const res = await chamar({ ...VALIDO, ...SO_NULOS });
  assert(res.status !== 422, `null em opcional recusado: ${res.status}`);
  assertEquals(res.status, 200);
});

Deno.test("analyze-live-utterance: timestampSeconds so aceita numero finito", () => {
  assertEquals(AnalyzeLiveUtteranceBodySchema.safeParse({ ...VALIDO, timestampSeconds: 0 }).success, true);
  // `''`, `true` e `[]` o `number()` legado (validate-schema.ts:22-36) ja recusava;
  // string numerica ele coagia, e nenhum chamador manda uma (useLiveAssist.ts:102
  // envia numero), entao aqui ela e recusada junto com o resto.
  for (const valor of ["", "abc", "12", true, [], {}]) {
    const r = AnalyzeLiveUtteranceBodySchema.safeParse({ ...VALIDO, timestampSeconds: valor });
    assertEquals(r.success, false, `timestampSeconds ${JSON.stringify(valor)} foi aceito`);
  }
});

Deno.test("analyze-live-utterance: chave extra continua ignorada", () => {
  assertEquals(AnalyzeLiveUtteranceBodySchema.safeParse({ ...VALIDO, extra: 1 }).success, true);
});

Deno.test("analyze-live-utterance: payload valido nao cai em 422 nem 400", async () => {
  const res = await chamar(VALIDO);
  assert(res.status !== 422 && res.status !== 400, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  assert(Array.isArray((await res.json()).signals), "resposta de sucesso precisa trazer signals");
});

// 2. Campo obrigatorio ausente.
Deno.test("analyze-live-utterance: obrigatorios ausentes devolvem 422 apontando os campos", async () => {
  const res = await chamar({});
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(
    corpo.fields.map((f: { field: string }) => f.field).sort(),
    ["callSessionId", "latestUtterance"],
  );
});

Deno.test("analyze-live-utterance: latestUtterance ausente devolve 422 so nele", async () => {
  const res = await chamar({ callSessionId: "sessao-1" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["latestUtterance"]);
});

// 3. Tipo incorreto.
Deno.test("analyze-live-utterance: callSessionId de tipo errado devolve 422", async () => {
  for (const valor of [42, true, ["s"], { s: 1 }]) {
    const res = await chamar({ ...VALIDO, callSessionId: valor });
    assertEquals(res.status, 422, `callSessionId ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "callSessionId");
  }
});

Deno.test("analyze-live-utterance: timestampSeconds de tipo errado devolve 422", async () => {
  const res = await chamar({ ...VALIDO, timestampSeconds: "12" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "timestampSeconds");
});

// 4. Valor vazio e acima do teto.
Deno.test("analyze-live-utterance: valores vazios devolvem 422", async () => {
  for (const campo of ["callSessionId", "latestUtterance"]) {
    const res = await chamar({ ...VALIDO, [campo]: "" });
    assertEquals(res.status, 422, `${campo} vazio nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, campo);
  }
});

Deno.test("analyze-live-utterance: valores acima do teto devolvem 422", async () => {
  const acima: Record<string, string> = {
    callSessionId: "s".repeat(65),
    latestUtterance: "a".repeat(3001),
    recentContext: "c".repeat(8001),
    speaker: "p".repeat(21),
    agentName: "n".repeat(121),
  };
  for (const [campo, valor] of Object.entries(acima)) {
    const res = await chamar({ ...VALIDO, [campo]: valor });
    assertEquals(res.status, 422, `${campo} acima do teto nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, campo);
  }
});

// 5. Corpo que nao e objeto.
Deno.test("analyze-live-utterance: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("analyze-live-utterance: corpo nao-JSON devolve 400 INVALID_JSON, nao 500", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("analyze-live-utterance: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso({}, () =>
    handler(new Request(URL_FN, {
      method: "POST",
      headers: { "Authorization": "Bearer token-de-teste" },
    })));
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
