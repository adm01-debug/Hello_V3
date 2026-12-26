// Contrato de corpo da edge score-call-attempt.
//
// Antes desta etapa a edge recusava corpo errado com
// `400 { error: "Validation failed", details: {...} }` — sem `code` nenhum, ou seja,
// o front nem conseguia distinguir validacao de outro 400 (`src/lib/edgeError.ts`
// le `code`). Agora vale o formato unico de `_shared/contract.ts`:
// 422 VALIDATION_ERROR / 400 INVALID_JSON.
//
// Cobre o SCHEMA e o HANDLER: so o schema nao prova o 422. Nada aqui toca banco
// nem rede — o Supabase e falso (comBackendFalso) e o handler e capturado do
// Deno.serve.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { ScoreCallAttemptBodySchema } from "../schema.ts";

/** Isola o ambiente: o valor semeado volta ao original no unload. */
function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/score-call-attempt";
const handler = await capturarHandler(() => import("../index.ts"));
const VALIDO = { phone: "11999998888" };

function post(body: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

/** Roda o handler com Supabase falso (check_dnc/check_calling_hours falsos). */
function chamar(body: unknown): Promise<Response> {
  return comBackendFalso(
    { rpc: { check_dnc: { body: false }, check_calling_hours: { body: { can_call: true, reason: "ok" } } } },
    () => handler(post(body)) as Promise<Response>,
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
Deno.test("score-call-attempt: payload valido passa no schema", () => {
  const r = ScoreCallAttemptBodySchema.safeParse({ ...VALIDO, contact_id: "ct-1", region_code: "BR" });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.region_code, "BR");
});

Deno.test("score-call-attempt: opcional ausente, null e chave extra seguem aceitos", () => {
  // `optional()` do validador legado aceitava null e convertia em undefined, e o
  // handler depende disso para o default `region_code = 'BR'`.
  for (const payload of [VALIDO, { ...VALIDO, contact_id: null, region_code: null }, { ...VALIDO, sobrando: true }]) {
    const r = ScoreCallAttemptBodySchema.safeParse(payload);
    assertEquals(r.success, true, `recusado: ${JSON.stringify(payload)}`);
    if (r.success) assertEquals(r.data.region_code, undefined);
  }
});

Deno.test("score-call-attempt: payload valido nao cai em 422", async () => {
  const res = await chamar(VALIDO);
  assert(res.status !== 422, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  assertEquals((await res.json()).dnc, false);
});

// 2. Campo obrigatorio ausente.
Deno.test("score-call-attempt: phone ausente devolve 422 apontando phone", async () => {
  const res = await chamar({ contact_id: "ct-1" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["phone"]);
});

// 3. Tipo incorreto.
Deno.test("score-call-attempt: tipo incorreto devolve 422", async () => {
  for (const payload of [{ phone: 11999998888 }, { phone: ["11999998888"] }, { ...VALIDO, region_code: 55 }]) {
    const res = await chamar(payload);
    assertEquals(res.status, 422, `aceitou ${JSON.stringify(payload)}`);
    assertFormatoUnico(await res.json());
  }
});

// 4. Valor vazio e fora dos limites.
Deno.test("score-call-attempt: phone vazio devolve 422", async () => {
  const res = await chamar({ phone: "" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "phone");
});

Deno.test("score-call-attempt: phone curto ou longo demais devolve 422", async () => {
  // Os limites 6..30 ja eram os do validador legado (index.ts:28).
  for (const phone of ["12345", "9".repeat(31)]) {
    const res = await chamar({ phone });
    assertEquals(res.status, 422, `phone ${phone.length} caracteres aceito`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "phone");
  }
});

Deno.test("score-call-attempt: region_code acima do teto devolve 422", async () => {
  const res = await chamar({ ...VALIDO, region_code: "BRASIL" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "region_code");
});

// 5. Corpo que nao e objeto.
Deno.test("score-call-attempt: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("score-call-attempt: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("score-call-attempt: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso(
    {},
    () =>
      handler(
        new Request(URL_FN, { method: "POST", headers: { Authorization: "Bearer token-de-teste" } }),
      ) as Promise<Response>,
  );
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
