// Contrato de corpo da edge generate-summary.
//
// `index.ts` so chama `serve(handler)`: o corpo foi para `handler.ts` nesta etapa
// (sem mudanca de logica), porque importar `index.ts` em teste subiria uma porta
// e o contrato de corpo ficava sem cobertura. Cobre o SCHEMA e o HANDLER. Nada
// toca banco nem rede: `comBackendFalso` troca o `fetch` global.
//
// Nao ha caso de "obrigatorio ausente": `GenerateSummaryBodySchema`
// (_shared/ai-body-schemas.ts:20-36) tem UM campo, `callInfo`, e ele e opcional —
// corpo `{}` e valido e a edge responde 200 com o resumo vazio (handler.ts, bloco
// de transcricao ausente). Inventar um 422 aqui cobraria regra que nao existe.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { GenerateSummaryBodySchema } from "../../_shared/ai-body-schemas.ts";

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
semear("DEEPSEEK_API_KEY", "ia-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/generate-summary";
const { handler } = await import("../handler.ts");

const VALIDO = {
  callInfo: {
    transcripts: [{ speaker: "agent", text: "Bom dia." }, { speaker: "customer", text: "Quero upgrade." }],
    callerName: "Ana",
    duration: 120,
  },
};

const IA_OK = {
  contem: "api.deepseek.com",
  status: 200,
  body: {
    choices: [{
      message: {
        content: JSON.stringify({
          summary: "Cliente pediu upgrade.",
          mainTopics: ["upgrade"],
          overallSentiment: "positive",
          customerSatisfaction: 9,
          agentPerformance: 8,
          nextSteps: ["Enviar proposta"],
        }),
      },
    }],
  },
};

/** Chamada autenticada; o rate limit de handler.ts vem liberado pela RPC falsa. */
function chamar(corpo?: unknown): Promise<Response> {
  const req = new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    ...(corpo === undefined ? {} : { body: typeof corpo === "string" ? corpo : JSON.stringify(corpo) }),
  });
  return comBackendFalso({ falhas: [IA_OK] }, () => handler(req) as Promise<Response>);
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
Deno.test("generate-summary: payload valido passa no schema", () => {
  const r = GenerateSummaryBodySchema.safeParse(VALIDO);
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.callInfo?.transcripts?.length, 2);
});

Deno.test("generate-summary (handler): payload valido responde 200 com o resumo da IA", async () => {
  const res = await chamar(VALIDO);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.summary, "Cliente pediu upgrade.");
  assertEquals(corpo.overallSentiment, "positive");
  assertEquals(corpo.customerSatisfaction, 9);
});

Deno.test("generate-summary (handler): corpo vazio e valido e responde 200 sem transcricao", async () => {
  const res = await chamar({});
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.summary, "Chamada sem transcrição disponível.");
});

// 2. Tipo incorreto.
Deno.test("generate-summary: callInfo de tipo errado devolve 422", async () => {
  for (const valor of ["texto", 42, true, ["a"]]) {
    const res = await chamar({ callInfo: valor });
    assertEquals(res.status, 422, `callInfo ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "callInfo");
  }
});

Deno.test("generate-summary: transcripts de tipo errado devolve 422", async () => {
  const res = await chamar({ callInfo: { transcripts: "x" } });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "callInfo.transcripts");
});

Deno.test("generate-summary: item de transcripts invalido aponta indice e campo", async () => {
  const res = await chamar({
    callInfo: { transcripts: [{ speaker: "agent", text: "oi" }, { speaker: "customer", text: 5 }] },
  });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "callInfo.transcripts.1.text");
});

Deno.test("generate-summary: duration de tipo errado devolve 422", async () => {
  const res = await chamar({ callInfo: { duration: "120" } });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "callInfo.duration");
});

// 3. Valor vazio.
Deno.test("generate-summary: callerName vazio segue ACEITO (schema so limita o maximo)", async () => {
  // `callerName: z.string().max(200)` (ai-body-schemas.ts:32) nao tem minimo;
  // handler.ts troca o vazio por "Cliente" no prompt. Fixa o comportamento de hoje.
  assertEquals(GenerateSummaryBodySchema.safeParse({ callInfo: { callerName: "" } }).success, true);
  const res = await chamar({ ...VALIDO, callInfo: { ...VALIDO.callInfo, callerName: "" } });
  assertEquals(res.status, 200);
});

Deno.test("generate-summary: texto de transcricao vazio segue ACEITO", async () => {
  assertEquals(
    GenerateSummaryBodySchema.safeParse({ callInfo: { transcripts: [{ speaker: "agent", text: "" }] } }).success,
    true,
  );
});

// 4. Valores fora dos limites.
Deno.test("generate-summary: duration fora de 0..86400 devolve 422", async () => {
  for (const duration of [-1, 86_401]) {
    const res = await chamar({ callInfo: { duration } });
    assertEquals(res.status, 422, `duration ${duration} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "callInfo.duration");
  }
});

Deno.test("generate-summary: transcripts acima de 200 itens devolve 422", async () => {
  const muitos = Array.from({ length: 201 }, () => ({ speaker: "agent", text: "oi" }));
  const res = await chamar({ callInfo: { transcripts: muitos } });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "callInfo.transcripts");
});

Deno.test("generate-summary: speaker acima de 50 e text acima de 20000 devolvem 422", async () => {
  const casos: Array<[Record<string, unknown>, string]> = [
    [{ speaker: "x".repeat(51), text: "oi" }, "callInfo.transcripts.0.speaker"],
    [{ speaker: "agent", text: "x".repeat(20_001) }, "callInfo.transcripts.0.text"],
  ];
  for (const [item, campoEsperado] of casos) {
    const res = await chamar({ callInfo: { transcripts: [item] } });
    assertEquals(res.status, 422, `${campoEsperado} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, campoEsperado);
  }
});

Deno.test("generate-summary: callerName acima de 200 caracteres devolve 422", async () => {
  const res = await chamar({ callInfo: { callerName: "x".repeat(201) } });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "callInfo.callerName");
});

// 5. Corpo que nao e objeto.
Deno.test("generate-summary: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("generate-summary: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("generate-summary: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
