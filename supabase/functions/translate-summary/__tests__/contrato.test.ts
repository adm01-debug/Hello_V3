// Contrato de corpo da edge translate-summary.
//
// A validacao de corpo acontece em `index.ts:31` (`validateBody` com
// `TranslateSummaryBodySchema`), e o 422 do formato unico ja sai de
// `_shared/validator.ts:88-119`. O que faltava era a matriz de casos — e ela
// precisa cobrir o HANDLER, nao so o schema: o schema sozinho deixaria passar
// a fiacao errada (validacao removida, ou 400 antigo mantido no lugar do 422).
//
// Fato medido (nao e o que a entrada da ALLOWLIST_TESTE sugere): todos os campos
// do schema sao `optional()` (`_shared/ai-body-schemas.ts:51-54`), entao campo
// obrigatorio AUSENTE nao vira 422 — cai no guard proprio da edge em
// `index.ts:34-36`, que responde `400 { code: "BAD_REQUEST" }`. Os testes abaixo
// asseveram o comportamento real, nao o desejado.
//
// Nada toca banco nem rede: `comBackendFalso` troca o `fetch` global e o handler
// vem do `Deno.serve` capturado.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso, type Cenario } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { ID_MAX, TranslateSummaryBodySchema } from "../../_shared/ai-body-schemas.ts";

/** Isola o ambiente: o valor semeado volta ao original no unload. */
function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

// Sem estas duas o `createClient` de `index.ts:21-25` estoura antes de qualquer
// validacao de corpo, e nenhum 422 seria exercitado.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/translate-summary";
const VALIDO = { callSessionId: "sessao-1", targetLang: "en" };

// Resumo ja traduzido para `en`: o caminho de sucesso para no cache
// (`index.ts:50-55`) e nao chama o modelo.
const CENARIO: Cenario = {
  tabelas: {
    call_summaries: {
      body: {
        id: "sum-1",
        summary: "resumo",
        translated_summary: { en: { summary: "summary" } },
      },
    },
  },
};

const handler = await capturarHandler(() => import("../index.ts"));

function post(corpo: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    body: typeof corpo === "string" ? corpo : JSON.stringify(corpo),
  });
}

/** Roda o handler com Supabase falso (o `auth/v1/user` falso autentica). */
function chamar(corpo: unknown): Promise<Response> {
  return comBackendFalso(CENARIO, () => handler(post(corpo)) as Promise<Response>);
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
Deno.test("translate-summary: payload valido passa no schema", () => {
  const r = TranslateSummaryBodySchema.safeParse(VALIDO);
  assertEquals(r.success, true);
  if (r.success) {
    assertEquals(r.data.callSessionId, "sessao-1");
    assertEquals(r.data.targetLang, "en");
  }
});

Deno.test("translate-summary (handler): payload valido responde 200 com a traducao em cache", async () => {
  const res = await chamar(VALIDO);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.cached, true);
  assertEquals(corpo.translation.summary, "summary");
});

// 2. Campo "obrigatorio" ausente: o schema aceita (tudo e optional), e quem
// recusa e o guard da propria edge (index.ts:34-36) — 400 BAD_REQUEST, nao 422.
Deno.test("translate-summary: corpo vazio passa no schema e para no guard 400 da edge", async () => {
  assertEquals(TranslateSummaryBodySchema.safeParse({}).success, true);
  const res = await chamar({});
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, "BAD_REQUEST");
  assertEquals(corpo.error, "callSessionId e targetLang obrigatórios");
});

Deno.test("translate-summary: so targetLang tambem para no guard 400 da edge", async () => {
  const res = await chamar({ targetLang: "en" });
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, "BAD_REQUEST");
});

// 3. Tipo incorreto -> 422 no formato unico.
Deno.test("translate-summary: callSessionId de tipo errado devolve 422", async () => {
  for (const valor of [42, true, [], { id: 1 }]) {
    const res = await chamar({ ...VALIDO, callSessionId: valor });
    assertEquals(res.status, 422, `callSessionId ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "callSessionId");
  }
});

Deno.test("translate-summary: targetLang de tipo errado devolve 422", async () => {
  for (const valor of [42, true, ["en"]]) {
    const res = await chamar({ ...VALIDO, targetLang: valor });
    assertEquals(res.status, 422, `targetLang ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "targetLang");
  }
});

Deno.test("translate-summary: os dois campos errados viram 422 apontando os dois", async () => {
  const res = await chamar({ callSessionId: 1, targetLang: 2 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(
    corpo.fields.map((f: { field: string }) => f.field).sort(),
    ["callSessionId", "targetLang"],
  );
});

// 4. Valor vazio: aqui NAO e 422 — o schema nao tem `min(1)`, entao "" e "   "
// passam e caem no guard da edge. "" cai no 400 de obrigatorio (falsy) e "   "
// no 400 de idioma nao suportado (index.ts:37-39).
Deno.test("translate-summary: string vazia passa no schema e para em 400, nao em 422", async () => {
  assertEquals(TranslateSummaryBodySchema.safeParse({ callSessionId: "", targetLang: "" }).success, true);
  for (const vazio of ["", "   "]) {
    const res = await chamar({ ...VALIDO, callSessionId: vazio === "" ? "" : VALIDO.callSessionId, targetLang: vazio });
    assertEquals(res.status, 400, `vazio ${JSON.stringify(vazio)} nao virou 400`);
    assertEquals((await res.json()).code, "BAD_REQUEST");
  }
});

// 5. Valor acima do limite do schema -> 422.
Deno.test("translate-summary: callSessionId acima de ID_MAX devolve 422", async () => {
  const res = await chamar({ ...VALIDO, callSessionId: "s".repeat(ID_MAX + 1) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "callSessionId");
});

Deno.test("translate-summary: targetLang acima de 10 caracteres devolve 422", async () => {
  const res = await chamar({ ...VALIDO, targetLang: "portugues-brasileiro" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "targetLang");
});

// Fidelidade: chave extra nunca foi erro — recusar agora quebraria chamador que
// hoje funciona.
Deno.test("translate-summary: chave extra segue aceita (schema nao-estrito)", async () => {
  const res = await chamar({ ...VALIDO, sobra: 1 });
  assertEquals(res.status, 200);
});

// 6. Corpo que nao e objeto.
Deno.test("translate-summary: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 7. Corpo que nem e JSON.
Deno.test("translate-summary: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("translate-summary: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso(CENARIO, () =>
    handler(new Request(URL_FN, {
      method: "POST",
      headers: { Authorization: "Bearer token-de-teste" },
    })) as Promise<Response>);
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
