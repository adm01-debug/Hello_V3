// Contrato de corpo da edge check-calling-hours.
//
// A entrada da ALLOWLIST_TESTE dizia "CheckCallingHoursBodySchema (../_shared/numeric-body-schemas.ts)
// consumido por validateBody() em index.ts:34" — confere (index.ts:6 importa o schema,
// index.ts:34 chama validateBody), e o 422 do formato unico vem de
// `_shared/validator.ts:88-131`. Faltava a matriz de casos.
//
// Cuidado de contrato: `CheckCallingHoursBodySchema` (numeric-body-schemas.ts:43-45) tem UM
// campo, `region_code`, `.optional()` e sem `.min(1)`. Logo NAO existe "campo obrigatorio
// ausente" nem 422 para string vazia: corpo `{}` e `region_code: ""` passam o contrato e
// index.ts:37-39 cai no default "BR". Os testes cobram esse comportamento real.
//
// Nada toca banco nem rede: `comBackendFalso` troca o `fetch` global e o handler vem do
// `Deno.serve` capturado por `capture-handler.ts`.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { CheckCallingHoursBodySchema } from "../../_shared/numeric-body-schemas.ts";

/** Isola o ambiente: o valor semeado volta ao original no unload. */
function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

// Sem estas duas o `createClient` de index.ts:28 estoura antes de qualquer validacao.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/check-calling-hours";
const handler = await capturarHandler(() => import("../index.ts"));

/**
 * Chamada autenticada: index.ts:22-32 exige `Authorization` e um usuario de
 * `auth.getUser()` ANTES da validacao de corpo — o Supabase falso responde
 * `/auth/v1/user`, entao o teste chega no `validateBody`.
 */
function chamar(body?: unknown): Promise<Response> {
  const req = new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
  });
  return comBackendFalso(
    { rpc: { check_calling_hours: { body: { allowed: true, window: "08:00-20:00" } } } },
    () => handler(req) as Promise<Response>,
  );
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
Deno.test("check-calling-hours: payload valido passa no schema", () => {
  const r = CheckCallingHoursBodySchema.safeParse({ region_code: "BR" });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.region_code, "BR");
});

Deno.test("check-calling-hours (handler): payload valido responde 200 com a janela", async () => {
  const res = await chamar({ region_code: "US" });
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.region_code, "US");
  assertEquals(corpo.allowed, true);
  assertEquals(corpo.window, "08:00-20:00");
});

// 2. "Campo obrigatorio ausente" nao existe aqui: `region_code` e optional
//    (numeric-body-schemas.ts:44). Corpo vazio passa o contrato e vira o default BR.
Deno.test("check-calling-hours (handler): corpo vazio nao vira 422 — cai no default BR", async () => {
  const res = await chamar({});
  assertEquals(res.status, 200);
  assertEquals((await res.json()).region_code, "BR");
});

// 3. Tipo incorreto.
Deno.test("check-calling-hours (handler): region_code de tipo errado devolve 422", async () => {
  for (const valor of [55, true, [], { pais: "BR" }]) {
    const res = await chamar({ region_code: valor });
    assertEquals(res.status, 422, `region_code ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["region_code"]);
  }
});

// 4. Valor vazio: aceito pelo contrato. `""` cai no default (index.ts:37-39); `"   "`
//    e truthy, entao segue cru para a RPC — a edge NAO faz trim aqui (ao contrario de
//    check-dnc/index.ts:38). Registrado como esta, sem mudar a logica.
Deno.test("check-calling-hours (handler): region_code vazio vira BR; so-espaco segue cru", async () => {
  assertEquals(CheckCallingHoursBodySchema.safeParse({ region_code: "" }).success, true);
  const vazio = await chamar({ region_code: "" });
  assertEquals(vazio.status, 200);
  assertEquals((await vazio.json()).region_code, "BR");

  const espacos = await chamar({ region_code: "   " });
  assertEquals(espacos.status, 200);
  assertEquals((await espacos.json()).region_code, "   ");
});

// 5. Valor fora do limite (nao ha enum neste schema; ha o teto de 10 caracteres).
Deno.test("check-calling-hours (handler): region_code acima de 10 caracteres devolve 422", async () => {
  const res = await chamar({ region_code: "B".repeat(11) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "region_code");
});

Deno.test("check-calling-hours: exatamente 10 caracteres segue aceito", () => {
  assertEquals(CheckCallingHoursBodySchema.safeParse({ region_code: "B".repeat(10) }).success, true);
});

// 6. Corpo que nao e objeto.
Deno.test("check-calling-hours (handler): corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 7. Corpo que nem e JSON.
Deno.test("check-calling-hours (handler): corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("check-calling-hours (handler): corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
