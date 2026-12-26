// Contrato de corpo da edge analyze-talk-ratio.
//
// Antes desta etapa a edge respondia `400 { code: "BAD_REQUEST", details }` com um
// formato so dela, e corpo que nem era JSON virava 500 (o `await req.json()` cru
// estourava no catch generico). Agora toda falha de validacao de corpo sai no
// formato unico (`422 VALIDATION_ERROR` / `400 INVALID_JSON`).
//
// Cobre o SCHEMA e o HANDLER: so o schema deixaria passar a fiacao errada
// (validacao removida do handler, ou 400 antigo mantido). Nada toca banco nem
// rede: `comBackendFalso` troca o `fetch` global e o handler vem do
// `Deno.serve` capturado.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { AnalyzeTalkRatioBodySchema } from "../schema.ts";

/** Isola o ambiente: o valor semeado volta ao original no unload. */
function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

// `requireUser` (_shared/auth.ts:34-38) devolve 500 sem estas duas, e nenhum 422
// seria exercitado.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/analyze-talk-ratio";
const SEGMENTOS = [
  { speaker: "a", start: 0, end: 10 },
  { speaker: "b", start: 10, end: 20 },
];
const VALIDO = { callSessionId: "sessao-1", segments: SEGMENTOS };

const handler = await capturarHandler(() => import("../index.ts"));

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

/** Roda o handler com Supabase falso (o `auth/v1/user` falso autentica). */
function chamar(corpo: unknown): Promise<Response> {
  return comBackendFalso({}, () => handler(post(corpo)) as Promise<Response>);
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
Deno.test("analyze-talk-ratio: payload valido passa no schema", () => {
  const r = AnalyzeTalkRatioBodySchema.safeParse({ ...VALIDO, totalDuration: 20 });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.segments.length, 2);
});

Deno.test("analyze-talk-ratio: totalDuration ausente ou null segue aceito", () => {
  // `optional()` legado (validate-schema.ts:44-49) tratava null como ausente.
  assertEquals(AnalyzeTalkRatioBodySchema.safeParse(VALIDO).success, true);
  assertEquals(AnalyzeTalkRatioBodySchema.safeParse({ ...VALIDO, totalDuration: null }).success, true);
});

Deno.test("analyze-talk-ratio: segments vazio e role extra seguem aceitos", () => {
  // O validador legado (index.ts:47-53, antes desta etapa) nao conferia `role` e
  // aceitava lista vazia; cobrar qualquer um dos dois recusaria payload de hoje.
  assertEquals(AnalyzeTalkRatioBodySchema.safeParse({ ...VALIDO, segments: [] }).success, true);
  assertEquals(
    AnalyzeTalkRatioBodySchema.safeParse({
      ...VALIDO,
      segments: [{ speaker: "a", start: 0, end: 1, role: "qualquer-coisa" }],
    }).success,
    true,
  );
});

Deno.test("analyze-talk-ratio: payload valido nao cai em 422 nem 400", async () => {
  const res = await chamar({ ...VALIDO, totalDuration: 20 });
  assert(res.status !== 422 && res.status !== 400, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.callSessionId, "sessao-1");
  assertEquals(corpo.totalDuration, 20);
});

// 2. Campo obrigatorio ausente.
Deno.test("analyze-talk-ratio: obrigatorios ausentes devolvem 422 apontando os campos", async () => {
  const res = await chamar({});
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(
    corpo.fields.map((f: { field: string }) => f.field).sort(),
    ["callSessionId", "segments"],
  );
});

// 3. Tipo incorreto.
Deno.test("analyze-talk-ratio: segments de tipo errado devolve 422", async () => {
  for (const valor of ["lista", 42, { 0: SEGMENTOS[0] }]) {
    const res = await chamar({ ...VALIDO, segments: valor });
    assertEquals(res.status, 422, `segments ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "segments");
  }
});

Deno.test("analyze-talk-ratio: segmento invalido aponta o indice e o campo", async () => {
  const res = await chamar({
    ...VALIDO,
    segments: [{ speaker: "a", start: 0, end: 1 }, { speaker: "b", start: "2", end: 3 }],
  });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "segments.1.start");
});

Deno.test("analyze-talk-ratio: segmento sem speaker devolve 422", async () => {
  const res = await chamar({ ...VALIDO, segments: [{ start: 0, end: 1 }] });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "segments.0.speaker");
});

Deno.test("analyze-talk-ratio: totalDuration de tipo errado devolve 422", async () => {
  for (const valor of ["20", true, []]) {
    const res = await chamar({ ...VALIDO, totalDuration: valor });
    assertEquals(res.status, 422, `totalDuration ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "totalDuration");
  }
});

// 4. Valor vazio e fora do limite.
Deno.test("analyze-talk-ratio: callSessionId vazio devolve 422", async () => {
  const res = await chamar({ ...VALIDO, callSessionId: "" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "callSessionId");
});

Deno.test("analyze-talk-ratio: totalDuration negativo devolve 422", async () => {
  const res = await chamar({ ...VALIDO, totalDuration: -1 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "totalDuration");
});

Deno.test("analyze-talk-ratio: segments acima de 5000 itens devolve 422", async () => {
  const muitos = Array.from({ length: 5001 }, (_, i) => ({ speaker: "a", start: i, end: i + 1 }));
  const res = await chamar({ ...VALIDO, segments: muitos });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "segments");
});

// 5. Corpo que nao e objeto.
Deno.test("analyze-talk-ratio: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("analyze-talk-ratio: corpo nao-JSON devolve 400 INVALID_JSON, nao 500", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("analyze-talk-ratio: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso({}, () =>
    handler(new Request(URL_FN, {
      method: "POST",
      headers: { "Authorization": "Bearer token-de-teste" },
    })) as Promise<Response>);
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
