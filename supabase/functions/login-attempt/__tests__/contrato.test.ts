// Contrato de corpo da edge `login-attempt`: antes qualquer campo errado virava
// 400 { code: "BAD_REQUEST", error: "Parametros invalidos" }, sem dizer qual.
// Agora toda falha de validacao sai no formato unico 422
// { code: "VALIDATION_ERROR", message: "Validation failed", fields: [...] }.
// O teste nao toca banco nem rede: a primeira metade valida o schema puro e monta
// o corpo de erro com o helper central; a segunda exercita o HANDLER REAL da edge
// (capturado do Deno.serve) contra um Supabase falso, para que remover o
// `parseContract` de index.ts quebre o teste em vez de passar despercebido.
import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
  validationErrorBody,
} from "../../_shared/contract.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso, type Registro } from "../../_shared/testing/backend-falso.ts";
import { LoginAttemptBodySchema } from "../schema.ts";

/** Roda o schema e exige falha, conferindo o formato unico do 422. */
function corpoDeFalha(payload: unknown) {
  const resultado = LoginAttemptBodySchema.safeParse(payload);
  assertEquals(resultado.success, false, `deveria recusar: ${JSON.stringify(payload)}`);
  const body = validationErrorBody((resultado as { error: Parameters<typeof validationErrorBody>[0] }).error);

  assertEquals(body.code, VALIDATION_ERROR_CODE);
  assertEquals(body.message, VALIDATION_ERROR_MESSAGE);
  assert(Array.isArray(body.fields) && body.fields.length > 0, "fields nao pode vir vazio");
  for (const campo of body.fields!) {
    assert(typeof campo.field === "string" && campo.field.length > 0, "field vazio");
    assert(typeof campo.message === "string" && campo.message.length > 0, "message vazia");
    assert(typeof campo.error === "string" && campo.error.length > 0, "error vazio");
    assertEquals(campo.error, campo.message, "error e alias de message");
  }
  return body;
}

/**
 * Campos citados no 422, sem repetir: um valor so pode somar mais de uma issue
 * no mesmo campo (ex.: `email: ""` quebra o `min(1)` e o formato de e-mail).
 */
function campos(payload: unknown): string[] {
  return [...new Set(corpoDeFalha(payload).fields!.map((c) => c.field))];
}

Deno.test("login-attempt: payload valido e aceito nas tres acoes", () => {
  for (const action of ["check", "fail", "success"] as const) {
    const resultado = LoginAttemptBodySchema.safeParse({ email: "user@example.com", action });
    assertEquals(resultado.success, true, `acao ${action} deveria passar`);
    if (resultado.success) {
      assertEquals(resultado.data.email, "user@example.com");
      assertEquals(resultado.data.action, action);
    }
  }
});

Deno.test("login-attempt: email com maiusculas e espacos sai normalizado (trim + lowercase)", () => {
  const resultado = LoginAttemptBodySchema.safeParse({
    email: "  Operador.TESTE@Example.COM  ",
    action: "fail",
  });
  assertEquals(resultado.success, true);
  if (resultado.success) assertEquals(resultado.data.email, "operador.teste@example.com");
});

Deno.test("login-attempt: chave extra nao quebra chamador antigo", () => {
  const resultado = LoginAttemptBodySchema.safeParse({
    email: "user@example.com",
    action: "check",
    campo_legado: "valor",
  });
  assertEquals(resultado.success, true);
});

Deno.test("login-attempt: campo obrigatorio ausente aponta o campo", () => {
  assertEquals(campos({ action: "check" }), ["email"]);
  assertEquals(campos({ email: "user@example.com" }), ["action"]);
  const semNada = campos({});
  assert(semNada.includes("email"), "faltou email em fields");
  assert(semNada.includes("action"), "faltou action em fields");
});

Deno.test("login-attempt: action fora do enum e 422 no campo action", () => {
  assertEquals(campos({ email: "user@example.com", action: "reset" }), ["action"]);
  assertEquals(campos({ email: "user@example.com", action: "" }), ["action"]);
  assertEquals(campos({ email: "user@example.com", action: "CHECK" }), ["action"]);
});

Deno.test("login-attempt: email vazio ou so espacos e 422 no campo email", () => {
  assertEquals(campos({ email: "", action: "check" }), ["email"]);
  assertEquals(campos({ email: "   ", action: "check" }), ["email"]);
});

Deno.test("login-attempt: email sem formato de e-mail e 422", () => {
  assertEquals(campos({ email: "semarroba", action: "check" }), ["email"]);
});

