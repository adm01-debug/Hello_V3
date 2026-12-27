// Contrato de corpo da edge generate-meeting-summary.
//
// Cobre o SCHEMA e o HANDLER: so o schema deixaria passar a fiacao errada
// (validacao removida de index.ts:126, ou formato de erro proprio). Nada toca
// banco nem rede: `comBackendFalso` troca o `fetch` global e o handler vem do
// `Deno.serve` capturado (index.ts:79).
//
// Nao ha caso de "obrigatorio ausente" com 422: `callSessionId` e OPCIONAL no
// schema (_shared/ai-body-schemas.ts:46-49) e quem cobra a presenca e o proprio
// handler, DEPOIS da validacao — `index.ts:130-135` responde `400 { code:
// "BAD_REQUEST" }`. O teste abaixo fixa esse 400.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { type Cenario, comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { GenerateMeetingSummaryBodySchema } from "../../_shared/ai-body-schemas.ts";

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
// index.ts:96-101 responde 500 sem esta chave, ANTES da validacao de corpo.
semear("DEEPSEEK_API_KEY", "ia-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/generate-meeting-summary";
const handler = await capturarHandler(() => import("../index.ts"));

/** Banco falso com o minimo que index.ts:153-178 precisa para chegar ao 200. */
const CENARIO: Cenario = {
  // A edge so busca a ligacao quando o RPC `ligacao_ouvivel` devolve `true`
  // (`index.ts:135-142`, regra de acesso que a main trouxe em #946); o corpo padrao
  // do backend falso e um objeto, que cairia no 404 antes do contrato ser exercitado.
  rpc: { ligacao_ouvivel: { body: true } },
  tabelas: {
    call_sessions: { body: { id: "sessao-1", caller_name: "Ana", agent_name: "Bob", duration_seconds: 120 } },
    call_transcriptions: { body: [{ speaker: "agent", text: "Bom dia.", start_time: 0 }] },
  },
  insercoes: { meeting_summaries: { id: "resumo-1", status: "completed" } },
  falhas: [{
    contem: "api.deepseek.com",
    status: 200,
    body: {
      choices: [{
        message: {
          tool_calls: [{
            function: {
              name: "save_meeting_summary",
              arguments: JSON.stringify({
                summary: "Reuniao sobre upgrade.",
                key_points: ["upgrade"],
                action_items: [],
                decisions: [],
                next_steps: [],
                participants_sentiment: [],
                topics_discussed: ["upgrade"],
                follow_up_required: false,
                confidence: 0.9,
              }),
            },
          }],
        },
      }],
    },
  }],
};

function chamar(corpo?: unknown): Promise<Response> {
  const req = new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    ...(corpo === undefined ? {} : { body: typeof corpo === "string" ? corpo : JSON.stringify(corpo) }),
  });
  return comBackendFalso(CENARIO, () => handler(req) as Promise<Response>);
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
Deno.test("generate-meeting-summary: payload valido passa no schema", () => {
  const r = GenerateMeetingSummaryBodySchema.safeParse({ callSessionId: "sessao-1", force: true });
  assertEquals(r.success, true);
  if (r.success) {
    assertEquals(r.data.callSessionId, "sessao-1");
    assertEquals(r.data.force, true);
  }
});

Deno.test("generate-meeting-summary (handler): payload valido responde 200 com o resumo salvo", async () => {
  const res = await chamar({ callSessionId: "sessao-1" });
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.success, true);
  assertEquals(corpo.summary.id, "resumo-1");
});

// 2. Presenca cobrada FORA da validacao (documenta a lacuna, nao a aprova).
Deno.test("generate-meeting-summary: callSessionId ausente devolve 400 BAD_REQUEST, nao 422", async () => {
  assertEquals(GenerateMeetingSummaryBodySchema.safeParse({}).success, true);
  const res = await chamar({});
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, "BAD_REQUEST");
  assertEquals(corpo.error, "callSessionId obrigatório");
});

Deno.test("generate-meeting-summary: callSessionId vazio cai no mesmo 400 BAD_REQUEST", async () => {
  // `id` (ai-body-schemas.ts:11) e `z.string().max(100)`, SEM minimo: "" passa no
  // schema e so e barrado por index.ts:130.
  assertEquals(GenerateMeetingSummaryBodySchema.safeParse({ callSessionId: "" }).success, true);
  const res = await chamar({ callSessionId: "" });
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, "BAD_REQUEST");
});

Deno.test("generate-meeting-summary: callSessionId so com espacos segue ACEITO", async () => {
  // Sem minimo nem trim, "   " passa a validacao e vira filtro de busca.
  assertEquals(GenerateMeetingSummaryBodySchema.safeParse({ callSessionId: "   " }).success, true);
  const res = await chamar({ callSessionId: "   " });
  assertEquals(res.status, 200);
});

// 3. Tipo incorreto.
Deno.test("generate-meeting-summary: callSessionId de tipo errado devolve 422", async () => {
  for (const valor of [1, true, ["sessao-1"], { id: "sessao-1" }]) {
    const res = await chamar({ callSessionId: valor });
    assertEquals(res.status, 422, `callSessionId ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "callSessionId");
  }
});

Deno.test("generate-meeting-summary: force de tipo errado devolve 422", async () => {
  for (const valor of ["sim", 1, []]) {
    const res = await chamar({ callSessionId: "sessao-1", force: valor });
    assertEquals(res.status, 422, `force ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "force");
  }
});

Deno.test("generate-meeting-summary: dois campos errados aparecem os dois em fields", async () => {
  const res = await chamar({ callSessionId: 1, force: "sim" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field).sort(), ["callSessionId", "force"]);
});

// 4. Valor fora do limite.
Deno.test("generate-meeting-summary: callSessionId acima de 100 caracteres devolve 422", async () => {
  const res = await chamar({ callSessionId: "x".repeat(101) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "callSessionId");
});

// 5. Corpo que nao e objeto.
Deno.test("generate-meeting-summary: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("generate-meeting-summary: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("generate-meeting-summary: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
