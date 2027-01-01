// Contrato de corpo da edge approve-password-reset.
//
// A validacao acontece em index.ts:58 (`validateBody` com
// `ApprovePasswordResetBodySchema`, de `_shared/numeric-body-schemas.ts:114`),
// DEPOIS do 401 de Authorization (index.ts:24), do 401 de sessao (index.ts:37) e
// do 403 de admin (o `requireRole` do `_shared/auth.ts`). Por isso todo teste aqui manda Authorization e
// o cenario responde `get_user_role: "admin"` — sem isso o 422 nunca seria
// exercitado.
//
// ATENCAO ao desenho do schema: os dois campos sao `.optional()`
// (numeric-body-schemas.ts:115-116), entao NAO existe "campo obrigatorio
// ausente" aqui — `{}` passa no schema e e barrado depois, no 400 BAD_REQUEST
// de index.ts:63-69. Os testes abaixo cobram exatamente isso, para ninguem
// trocar um pelo outro sem perceber.
//
// Nada toca banco nem rede: `comBackendFalso` troca o `fetch` global e o handler
// vem do `Deno.serve` capturado.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso, chamadasDe, type Registro } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { ApprovePasswordResetBodySchema } from "../../_shared/numeric-body-schemas.ts";

/** Isola o ambiente: o valor semeado volta ao original no unload. */
function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

// index.ts:14-16 le as tres com `!`; sem elas o createClient estoura e o catch
// generico (index.ts:157) devolveria 500 em vez do 422.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/approve-password-reset";
const VALIDO = { requestId: "pedido-0001", action: "approve" };

// Pedido pendente e ainda valido, para o payload valido chegar ao 200
// (decidirPedido -> 'aprovar', regra.ts:14-20).
const CENARIO = {
  rpc: { get_user_role: { body: "admin" } },
  tabelas: {
    password_reset_requests: {
      body: {
        id: "pedido-0001",
        status: "pending",
        expires_at: new Date(Date.now() + 3_600_000).toISOString(),
        user_email: "alvo@exemplo.com",
        user_id: "u-alvo-1",
      },
    },
  },
};

const handler = await capturarHandler(() => import("../index.ts"));

/** Chamada autenticada de admin com o corpo pedido. */
function chamar(body?: unknown): Promise<Response> {
  const req = new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
  });
  return comBackendFalso(CENARIO, () => handler(req) as Promise<Response>);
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
Deno.test("approve-password-reset: payload valido passa no schema", () => {
  const r = ApprovePasswordResetBodySchema.safeParse(VALIDO);
  assertEquals(r.success, true);
  if (r.success) {
    assertEquals(r.data.requestId, "pedido-0001");
    assertEquals(r.data.action, "approve");
  }
});

Deno.test("approve-password-reset (handler): payload valido aprova e responde 200", async () => {
  const res = await chamar(VALIDO);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.success, true);
});

// 2. Nao ha campo obrigatorio: `{}` passa no schema e para no 400 do handler.
Deno.test("approve-password-reset: schema nao tem campo obrigatorio (os dois sao optional)", () => {
  // numeric-body-schemas.ts:115-116 — `{}` e payload valido PARA O SCHEMA.
  assertEquals(ApprovePasswordResetBodySchema.safeParse({}).success, true);
});

Deno.test("approve-password-reset (handler): corpo vazio nao e 422, e o 400 BAD_REQUEST de index.ts:63", async () => {
  const res = await chamar({});
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, "BAD_REQUEST");
  // Nao pode ser confundido com o 400 de JSON invalido.
  assert(corpo.code !== INVALID_JSON_CODE, "corpo vazio virou INVALID_JSON");
});

Deno.test("approve-password-reset (handler): action diferente de approve para no 400 BAD_REQUEST", async () => {
  // O schema aceita qualquer string de ate 20 chars; quem recusa e index.ts:63.
  const res = await chamar({ ...VALIDO, action: "reject" });
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, "BAD_REQUEST");
});

