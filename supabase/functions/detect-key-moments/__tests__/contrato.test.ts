// Contrato de corpo da edge detect-key-moments.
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
import { DetectKeyMomentsBodySchema } from "../schema.ts";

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
// A edge le a chave no TOPO do modulo (index.ts:7) e responde 500 sem ela, antes
// de olhar o corpo: tem de estar no ambiente ANTES do import abaixo.
semear("DEEPSEEK_API_KEY", "chave-de-teste");

const URL_FN = "https://test.invalid/functions/v1/detect-key-moments";
const VALIDO = { callSessionId: "sessao-1", transcript: "cliente falou sobre preco e prazo" };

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
Deno.test("detect-key-moments: payload valido passa no schema", () => {
  const r = DetectKeyMomentsBodySchema.safeParse({ ...VALIDO, persist: "false" });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.persist, "false");
});

Deno.test("detect-key-moments: persist ausente ou null segue aceito", () => {
  // `optional()` legado (validate-schema.ts:44-49) tratava null como ausente, e
  // `null !== "false"` mantem o padrao de gravar.
  assertEquals(DetectKeyMomentsBodySchema.safeParse(VALIDO).success, true);
  assertEquals(DetectKeyMomentsBodySchema.safeParse({ ...VALIDO, persist: null }).success, true);
});

Deno.test("detect-key-moments: persist booleano continua recusado", () => {
  // Era `string()` no validador legado: aceitar booleano agora faria
  // `persist: false` (que hoje e recusado) passar a GRAVAR, porque o handler
  // compara com a string "false".
  assertEquals(DetectKeyMomentsBodySchema.safeParse({ ...VALIDO, persist: false }).success, false);
});

Deno.test("detect-key-moments: chave extra continua ignorada", () => {
  assertEquals(DetectKeyMomentsBodySchema.safeParse({ ...VALIDO, extra: 1 }).success, true);
});

Deno.test("detect-key-moments: payload valido nao cai em 422 nem 400", async () => {
  const res = await chamar(VALIDO);
  assert(res.status !== 422 && res.status !== 400, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.callSessionId, "sessao-1");
  assert(Array.isArray(corpo.moments), "resposta de sucesso precisa trazer moments");
});

// 2. Campo obrigatorio ausente.
Deno.test("detect-key-moments: obrigatorios ausentes devolvem 422 apontando os campos", async () => {
  const res = await chamar({});
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(
    corpo.fields.map((f: { field: string }) => f.field).sort(),
    ["callSessionId", "transcript"],
  );
});

Deno.test("detect-key-moments: transcript ausente devolve 422 so nele", async () => {
  const res = await chamar({ callSessionId: "sessao-1" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["transcript"]);
});

// 3. Tipo incorreto.
Deno.test("detect-key-moments: campos de tipo errado devolvem 422", async () => {
  for (const [campo, valor] of [["callSessionId", 42], ["transcript", ["texto"]], ["persist", 1]] as const) {
    const res = await chamar({ ...VALIDO, [campo]: valor });
    assertEquals(res.status, 422, `${campo} ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, campo);
  }
});

// 4. Valor vazio e fora do limite.
Deno.test("detect-key-moments: callSessionId vazio devolve 422", async () => {
  const res = await chamar({ ...VALIDO, callSessionId: "" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "callSessionId");
});

Deno.test("detect-key-moments: transcript vazio ou curto devolve 422", async () => {
  for (const valor of ["", "curta"]) {
    const res = await chamar({ ...VALIDO, transcript: valor });
    assertEquals(res.status, 422, `transcript ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "transcript");
  }
});

Deno.test("detect-key-moments: transcript acima de 50000 devolve 422", async () => {
  const res = await chamar({ ...VALIDO, transcript: "a".repeat(50001) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "transcript");
});

// 5. Corpo que nao e objeto.
Deno.test("detect-key-moments: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("detect-key-moments: corpo nao-JSON devolve 400 INVALID_JSON, nao 500", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("detect-key-moments: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso({}, () =>
    handler(new Request(URL_FN, {
      method: "POST",
      headers: { "Authorization": "Bearer token-de-teste" },
    })) as Promise<Response>);
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
