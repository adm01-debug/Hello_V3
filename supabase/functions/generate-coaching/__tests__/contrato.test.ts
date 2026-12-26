// Contrato de corpo da edge generate-coaching.
//
// `index.ts` so chama `serve(handler)`: o corpo foi para `handler.ts` nesta etapa
// (sem mudanca de logica), porque importar `index.ts` em teste subiria uma porta
// e o contrato de corpo ficava sem cobertura. Cobre o SCHEMA e o HANDLER. Nada
// toca banco nem rede: `comBackendFalso` troca o `fetch` global.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { type Cenario, comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { GenerateCoachingBodySchema } from "../../_shared/ai-body-schemas.ts";

function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

// handler.ts le as tres; sem elas o `createClient` estoura antes de qualquer 422.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");
semear("DEEPSEEK_API_KEY", "ia-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/generate-coaching";
const { handler } = await import("../handler.ts");

/**
 * Banco falso com o minimo para passar das checagens que vem ANTES da validacao:
 * `is_admin_user` precisa ser verdadeiro (handler.ts, bloco do 403) e `agents`
 * precisa devolver o agente (bloco do 404).
 */
const CENARIO: Cenario = {
  rpc: { is_admin_user: { body: true } },
  tabelas: { agents: { body: { id: "agente-1", name: "Ana", department: "Vendas" } } },
  insercoes: { coaching_recommendations: { id: "rec-1", category: "skills" } },
  falhas: [{
    contem: "api.deepseek.com",
    status: 200,
    body: {
      choices: [{
        message: {
          content: JSON.stringify({
            recommendations: [{
              category: "skills",
              priority: "high",
              title: "Treinar fechamento",
              description: "Praticar fechamento consultivo.",
              action_items: ["Role-play semanal"],
            }],
            timestamped_feedback: [],
          }),
        },
      }],
    },
  }],
};

/** Chamada de admin autenticado (usuario e `is_admin_user` vem do backend falso). */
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
Deno.test("generate-coaching: payload valido passa no schema", () => {
  const r = GenerateCoachingBodySchema.safeParse({ agentId: "agente-1" });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.agentId, "agente-1");
});

Deno.test("generate-coaching (handler): payload valido responde 200 com as recomendacoes", async () => {
  const res = await chamar({ agentId: "agente-1" });
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.success, true);
  assertEquals(corpo.recommendations.length, 1);
  assertEquals(corpo.recommendations[0].id, "rec-1");
});

// 2. Campo obrigatorio ausente.
Deno.test("generate-coaching: agentId ausente devolve 422 apontando agentId", async () => {
  const res = await chamar({});
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["agentId"]);
});

// 3. Tipo incorreto.
Deno.test("generate-coaching: agentId de tipo errado devolve 422", async () => {
  for (const valor of [5, true, ["agente-1"], { id: "agente-1" }]) {
    const res = await chamar({ agentId: valor });
    assertEquals(res.status, 422, `agentId ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "agentId");
  }
});

// 4. Valor vazio e fora do limite.
Deno.test("generate-coaching: agentId vazio devolve 422", async () => {
  const res = await chamar({ agentId: "" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "agentId");
});

Deno.test("generate-coaching: agentId so com espacos segue ACEITO (requiredId sem trim)", async () => {
  // `requiredId` (ai-body-schemas.ts:12) nao apara espacos; fixa o comportamento
  // de hoje, que so muda junto com o schema compartilhado.
  assertEquals(GenerateCoachingBodySchema.safeParse({ agentId: "   " }).success, true);
  const res = await chamar({ agentId: "   " });
  assertEquals(res.status, 200);
});

Deno.test("generate-coaching: agentId acima de 100 caracteres devolve 422", async () => {
  const res = await chamar({ agentId: "x".repeat(101) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "agentId");
});

// 5. Corpo que nao e objeto.
Deno.test("generate-coaching: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("generate-coaching: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("generate-coaching: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
