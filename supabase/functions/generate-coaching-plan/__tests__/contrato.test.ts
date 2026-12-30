// Contrato de corpo da edge generate-coaching-plan.
//
// Cobre o SCHEMA e o HANDLER: so o schema deixaria passar a fiacao errada
// (validacao removida de index.ts:42, ou formato de erro proprio). Nada toca
// banco nem rede: `comBackendFalso` troca o `fetch` global e o handler vem do
// `Deno.serve` capturado (index.ts:16).
//
// Nao ha caso de "obrigatorio ausente" com 422: `agent_name` e OPCIONAL no
// schema (_shared/ai-body-schemas.ts:42-44) e quem cobra a presenca e o proprio
// handler, DEPOIS da validacao — `index.ts:45-47` responde `400 { error:
// "agent_name required" }`, num formato so dele. O teste abaixo fixa esse 400.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { GenerateCoachingPlanBodySchema } from "../../_shared/ai-body-schemas.ts";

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
// O teto de requisicoes (G140) le esta chave para falar com o banco; sem ela o
// rate limit cai fechado e todo caso valido viraria 429. O fetch e falso.
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");
semear("DEEPSEEK_API_KEY", "ia-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/generate-coaching-plan";
const handler = await capturarHandler(() => import("../index.ts"));

/** base64url sem padding, do jeito que o JWT usa. */
function b64url(valor: unknown): string {
  return btoa(JSON.stringify(valor)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * `index.ts:39` chama `supabase.auth.getClaims(token)` ANTES da validacao de
 * corpo. Com token opaco o supabase-js recusa sem nem sair da maquina e toda
 * chamada vira 401 — nenhum 422 seria exercitado. Com `alg: HS256` ele delega ao
 * `/auth/v1/user`, que o backend falso responde. A assinatura nao e conferida
 * aqui, e a ordem das checagens da edge fica intacta.
 */
const JWT_HS256 = [
  b64url({ alg: "HS256", typ: "JWT" }),
  b64url({ sub: "u-teste-1", role: "authenticated", exp: 4_102_444_800 }),
  "assinatura-nao-conferida-neste-teste",
].join(".");

function chamar(corpo?: unknown): Promise<Response> {
  const req = new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${JWT_HS256}` },
    ...(corpo === undefined ? {} : { body: typeof corpo === "string" ? corpo : JSON.stringify(corpo) }),
  });
  return comBackendFalso({}, () => handler(req) as Promise<Response>);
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
Deno.test("generate-coaching-plan: payload valido passa no schema", () => {
  const r = GenerateCoachingPlanBodySchema.safeParse({ agent_name: "Ana" });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.agent_name, "Ana");
});

Deno.test("generate-coaching-plan (handler): payload valido responde 200 com o plano", async () => {
  // Sem chamadas no banco falso, index.ts:63-69 devolve o plano padrao — e 200,
  // o que prova que o corpo passou pela validacao e chegou ao negocio.
  const res = await chamar({ agent_name: "Ana" });
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.agent_name, "Ana");
  assert(typeof corpo.plan === "string" && corpo.plan.length > 0, "plan vazio");
  assert(typeof corpo.generated_at === "string", "generated_at ausente");
});

// 2. Presenca cobrada FORA da validacao (documenta a lacuna, nao a aprova).
Deno.test("generate-coaching-plan: agent_name ausente devolve 400 proprio, nao 422", async () => {
  // `{}` e valido para o schema; quem recusa e index.ts:45-47, com formato proprio
  // (`{ error }`), fora do contrato unico. Fechar isso exige tornar o campo
  // obrigatorio no schema compartilhado — nao cabe neste teste.
  assertEquals(GenerateCoachingPlanBodySchema.safeParse({}).success, true);
  const res = await chamar({});
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.error, "agent_name required");
  assertEquals(corpo.code, undefined);
});

Deno.test("generate-coaching-plan: agent_name vazio cai no mesmo 400 proprio", async () => {
  // `id` (ai-body-schemas.ts:11) e `z.string().max(100)`, SEM minimo: "" passa no
  // schema e so e barrado por index.ts:45.
  assertEquals(GenerateCoachingPlanBodySchema.safeParse({ agent_name: "" }).success, true);
  const res = await chamar({ agent_name: "" });
  assertEquals(res.status, 400);
  assertEquals((await res.json()).error, "agent_name required");
});

Deno.test("generate-coaching-plan: agent_name so com espacos segue ACEITO", async () => {
  // Sem minimo nem trim, "   " e nome valido e vira prompt. Fixa o comportamento
  // de hoje, que so muda junto com o schema compartilhado.
  assertEquals(GenerateCoachingPlanBodySchema.safeParse({ agent_name: "   " }).success, true);
  const res = await chamar({ agent_name: "   " });
  assertEquals(res.status, 200);
});

// 3. Tipo incorreto.
Deno.test("generate-coaching-plan: agent_name de tipo errado devolve 422", async () => {
  for (const valor of [123, true, ["Ana"], { nome: "Ana" }]) {
    const res = await chamar({ agent_name: valor });
    assertEquals(res.status, 422, `agent_name ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "agent_name");
  }
});

// 4. Valor fora do limite.
Deno.test("generate-coaching-plan: agent_name acima de 100 caracteres devolve 422", async () => {
  const res = await chamar({ agent_name: "x".repeat(101) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "agent_name");
});

// 5. Corpo que nao e objeto.
Deno.test("generate-coaching-plan: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("generate-coaching-plan: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("generate-coaching-plan: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