Deno.test("login-attempt: email com 256+ caracteres e 422 no campo email", () => {
  const longo = `${"a".repeat(250)}@example.com`;
  assert(longo.length > 255, "fixture deveria passar de 255 caracteres");
  assert(campos({ email: longo, action: "check" }).includes("email"));
});

Deno.test("login-attempt: tipo errado em email ou action e 422", () => {
  assertEquals(campos({ email: 42, action: "check" }), ["email"]);
  assertEquals(campos({ email: null, action: "check" }), ["email"]);
  assertEquals(campos({ email: "user@example.com", action: ["check"] }), ["action"]);
  assertEquals(campos({ email: "user@example.com", action: 1 }), ["action"]);
});

Deno.test("login-attempt: corpo que nao e objeto vira o campo _body", () => {
  for (const payload of ["texto cru", null, [], 7, true]) {
    const body = corpoDeFalha(payload);
    assertEquals(body.fields![0].field, "_body", `payload ${JSON.stringify(payload)}`);
  }
});

// Nao-regressao: a regra antiga de index.ts era `email.includes("@")`, entao estes
// enderecos (dominio interno, sem TLD, IP literal) sempre foram aceitos. Apertar
// para `.email()` os recusaria e, como `check` roda antes do signIn, travaria o
// login dessas contas (useLoginLockout.ts:42 -> Login.tsx:77).
Deno.test("login-attempt: e-mail de dominio interno continua aceito (regra antiga)", () => {
  for (
    const email of [
      "admin@localhost",
      "user@intranet",
      "user@10.0.0.25",
      "user@dominio_interno.com",
      "a@b.c",
    ]
  ) {
    const resultado = LoginAttemptBodySchema.safeParse({ email, action: "check" });
    assertEquals(resultado.success, true, `deveria aceitar: ${email}`);
    if (resultado.success) assertEquals(resultado.data.email, email);
  }
});

// --------------------------------------------------------------------------
// Handler real da edge. Sem esta parte, remover o `parseContract` de index.ts
// deixaria todos os testes acima verdes: eles so olham o schema.
// --------------------------------------------------------------------------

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

const URL_FN = "https://test.invalid/functions/v1/login-attempt";
const handler = await capturarHandler(() => import("../index.ts"));

function post(body: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

/** Roda o handler com Supabase falso (rate limit e RPC de lockout liberam por padrao). */
function chamar(body: unknown): Promise<Response> {
  return comBackendFalso({}, () => handler(post(body)) as Promise<Response>);
}

/** Consistencia do formato unico no corpo que o HANDLER devolveu. */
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

// Caso 6 da matriz: corpo que nem e JSON. So o handler cobre isso.
Deno.test("login-attempt (handler): corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("login-attempt (handler): corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso(
    {},
    () => handler(new Request(URL_FN, { method: "POST" })) as Promise<Response>,
  );
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});

Deno.test("login-attempt (handler): email numero e action invalida devolvem 422 nos dois campos", async () => {
  const res = await chamar({ email: 42, action: "drop" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  const nomes = corpo.fields.map((f: { field: string }) => f.field);
  assert(nomes.includes("email"), `faltou email em fields: ${JSON.stringify(nomes)}`);
  assert(nomes.includes("action"), `faltou action em fields: ${JSON.stringify(nomes)}`);
});

Deno.test("login-attempt (handler): payload valido responde 200, nao 422 nem 400", async () => {
  const res = await chamar({ email: "user@example.com", action: "check" });
  assert(res.status !== 422 && res.status !== 400, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  await res.body?.cancel();
});

Deno.test("login-attempt (handler): e-mail chega normalizado na RPC de lockout", async () => {
  const chamadas: Registro[] = [];
  const res = await comBackendFalso({}, async (registro) => {
    const r = await handler(post({ email: "  JOAO@Exemplo.COM ", action: "check" })) as Response;
    chamadas.push(...registro);
    return r;
  });
  assertEquals(res.status, 200);
  await res.body?.cancel();

  const rpcLockout = chamadas.filter((c) => c.url.includes("/rest/v1/rpc/login_situacao"));
  assertEquals(rpcLockout.length, 1, `RPC de lockout nao foi chamada: ${JSON.stringify(chamadas.map((c) => c.url))}`);
  assertEquals(JSON.parse(rpcLockout[0].corpo ?? "{}"), { p_email: "joao@exemplo.com", p_endereco: "0.0.0.0" });
});
