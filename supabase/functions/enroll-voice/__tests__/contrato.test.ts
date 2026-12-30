// Contrato de corpo da edge enroll-voice.
//
// Antes desta etapa a edge respondia `400 { code: "BAD_REQUEST", error: "Dados
// inválidos" | "Embedding inválido (8-1024 dims)" }` (formato so dela) e corpo que
// nem era JSON virava 500 no catch generico. Agora toda falha de validacao de corpo
// sai no formato unico de `_shared/contract.ts` (422 VALIDATION_ERROR / 400
// INVALID_JSON). Cobre o schema E o handler; nada aqui toca banco nem rede
// (Supabase falso via comBackendFalso; o handler e funcao exportada de handler.ts).

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso, type Cenario } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { DIM_MAX, DIM_MIN, EnrollVoiceBodySchema } from "../schema.ts";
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
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/enroll-voice";

/** Vetor valido do tamanho pedido (so precisa ter 8..1024 posicoes). */
function vetor(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i / 100);
}

// A gravacao devolve a linha criada: `insert(...).select().single()` precisa de um
// objeto, nao de lista vazia.
const CENARIO: Cenario = {
  insercoes: { voice_prints: { id: "vp-1", label: "primary" } },
  // E196: o cadastro so passa depois da checagem de dono/papel (RPC get_user_role).
  // O payload usa `user_id`, entao o chamador e o proprio dono; "supervisor" garante
  // que o resto dos casos (inclusive o `user_id` de outro usuario) tambem alcance
  // o schema — o teste aqui e do contrato de corpo, nao do papel (ver papel.test.ts).
  rpc: { get_user_role: { body: "supervisor" } },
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

// 1. Payload valido: uma amostra e varias amostras (o chamador do repo manda
// varias — `src/hooks/useVoiceBiometrics.ts:63`).
Deno.test("enroll-voice: payload valido passa no schema nas duas formas", () => {
  assertEquals(EnrollVoiceBodySchema.safeParse({ embedding: vetor(DIM_MIN) }).success, true);
  assertEquals(
    EnrollVoiceBodySchema.safeParse({
      label: "primary",
      embedding: [vetor(16), vetor(16)],
      summary: { mean_pitch: 120 },
    }).success,
    true,
  );
});

Deno.test("enroll-voice: payload valido nao cai em 422", async () => {
  const res = await chamar({ label: "primary", embedding: [vetor(16), vetor(16)], summary: { energy: 1 } });
  assert(res.status !== 422, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  assertEquals((await res.json()).success, true);
});

Deno.test("enroll-voice: uma amostra simples tambem passa no handler", async () => {
  const res = await chamar({ embedding: vetor(DIM_MIN) });
  assertEquals(res.status, 200);
});

// 2. Campo obrigatorio ausente: `embedding` e o unico obrigatorio de fato.
Deno.test("enroll-voice: embedding ausente devolve 422 apontando embedding", async () => {
  const res = await chamar({ label: "primary" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["embedding"]);
});

// 3. Tipo incorreto.
Deno.test("enroll-voice: embedding que nao e lista devolve 422", async () => {
  for (const valor of ["abc", 42, true, { 0: 1 }]) {
    const res = await chamar({ embedding: valor });
    assertEquals(res.status, 422, `${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "embedding");
  }
});

Deno.test("enroll-voice: label numero devolve 422", async () => {
  const res = await chamar({ label: 42, embedding: vetor(16) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "label");
});

// 4. Valor vazio e fora dos limites de dimensao.
Deno.test("enroll-voice: embedding vazio devolve 422", async () => {
  for (const valor of [[], [[]], [vetor(16), []]]) {
    const res = await chamar({ embedding: valor });
    assertEquals(res.status, 422, `${JSON.stringify(valor).slice(0, 40)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "embedding");
  }
});

Deno.test("enroll-voice: dimensao fora de 8..1024 devolve 422", async () => {
  for (const valor of [vetor(DIM_MIN - 1), vetor(DIM_MAX + 1), [vetor(16), vetor(DIM_MAX + 1)]]) {
    const res = await chamar({ embedding: valor });
    assertEquals(res.status, 422, "dimensao fora do limite nao virou 422");
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "embedding");
  }
});

Deno.test("enroll-voice: label acima de 64 caracteres devolve 422", async () => {
  const res = await chamar({ label: "a".repeat(65), embedding: vetor(16) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "label");
});

// Fidelidade ao que a edge ja aceitava: `label` ausente/nulo vira 'primary',
// `summary` que nao e objeto vira null (nunca foi erro) e chave extra e ignorada.
Deno.test("enroll-voice: label nulo, summary nao-objeto e chave extra seguem aceitos", async () => {
  const res = await chamar({ label: null, embedding: vetor(16), summary: "nao sou objeto", sobra: 1 });
  assertEquals(res.status, 200);
});

// 5. Corpo que nao e objeto.
Deno.test("enroll-voice: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON: antes virava 500 no catch generico.
Deno.test("enroll-voice: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("enroll-voice: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso(
    CENARIO,
    () => handler(new Request(URL_FN, { method: "POST", headers: { Authorization: "Bearer jwt-falso" } })),
  );
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
