// Contrato de corpo da edge publica webauthn-challenge.
//
// Antes desta etapa a falha de validacao saia como
// `400 { success: false, error: "Payload invalido" }`, sem `code` — formato so
// desta edge, e o e-mail ausente/vazio saia em `400 { success: false, error }`.
// Agora as duas vao no formato unico: 422 VALIDATION_ERROR / 400 INVALID_JSON de
// `_shared/contract.ts`. Nada aqui toca banco nem rede: o Supabase e falso
// (comBackendFalso) e o handler e capturado do `Deno.serve`.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { WebauthnChallengeBodySchema } from "../schema.ts";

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

const handler = await capturarHandler(() => import("../index.ts"));
const URL_FN = "https://test.invalid/functions/v1/webauthn-challenge";

// Edge publica (verify_jwt=false): nao ha header de auth antes da validacao.
function post(body: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

/** Cenario com passkey cadastrada, para o caminho feliz chegar ao 200. */
const COM_PASSKEY = {
  tabelas: {
    user_profiles: { body: { id: "11111111-2222-4333-8444-555555555555" } },
    user_passkeys: { body: [{ credential_id: "cred-1" }] },
  },
  insercoes: { webauthn_challenges: { id: "ch-1" } },
};

function chamar(body: unknown): Promise<Response> {
  return comBackendFalso(COM_PASSKEY, () => handler(post(body)) as Promise<Response>);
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

// deno-lint-ignore no-explicit-any
const campos = (corpo: any): string[] => corpo.fields.map((f: { field: string }) => f.field);

// 1. Payload valido.
Deno.test("webauthn-challenge: payload valido passa no schema", () => {
  const r = WebauthnChallengeBodySchema.safeParse({ email: "  Joao@Exemplo.com " });
  assertEquals(r.success, true);
  // O schema NAO normaliza: o trim/lowercase e do handler (index.ts, `email`).
  if (r.success) assertEquals(r.data.email, "  Joao@Exemplo.com ");
});

Deno.test("webauthn-challenge: payload valido nao cai em 422", async () => {
  const res = await chamar({ email: "joao@exemplo.com" });
  assert(res.status !== 422, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.success, true);
  assertEquals(corpo.allowCredentialIds, ["cred-1"]);
});

// 2. Campo "obrigatorio" ausente — aqui a regra e do HANDLER, nao do schema.
// `email` segue opcional no contrato (era `optional(string({max:254}))`), mas a
// recusa de quem nao manda e-mail saiu do `400 { success: false, error }` so desta
// edge para o 422 do formato unico, com a frase antiga na `message` do campo
// `email` (que e o que o front destaca, `src/lib/edgeError.ts:126`).
Deno.test("webauthn-challenge: email ausente devolve 422 apontando email", async () => {
  const res = await chamar({});
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["email"]);
  assertEquals(corpo.fields[0].message, "Informe o e-mail para entrar com passkey");
});

Deno.test("webauthn-challenge: email ausente ou null passa no schema", () => {
  for (const valor of [undefined, null]) {
    const r = WebauthnChallengeBodySchema.safeParse({ email: valor });
    assertEquals(r.success, true, `email ${String(valor)} foi recusado pelo schema`);
  }
});

// 3. Tipo incorreto.
Deno.test("webauthn-challenge: email numero devolve 422", async () => {
  const res = await chamar({ email: 123 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["email"]);
});

Deno.test("webauthn-challenge: email lista devolve 422", async () => {
  const res = await chamar({ email: ["joao@exemplo.com"] });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["email"]);
});

Deno.test("webauthn-challenge: email acima do teto devolve 422", async () => {
  const res = await chamar({ email: `${"a".repeat(250)}@x.com` });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["email"]);
});

// 4. Valor vazio: o schema aceita (o legado so tinha `max`) e o handler recusa
// com o mesmo 422 de email ausente, depois do `.trim()`.
Deno.test("webauthn-challenge: email vazio ou so espaco devolve 422 apontando email", async () => {
  for (const valor of ["", "   ", "\t\n "]) {
    const res = await chamar({ email: valor });
    assertEquals(res.status, 422, `${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(campos(corpo), ["email"]);
    assertEquals(corpo.fields[0].message, "Informe o e-mail para entrar com passkey");
  }
});

// 5. Corpo que nao e objeto.
Deno.test("webauthn-challenge: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("webauthn-challenge: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("webauthn-challenge: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso(
    COM_PASSKEY,
    () => handler(new Request(URL_FN, { method: "POST" })) as Promise<Response>,
  );
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
