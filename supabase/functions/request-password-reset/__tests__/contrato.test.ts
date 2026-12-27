// Contrato de corpo da edge publica request-password-reset.
//
// Endpoint anonimo: quem erra o corpo precisa receber SEMPRE o mesmo formato
// (422 VALIDATION_ERROR / 400 INVALID_JSON de _shared/contract.ts), nunca o
// `{ code: "BAD_REQUEST" }` antigo so desta edge. Nada aqui toca banco nem rede:
// o Supabase e falso (comBackendFalso) e o handler e capturado do Deno.serve.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { RequestPasswordResetBodySchema } from "../schema.ts";
import { TAMANHO_MAXIMO_EMAIL } from "../email.ts";

// Isola o ambiente: outros arquivos de teste no mesmo processo olham SUPABASE_URL
// para decidir se rodam, entao o valor semeado volta ao original no unload.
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

const URL_FN = "https://test.invalid/functions/v1/request-password-reset";
const handler = await capturarHandler(() => import("../index.ts"));

function post(body: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

/** Roda o handler com Supabase falso (rate limit libera por padrao). */
function chamar(body: unknown): Promise<Response> {
  return comBackendFalso({}, () => handler(post(body)) as Promise<Response>);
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

// 1. Payload valido e aceito.
Deno.test("request-password-reset: payload valido passa no schema e normaliza", () => {
  const r = RequestPasswordResetBodySchema.safeParse({ email: "  Joao.Silva@Exemplo.COM " });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.email, "joao.silva@exemplo.com");
});

Deno.test("request-password-reset: payload valido nao cai em 422", async () => {
  const res = await chamar({ email: "joao@exemplo.com" });
  assert(res.status !== 422, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  assertEquals((await res.json()).success, true);
});

// 2. Campo obrigatorio ausente.
Deno.test("request-password-reset: email ausente devolve 422 apontando email", async () => {
  const res = await chamar({});
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["email"]);
});

// 3. Tipo incorreto.
Deno.test("request-password-reset: email numero devolve 422", async () => {
  const res = await chamar({ email: 42 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "email");
});

Deno.test("request-password-reset: email array devolve 422", async () => {
  const res = await chamar({ email: ["joao@exemplo.com"] });
  assertEquals(res.status, 422);
  assertFormatoUnico(await res.json());
});

// 4. Valor vazio e acima do teto.
Deno.test("request-password-reset: email vazio devolve 422", async () => {
  const res = await chamar({ email: "" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "email");
});

// Email so de espaco em branco: o `.trim()` do schema precisa rodar ANTES do
// `min(1)`. Antes dessa ordem `{"email":"   "}` era ACEITO e chegava ao handler
// como string vazia, que varre ate 20 paginas de auth.admin.listUsers por pedido
// anonimo (index.ts:58-73). Cobre schema e handler: so o schema nao prova o 422.
const SO_ESPACO = ["   ", "\t\n  "];

Deno.test("request-password-reset: email so de espaco e recusado pelo schema", () => {
  for (const valor of SO_ESPACO) {
    const r = RequestPasswordResetBodySchema.safeParse({ email: valor });
    assertEquals(r.success, false, `${JSON.stringify(valor)} foi aceito pelo schema`);
    if (!r.success) {
      assertEquals(r.error.errors[0].path, ["email"]);
    }
  }
});

Deno.test("request-password-reset: email so de espaco devolve 422 no handler", async () => {
  for (const valor of SO_ESPACO) {
    const res = await chamar({ email: valor });
    assertEquals(res.status, 422, `${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "email", `${JSON.stringify(valor)} nao apontou email`);
  }
});

Deno.test("request-password-reset: email acima do teto devolve 422", async () => {
  const acima = `${"a".repeat(TAMANHO_MAXIMO_EMAIL)}@x`;
  const res = await chamar({ email: acima });
  assertEquals(res.status, 422);
  assertFormatoUnico(await res.json());
});

// 5. Corpo que nao e objeto.
Deno.test("request-password-reset: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("request-password-reset: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("request-password-reset: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso(
    {},
    () => handler(new Request(URL_FN, { method: "POST" })) as Promise<Response>,
  );
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
