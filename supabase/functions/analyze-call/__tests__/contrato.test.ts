// Contrato de corpo da edge analyze-call.
//
// `index.ts` so chama `serve(handler)`: o corpo foi para `handler.ts` nesta etapa
// (sem mudanca de logica), porque importar `index.ts` em teste subiria uma porta
// e o contrato de corpo ficava sem cobertura. Cobre o SCHEMA e o HANDLER: so o
// schema deixaria passar a fiacao errada (validacao removida do handler, ou
// formato de erro proprio). Nada toca banco nem rede: `comBackendFalso` troca o
// `fetch` global e o handler vem do export `handler` de `handler.ts:26`.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { AnalyzeCallSchema } from "../schema.ts";

/** Isola o ambiente: o valor semeado volta ao original no unload. */
function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

// Sem estas, o `createClient` de handler.ts:52 estoura antes de qualquer 422; a de
// servico e lida por `validateBody` ao auditar o 422 (validator.ts:64).
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");
// handler.ts:84 responde 503 sem esta chave, e nenhum payload valido chegaria a 200.
semear("DEEPSEEK_API_KEY", "ia-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/analyze-call";

const { handler } = await import("../handler.ts");

/** Resposta da IA no formato que handler.ts:130-135 espera. */
const IA_OK = {
  contem: "api.deepseek.com",
  status: 200,
  body: {
    choices: [{
      message: {
        content: JSON.stringify({
          summary: "Cliente pediu upgrade.",
          sentiment: "positive",
          sentimentScore: 80,
          keyTopics: ["upgrade"],
          actionItems: [],
          customerSatisfaction: 90,
          agentPerformance: { clarity: 1, empathy: 2, resolution: 3 },
        }),
      },
    }],
  },
};

/** Chamada autenticada (o usuario vem do `/auth/v1/user` falso) com o corpo pedido. */
function chamar(corpo?: unknown): Promise<Response> {
  const req = new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    ...(corpo === undefined ? {} : { body: typeof corpo === "string" ? corpo : JSON.stringify(corpo) }),
  });
  return comBackendFalso({ falhas: [IA_OK] }, () => handler(req) as Promise<Response>);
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
Deno.test("analyze-call: payload valido passa no schema", () => {
  const r = AnalyzeCallSchema.safeParse({
    transcript: "Cliente: quero upgrade.",
    callInfo: { contactName: "Ana", phone: "+5511", duration: "02:30", type: "inbound" },
  });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.transcript, "Cliente: quero upgrade.");
});

Deno.test("analyze-call: callInfo ausente segue aceito (optional)", () => {
  assertEquals(AnalyzeCallSchema.safeParse({ transcript: "oi" }).success, true);
});

Deno.test("analyze-call (handler): payload valido responde 200 com a analise", async () => {
  const res = await chamar({ transcript: "Cliente: quero upgrade.", callInfo: { contactName: "Ana" } });
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.sentiment, "positive");
  assertEquals(corpo.sentimentScore, 80);
  // `version` vem de handler.ts:32; sem path /v2 e v1.
  assertEquals(corpo.version, "v1");
});

// 2. Campo obrigatorio ausente.
Deno.test("analyze-call: transcript ausente devolve 422 apontando transcript", async () => {
  const res = await chamar({});
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["transcript"]);
});

// 3. Tipo incorreto.
Deno.test("analyze-call: transcript de tipo errado devolve 422", async () => {
  for (const valor of [123, true, ["oi"], { texto: "oi" }]) {
    const res = await chamar({ transcript: valor });
    assertEquals(res.status, 422, `transcript ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "transcript");
  }
});

Deno.test("analyze-call: callInfo de tipo errado devolve 422", async () => {
  const res = await chamar({ transcript: "oi", callInfo: "texto" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "callInfo");
});

Deno.test("analyze-call: campo interno de callInfo errado aponta o caminho completo", async () => {
  const res = await chamar({ transcript: "oi", callInfo: { phone: 5 } });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "callInfo.phone");
});

// 4. Valor vazio e fora do limite.
Deno.test("analyze-call: transcript vazio devolve 422 com a mensagem do schema", async () => {
  const res = await chamar({ transcript: "" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "transcript");
  // schema.ts:4 define esta mensagem; perde-la deixa a tela sem texto util.
  assertEquals(corpo.fields[0].message, "Transcrição é obrigatória");
});

Deno.test("analyze-call: transcript so com espacos segue ACEITO (schema sem trim)", async () => {
  // `z.string().min(1)` em schema.ts:4 nao apara espacos: "   " tem comprimento 3
  // e passa. O teste fixa o comportamento de hoje — nao e o desejado, e so
  // mudaria junto com o schema (hoje a IA recebe prompt vazio).
  assertEquals(AnalyzeCallSchema.safeParse({ transcript: "   " }).success, true);
  const res = await chamar({ transcript: "   " });
  assertEquals(res.status, 200);
});

Deno.test("analyze-call: transcript acima de 10000 caracteres devolve 422", async () => {
  const res = await chamar({ transcript: "x".repeat(10001) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "transcript");
});

// 5. Corpo que nao e objeto.
Deno.test("analyze-call: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("analyze-call: corpo nao-JSON devolve 400 INVALID_JSON, nao 500", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("analyze-call: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
