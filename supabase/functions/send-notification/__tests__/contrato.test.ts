// Contrato de corpo da edge send-notification.
//
// Antes desta etapa a edge respondia `400 { code: "BAD_REQUEST", error: "Dados
// invalidos", details }` (formato so dela) e corpo nao-JSON estourava no catch
// generico, virando 500. Agora: 422 VALIDATION_ERROR / 400 INVALID_JSON de
// `_shared/contract.ts`. Nada aqui toca banco nem rede: o Supabase e falso
// (comBackendFalso) e o handler vem do `Deno.serve` capturado.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { SendNotificationBodySchema } from "../schema.ts";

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

const handler = await capturarHandler(() => import("../index.ts"));
const URL_FN = "https://test.invalid/functions/v1/send-notification";

// O usuario falso notifica a si mesmo: assim o caminho feliz nao passa pelo
// requireRole (index.ts:68), que e outro assunto que nao o do contrato de corpo.
const USUARIO = "11111111-2222-4333-8444-555555555555";

const CORPO_VALIDO = {
  user_id: USUARIO,
  title: "Chamada encerrada",
  message: "A chamada com o cliente terminou.",
  type: "info",
  category: "call",
  severity: "info",
};

function post(body: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      // A validacao so roda depois do getUser (index.ts:48): sem Bearer seria 401.
      Authorization: "Bearer jwt-de-teste",
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function chamar(body: unknown): Promise<Response> {
  return comBackendFalso(
    {
      usuario: { id: USUARIO, email: "dono@exemplo.com" },
      insercoes: { notifications: { id: "n-1", user_id: USUARIO } },
    },
    () => handler(post(body)) as Promise<Response>,
  );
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
Deno.test("send-notification: payload valido passa no schema", () => {
  const r = SendNotificationBodySchema.safeParse(CORPO_VALIDO);
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.title, "Chamada encerrada");
});

Deno.test("send-notification: payload valido nao cai em 422", async () => {
  const res = await chamar(CORPO_VALIDO);
  assert(res.status !== 422, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  assertEquals((await res.json()).success, true);
});

Deno.test("send-notification: chave extra (metadata) segue ignorada", () => {
  // `src/lib/notifications/index.ts:35` manda `metadata`, que nunca esteve no
  // schema legado; `.strict()` aqui quebraria a tela.
  const r = SendNotificationBodySchema.safeParse({ ...CORPO_VALIDO, metadata: { origem: "teste" } });
  assertEquals(r.success, true);
  if (r.success) assertEquals("metadata" in r.data, false);
});

// 2. Campo obrigatorio ausente.
Deno.test("send-notification: corpo vazio devolve 422 apontando os tres obrigatorios", async () => {
  const res = await chamar({});
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo).sort(), ["message", "title", "user_id"]);
});

Deno.test("send-notification: message ausente devolve 422 apontando message", async () => {
  const res = await chamar({ user_id: USUARIO, title: "Titulo" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["message"]);
});

// 2.1 Regra de conteudo (sem HTML): tambem e validacao de corpo, entao sai no
// mesmo 422, apontando o campo com markup. Antes era
// `400 { code: "BAD_REQUEST", error }`, sem `message` e sem `fields` — o front nao
// tinha campo nenhum para destacar (`src/lib/edgeError.ts:126`, `asFields`).
Deno.test("send-notification: title com HTML devolve 422 apontando title", async () => {
  const res = await chamar({ ...CORPO_VALIDO, title: "<b>Urgente</b>" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["title"]);
  assertEquals(corpo.fields[0].message, "Texto da notificação não pode conter HTML");
});

Deno.test("send-notification: message com HTML devolve 422 apontando message", async () => {
  const res = await chamar({ ...CORPO_VALIDO, message: '<img src=x onerror=alert(1)>' });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["message"]);
});

Deno.test("send-notification: HTML nos dois campos aponta os dois", async () => {
  const res = await chamar({ ...CORPO_VALIDO, title: "<b>x</b>", message: "</div>" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo).sort(), ["message", "title"]);
});

Deno.test("send-notification: texto com < e > fora de tag segue aceito", async () => {
  // `contemHtml` so barra tag de verdade (index.test.ts:29-31); "5 < 10 > 3" passa.
  const res = await chamar({ ...CORPO_VALIDO, message: "Nota 5 < 10 > 3 no mes" });
  assert(res.status !== 422, `texto sem markup recusado: ${res.status}`);
  assertEquals(res.status, 200);
});

// 3. Tipo incorreto.
Deno.test("send-notification: title numero devolve 422", async () => {
  const res = await chamar({ ...CORPO_VALIDO, title: 42 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["title"]);
});

Deno.test("send-notification: severity fora da lista devolve 422", async () => {
  // oneOf('info','warning','critical') virou z.enum com os mesmos valores.
  const res = await chamar({ ...CORPO_VALIDO, severity: "catastrofico" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["severity"]);
});

Deno.test("send-notification: user_id fora do formato uuid devolve 422", async () => {
  const res = await chamar({ ...CORPO_VALIDO, user_id: "nao-e-uuid" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["user_id"]);
});

// 4. Valor vazio.
Deno.test("send-notification: title vazio devolve 422", async () => {
  const res = await chamar({ ...CORPO_VALIDO, title: "" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["title"]);
});

Deno.test("send-notification: message vazia devolve 422", async () => {
  const res = await chamar({ ...CORPO_VALIDO, message: "" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["message"]);
});

Deno.test("send-notification: message acima do teto devolve 422", async () => {
  const res = await chamar({ ...CORPO_VALIDO, message: "x".repeat(5001) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["message"]);
});

// 5. Corpo que nao e objeto.
Deno.test("send-notification: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON — antes virava 500 no catch generico.
Deno.test("send-notification: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("send-notification: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso(
    { usuario: { id: USUARIO, email: "dono@exemplo.com" } },
    () => handler(new Request(URL_FN, { method: "POST", headers: { Authorization: "Bearer jwt-de-teste" } })) as Promise<Response>,
  );
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
