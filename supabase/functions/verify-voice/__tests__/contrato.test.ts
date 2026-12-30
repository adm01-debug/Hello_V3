// Contrato de corpo da edge verify-voice.
//
// A validacao de corpo acontece em `handler.ts:45` (`validateBody` com
// `VerifyVoiceBodySchema`; antes desta etapa a mesma linha era `index.ts:41`), e
// o 422 do formato unico ja sai de `_shared/validator.ts:88-119`. O que faltava
// era a matriz de casos — e ela cobre o HANDLER, nao so o schema: o schema
// sozinho deixaria passar a fiacao errada (validacao removida, ou 400 antigo
// mantido no lugar do 422).
//
// Fato medido (nao e o que a entrada da ALLOWLIST_TESTE sugere): todo campo do
// schema e `optional()` (`_shared/ai-body-schemas.ts:69-73`), entao `embedding`
// AUSENTE nao vira 422 — cai no guard proprio da edge (`handler.ts:49-56`), que
// responde `400 { code: "BAD_REQUEST", error: "Embedding inválido (8-1024 dims)" }`.
// A mesma coisa vale para lista vazia e para menos de 8 dimensoes.
//
// A edge checa auth e rate limit ANTES da validacao de corpo (`handler.ts:20-44`):
// por isso todo request leva `Authorization`, e o `check_rate_limit` do backend
// falso responde `{ allowed: true }` por padrao (backend-falso.ts:88) — a ordem
// das checagens da edge nao foi tocada.
//
// Nada toca banco nem rede: `comBackendFalso` troca o `fetch` global e o handler
// e funcao exportada de `handler.ts`.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso, type Cenario } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { ID_MAX, VerifyVoiceBodySchema } from "../../_shared/ai-body-schemas.ts";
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

const URL_FN = "https://test.invalid/functions/v1/verify-voice";

/** Vetor de `n` posicoes (o guard da edge exige 8..1024). */
function vetor(n: number): number[] {
  return Array.from({ length: n }, (_, i) => (i % 7) / 10 + 0.1);
}

const VALIDO = { embedding: vetor(16), label: "primary" };

// A voice print precisa existir, senao o caminho valido para no 404 de
// `handler.ts:63-67`.
const CENARIO: Cenario = {
  tabelas: {
    voice_prints: {
      body: { id: "vp-1", embedding: vetor(16), confidence_baseline: 0.85, sample_count: 3 },
    },
  },
  // E196: a verificacao so passa depois da checagem de dono/papel (RPC get_user_role).
  // O teste aqui e do contrato de corpo, entao o chamador tem papel de gestao
  // (o caso de papel tem arquivo proprio: papel.test.ts).
  rpc: { get_user_role: { body: "supervisor" } },
};

function post(corpo: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    body: typeof corpo === "string" ? corpo : JSON.stringify(corpo),
  });
}

function chamar(corpo: unknown): Promise<Response> {
  return comBackendFalso(CENARIO, () => handler(post(corpo)));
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
Deno.test("verify-voice: payload valido passa no schema", () => {
  const r = VerifyVoiceBodySchema.safeParse({ ...VALIDO, callSessionId: "sessao-1" });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.label, "primary");
});

Deno.test("verify-voice (handler): payload valido responde 200 com o veredito", async () => {
  const res = await chamar(VALIDO);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.enrolled, true);
  // Vetor identico ao da voice print: similaridade 1 e match acima do baseline.
  assertEquals(corpo.similarity, 1);
  assertEquals(corpo.match, true);
  assertEquals(corpo.risk, "low");
});

// 2. Campo "obrigatorio" ausente: schema aceita, guard da edge recusa com 400.
Deno.test("verify-voice: corpo vazio passa no schema e para no guard 400 da edge", async () => {
  assertEquals(VerifyVoiceBodySchema.safeParse({}).success, true);
  const res = await chamar({});
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, "BAD_REQUEST");
  assertEquals(corpo.error, "Embedding inválido (8-1024 dims)");
});

Deno.test("verify-voice: embedding vazio ou curto demais para no guard 400, nao em 422", async () => {
  for (const embedding of [[], vetor(7)]) {
    assertEquals(VerifyVoiceBodySchema.safeParse({ embedding }).success, true);
    const res = await chamar({ embedding });
    assertEquals(res.status, 400, `embedding de ${embedding.length} dims nao virou 400`);
    assertEquals((await res.json()).error, "Embedding inválido (8-1024 dims)");
  }
});

// 3. Tipo incorreto -> 422.
Deno.test("verify-voice: embedding que nao e lista devolve 422", async () => {
  for (const valor of ["abc", 42, true, { 0: 1 }]) {
    const res = await chamar({ embedding: valor });
    assertEquals(res.status, 422, `embedding ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "embedding");
  }
});

Deno.test("verify-voice: label e callSessionId de tipo errado viram 422 nos dois campos", async () => {
  const res = await chamar({ embedding: vetor(16), label: 42, callSessionId: ["s"] });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(
    corpo.fields.map((f: { field: string }) => f.field).sort(),
    ["callSessionId", "label"],
  );
});

// 4. Valor vazio nas strings: NAO e 422 (schema sem `min(1)`). O default 'primary'
// de `handler.ts:57` nao cobre o label vazio, porque `typeof "" === 'string'` e
// verdadeiro: a busca vai com label "", nenhuma voice print casa e a resposta e 404.
Deno.test("verify-voice: label vazio passa no schema e vira busca por label vazio (404)", async () => {
  assertEquals(VerifyVoiceBodySchema.safeParse({ embedding: vetor(16), label: "" }).success, true);
  const res = await comBackendFalso({
    tabelas: { voice_prints: { body: [] } },
    rpc: { get_user_role: { body: "supervisor" } },
  }, () =>
    handler(post({ embedding: vetor(16), label: "" })));
  assertEquals(res.status, 404);
  assertEquals((await res.json()).enrolled, false);
});

// 5. Valor acima do limite do schema -> 422.
Deno.test("verify-voice: embedding acima de 1024 posicoes devolve 422", async () => {
  const res = await chamar({ embedding: vetor(1025) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "embedding");
});

Deno.test("verify-voice: label acima de 50 caracteres devolve 422", async () => {
  const res = await chamar({ embedding: vetor(16), label: "a".repeat(51) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "label");
});

Deno.test("verify-voice: callSessionId acima de ID_MAX devolve 422", async () => {
  const res = await chamar({ ...VALIDO, callSessionId: "s".repeat(ID_MAX + 1) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "callSessionId");
});

// Fidelidade: chave extra e `label` ausente nunca foram erro (sem label o handler
// usa 'primary', handler.ts:57).
Deno.test("verify-voice: chave extra e label ausente seguem aceitos", async () => {
  const res = await chamar({ embedding: vetor(16), sobra: 1 });
  assertEquals(res.status, 200);
});

// 6. Corpo que nao e objeto.
Deno.test("verify-voice: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 7. Corpo que nem e JSON.
Deno.test("verify-voice: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("verify-voice: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso(
    CENARIO,
    () => handler(new Request(URL_FN, { method: "POST", headers: { Authorization: "Bearer token-de-teste" } })),
  );
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
