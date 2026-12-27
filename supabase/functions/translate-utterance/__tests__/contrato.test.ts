// Contrato de corpo da edge translate-utterance.
//
// A validacao de corpo acontece em `index.ts:32` (`validateBody` com
// `TranslateUtteranceBodySchema`), e o 422 do formato unico ja sai de
// `_shared/validator.ts:88-119`. O que faltava era a matriz de casos — e ela
// cobre o HANDLER, nao so o schema: o schema sozinho deixaria passar a fiacao
// errada (validacao removida, ou 400 antigo mantido no lugar do 422).
//
// Fato medido (nao e o que a entrada da ALLOWLIST_TESTE sugere): todo campo do
// schema e `optional()` (`_shared/ai-body-schemas.ts:56-63`), entao campo
// obrigatorio AUSENTE nao vira 422 — cai no guard proprio da edge
// (`index.ts:35-37`), que responde `400 { code: "BAD_REQUEST" }`. Os testes
// asseveram o comportamento real.
//
// O arquivo vizinho `index.test.ts` nao exercita handler nenhum (so compara
// literais); este cobre o handler de verdade. Nada toca banco nem rede:
// `comBackendFalso` troca o `fetch` global e o handler vem do `Deno.serve`
// capturado.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { chamadasDe, comBackendFalso, type Registro } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import {
  ID_MAX,
  TranslateUtteranceBodySchema,
  UTTERANCE_TEXT_MAX,
} from "../../_shared/ai-body-schemas.ts";

function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

// Sem URL/ANON o `createClient` de `index.ts:22-26` estoura antes da validacao;
// sem chave de IA nenhuma o caminho valido para em 503.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");
semear("DEEPSEEK_API_KEY", "chave-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/translate-utterance";
const VALIDO = {
  callSessionId: "sessao-1",
  text: "bom dia",
  speaker: "agent",
  targetLang: "en",
};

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
Deno.test("translate-utterance: payload valido passa no schema", () => {
  const r = TranslateUtteranceBodySchema.safeParse({ ...VALIDO, sourceLang: "pt", segmentId: "seg-1" });
  assertEquals(r.success, true);
  if (r.success) {
    assertEquals(r.data.speaker, "agent");
    assertEquals(r.data.targetLang, "en");
  }
});

Deno.test("translate-utterance (handler): payload valido responde 200 com a traducao", async () => {
  const res = await chamar(VALIDO);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.target_lang, "en");
  assertEquals(typeof corpo.translated, "string");
  assertEquals(typeof corpo.latency_ms, "number");
});

// 2. Campo "obrigatorio" ausente: schema aceita, guard da edge recusa com 400.
Deno.test("translate-utterance: corpo vazio passa no schema e para no guard 400 da edge", async () => {
  assertEquals(TranslateUtteranceBodySchema.safeParse({}).success, true);
  const res = await chamar({});
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, "BAD_REQUEST");
  assertEquals(corpo.error, "callSessionId, text e targetLang obrigatórios");
});

Deno.test("translate-utterance: text ausente tambem para no guard 400 da edge", async () => {
  const res = await chamar({ callSessionId: "sessao-1", targetLang: "en" });
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, "BAD_REQUEST");
});

// 3. Tipo incorreto -> 422.
Deno.test("translate-utterance: text de tipo errado devolve 422", async () => {
  for (const valor of [42, true, ["ola"], { t: 1 }]) {
    const res = await chamar({ ...VALIDO, text: valor });
    assertEquals(res.status, 422, `text ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "text");
  }
});

Deno.test("translate-utterance: varios tipos errados apontam todos os campos", async () => {
  const res = await chamar({ callSessionId: 1, text: 2, targetLang: 3, segmentId: 4 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(
    corpo.fields.map((f: { field: string }) => f.field).sort(),
    ["callSessionId", "segmentId", "targetLang", "text"],
  );
});

// 4. Valor fora do enum: `speaker` e o unico enum do schema.
Deno.test("translate-utterance: speaker fora do enum devolve 422", async () => {
  for (const valor of ["supervisor", "AGENT", ""]) {
    const res = await chamar({ ...VALIDO, speaker: valor });
    assertEquals(res.status, 422, `speaker ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "speaker");
  }
});

// 5. Valor vazio nas strings livres: NAO e 422 (sem `min(1)` no schema) — "" cai
// no guard 400 de obrigatorio e "   " no 400 de idioma nao suportado
// (`index.ts:38-40`).
Deno.test("translate-utterance: string vazia passa no schema e para em 400, nao em 422", async () => {
  assertEquals(TranslateUtteranceBodySchema.safeParse({ callSessionId: "", text: "", targetLang: "" }).success, true);
  const resVazio = await chamar({ ...VALIDO, text: "" });
  assertEquals(resVazio.status, 400);
  assertEquals((await resVazio.json()).error, "callSessionId, text e targetLang obrigatórios");

  const resEspacos = await chamar({ ...VALIDO, targetLang: "   " });
  assertEquals(resEspacos.status, 400);
  assertEquals((await resEspacos.json()).error, "Idioma não suportado:    ");
});

// 6. Valor acima do limite do schema -> 422.
Deno.test("translate-utterance: text acima de UTTERANCE_TEXT_MAX devolve 422", async () => {
  const res = await chamar({ ...VALIDO, text: "x".repeat(UTTERANCE_TEXT_MAX + 1) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "text");
});

Deno.test("translate-utterance: callSessionId acima de ID_MAX devolve 422", async () => {
  const res = await chamar({ ...VALIDO, callSessionId: "s".repeat(ID_MAX + 1) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "callSessionId");
});

Deno.test("translate-utterance: targetLang acima de 10 caracteres devolve 422", async () => {
  const res = await chamar({ ...VALIDO, targetLang: "portugues-brasileiro" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "targetLang");
});

// Fidelidade: chave extra e opcionais ausentes nunca foram erro.
Deno.test("translate-utterance: chave extra e opcionais ausentes seguem aceitos", async () => {
  const res = await chamar({ ...VALIDO, sobra: 1 });
  assertEquals(res.status, 200);
});

// 7. Corpo que nao e objeto.
Deno.test("translate-utterance: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 8. Corpo que nem e JSON.
Deno.test("translate-utterance: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("translate-utterance: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso({}, () =>
    handler(new Request(URL_FN, {
      method: "POST",
      headers: { Authorization: "Bearer token-de-teste" },
    })) as Promise<Response>);
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});

for (const [caso, resposta, mensagem] of [
  ["teto do dia atingido", { body: { permitido: false, teto: 100 } }, "limite de uso"],
  ["contador fora do ar", { status: 500, body: { message: "fora" } }, "conferir o limite"],
] as const) {
  Deno.test(`translate-utterance: ${caso} responde 503 com a mensagem e nao chama a IA`, async () => {
    let registro: Registro[] = [];
    const res = await comBackendFalso({ rpc: { ia_reservar: resposta } }, (r) => {
      registro = r;
      return handler(post(VALIDO)) as Promise<Response>;
    });
    assertEquals(res.status, 503);
    const corpo = await res.json();
    assertEquals(corpo.code, "UPSTREAM_UNAVAILABLE");
    assert(corpo.error.includes(mensagem), corpo.error);
    assertEquals(chamadasDe(registro, "rpc/ia_reservar").map((r) => JSON.parse(r.corpo!)), [{ p_funcao: "translate-utterance" }]);
    assertEquals(chamadasDe(registro, "chat/completions").length, 0);
  });
}