// 3. Tipo incorreto.
Deno.test("approve-password-reset (handler): requestId de tipo errado devolve 422", async () => {
  for (const valor of [42, true, [], { id: 1 }]) {
    const res = await chamar({ ...VALIDO, requestId: valor });
    assertEquals(res.status, 422, `requestId ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "requestId");
  }
});

Deno.test("approve-password-reset (handler): action de tipo errado devolve 422", async () => {
  const res = await chamar({ ...VALIDO, action: ["approve"] });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "action");
});

Deno.test("approve-password-reset (handler): os dois campos errados juntos saem no mesmo 422", async () => {
  const res = await chamar({ requestId: 1, action: 2 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field).sort(), ["action", "requestId"]);
});

// 4. Valor vazio: aceito pelo schema (`z.string().max(n)`), barrado pelo handler.
Deno.test("approve-password-reset (handler): requestId vazio ou so espaco para no 400, nao no 422", async () => {
  // `!requestId` (index.ts:63) pega a string vazia; "   " e truthy e segue para a
  // busca no banco. Os dois casos sao do handler, nunca 422 — se virarem 422,
  // alguem apertou o schema e mudou o contrato sem dizer.
  const vazio = await chamar({ ...VALIDO, requestId: "" });
  assertEquals(vazio.status, 400);
  assertEquals((await vazio.json()).code, "BAD_REQUEST");

  const espacos = await chamar({ ...VALIDO, requestId: "   " });
  assert(espacos.status !== 422, `requestId "   " virou 422: ${espacos.status}`);
  assertEquals(espacos.status, 200);
});

// 5. Valor acima do limite do schema.
Deno.test("approve-password-reset (handler): requestId acima de 100 caracteres devolve 422", async () => {
  const res = await chamar({ ...VALIDO, requestId: "x".repeat(101) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "requestId");
});

Deno.test("approve-password-reset (handler): action acima de 20 caracteres devolve 422", async () => {
  const res = await chamar({ ...VALIDO, action: "a".repeat(21) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "action");
});

// 6. Corpo que nao e objeto.
Deno.test("approve-password-reset (handler): corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 7. Corpo que nem e JSON.
Deno.test("approve-password-reset (handler): corpo nao-JSON devolve 400 INVALID_JSON, nao 500", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("approve-password-reset (handler): corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
// ---------------------------------------------------------------------------
// AUT-4: o pedido aprovado tem de ENTREGAR o e-mail.
//
// Antes so `admin.generateLink({type:'recovery'})` rodava: o `action_link`
// voltava na resposta HTTP e o pedido era marcado `approved` sem nenhum e-mail
// sair. A prova aqui e a chamada POST /auth/v1/recover (resetPasswordForEmail),
// que e o unico caminho que dispara o envio pelo Auth.
// ---------------------------------------------------------------------------

Deno.test("approve-password-reset (AUT-4): aprovar envia o e-mail de redefinicao (POST /auth/v1/recover)", async () => {
  let registro: Registro[] = [];
  const res = await comBackendFalso(CENARIO, (r) => {
    registro = r;
    return handler(
      new Request(URL_FN, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
        body: JSON.stringify(VALIDO),
      }),
    ) as Promise<Response>;
  });

  assertEquals(res.status, 200);
  const envio = chamadasDe(registro, "/auth/v1/recover");
  assertEquals(envio.length, 1, "resetPasswordForEmail nao foi chamado (nenhum e-mail sairia)");
  assertEquals(envio[0].metodo, "POST");
  assertEquals(JSON.parse(envio[0].corpo ?? "{}").email, "alvo@exemplo.com");
});

Deno.test("approve-password-reset (AUT-4): o link de redefinicao nao volta mais no corpo da resposta", async () => {
  const res = await chamar(VALIDO);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(JSON.stringify(corpo).includes("action_link"), false);
  assertEquals(JSON.stringify(corpo).includes("token_hash"), false);
});

Deno.test("approve-password-reset (AUT-4): se o envio falha, nao marca aprovado e responde 502 EMAIL_NAO_ENVIADO", async () => {
  let registro: Registro[] = [];
  const res = await comBackendFalso(
    { ...CENARIO, falhas: [{ contem: "/auth/v1/recover", status: 500, body: { error_code: "unexpected_failure" } }] },
    (r) => {
      registro = r;
      return handler(
        new Request(URL_FN, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
          body: JSON.stringify(VALIDO),
        }),
      ) as Promise<Response>;
    },
  );

  assertEquals(res.status, 502);
  const corpo = await res.json();
  assertEquals(corpo.code, "EMAIL_NAO_ENVIADO");
  // O pedido tem de continuar `pending` para o admin tentar de novo.
  const marcarAprovado = registro.filter(
    (r) => r.metodo === "PATCH" && (r.corpo ?? "").includes('"approved"'),
  );
  assertEquals(marcarAprovado.length, 0, "pedido foi marcado aprovado mesmo sem e-mail enviado");
});
