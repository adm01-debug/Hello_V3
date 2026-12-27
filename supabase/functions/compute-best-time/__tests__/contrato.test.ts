// Contrato de corpo da edge compute-best-time.
//
// Antes desta etapa a edge respondia `400 { error: "Validation failed", details }`
// — sem `code`, o que `src/lib/edgeError.ts` nao sabe ler; agora a falha de
// validacao sai no formato unico de `_shared/contract.ts` (422 VALIDATION_ERROR)
// e corpo que nem e JSON no 400 INVALID_JSON. Cobre o schema E o handler.
// Nada aqui toca banco nem rede (Supabase falso + handler capturado do Deno.serve).
//
// ATENCAO ao caso "corpo vazio": esta edge NAO tem campo obrigatorio e corpo
// ausente e chamada valida (recalcula todos os contatos). Por isso o 400
// INVALID_JSON vale so para corpo que CHEGA e nao e JSON — virar 400 tambem no
// corpo vazio quebraria chamador que hoje recebe 200.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { ComputeBestTimeBodySchema } from "../schema.ts";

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

const URL_FN = "https://test.invalid/functions/v1/compute-best-time";
const handler = await capturarHandler(() => import("../index.ts"));

function post(body: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer jwt-falso" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function chamar(body: unknown): Promise<Response> {
  return comBackendFalso({}, () => handler(post(body)) as Promise<Response>);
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
Deno.test("compute-best-time: payload valido passa no schema", () => {
  const r = ComputeBestTimeBodySchema.safeParse({ contact_id: "3f9d2b70-2f47-4f0a-9a5e-0f0f0f0f0f0f" });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.contact_id, "3f9d2b70-2f47-4f0a-9a5e-0f0f0f0f0f0f");
});

Deno.test("compute-best-time: payload valido nao cai em 422", async () => {
  const res = await chamar({ contact_id: "3f9d2b70-2f47-4f0a-9a5e-0f0f0f0f0f0f" });
  assert(res.status !== 422, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
});

// 2. "Campo obrigatorio ausente": esta edge nao tem nenhum. `{}` e o que o
// chamador do repo manda quando recalcula tudo (useBestTimeToContact.ts:60) e
// precisa seguir valendo — torna-lo obrigatorio quebraria esse botao.
Deno.test("compute-best-time: corpo {} segue valido (nenhum campo e obrigatorio)", async () => {
  assertEquals(ComputeBestTimeBodySchema.safeParse({}).success, true);
  const res = await chamar({});
  assertEquals(res.status, 200);
});

// 3. Tipo incorreto.
Deno.test("compute-best-time: contact_id numero devolve 422", async () => {
  const res = await chamar({ contact_id: 42 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["contact_id"]);
});

Deno.test("compute-best-time: contact_id objeto devolve 422", async () => {
  const res = await chamar({ contact_id: { id: "x" } });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "contact_id");
});

Deno.test("compute-best-time: contact_id acima do teto devolve 422", async () => {
  const res = await chamar({ contact_id: "a".repeat(101) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "contact_id");
});

// 4. Valor vazio: o validador legado nao tinha piso (`optional(string())`), e o
// handler trata string vazia como ausente (`if (targetContactId)`), entao `''`
// segue ACEITO. Exigir `min(1)` aqui recusaria 200 que hoje funciona.
Deno.test("compute-best-time: contact_id vazio segue aceito e recalcula tudo", async () => {
  assertEquals(ComputeBestTimeBodySchema.safeParse({ contact_id: "" }).success, true);
  const res = await chamar({ contact_id: "" });
  assertEquals(res.status, 200);
});

Deno.test("compute-best-time: contact_id nulo segue aceito", async () => {
  assertEquals(ComputeBestTimeBodySchema.safeParse({ contact_id: null }).success, true);
  const res = await chamar({ contact_id: null });
  assertEquals(res.status, 200);
});

// Chave extra segue ignorada (schema nao-estrito, como o validador legado).
Deno.test("compute-best-time: chave extra no corpo continua aceita", async () => {
  const res = await chamar({ contact_id: null, forcar: true });
  assertEquals(res.status, 200);
});

// 5. Corpo que nao e objeto.
Deno.test("compute-best-time: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("compute-best-time: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

// Corpo AUSENTE continua 200 de proposito (ver cabecalho).
Deno.test("compute-best-time: corpo ausente segue valido, nao vira 400", async () => {
  const res = await comBackendFalso(
    {},
    () =>
      handler(
        new Request(URL_FN, { method: "POST", headers: { Authorization: "Bearer jwt-falso" } }),
      ) as Promise<Response>,
  );
  assertEquals(res.status, 200);
  assertEquals((await res.json()).success, true);
});
