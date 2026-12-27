// Contrato de corpo da edge teams-fetch-recordings.
//
// Lido no index.ts inteiro: esta edge NAO le campo nenhum do corpo (decide por
// secrets MS_* e pelo JWT). Entao nao existe campo obrigatorio para testar — o
// contrato e so a FORMA: objeto JSON opcional. Os casos "tipo incorreto" e
// "valor vazio" da matriz caem, aqui, no nivel do corpo (numero, string, array
// vazio no lugar de objeto), e isso e proposital, nao um buraco do teste.
//
// Nada toca banco nem rede: Supabase falso (comBackendFalso) e handler capturado
// do Deno.serve; sem os secrets MS_* a edge para antes de qualquer chamada ao Graph.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { TeamsFetchRecordingsBodySchema } from "../schema.ts";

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

const URL_FN = "https://test.invalid/functions/v1/teams-fetch-recordings";
const handler = await capturarHandler(() => import("../index.ts"));

/** Chamada autenticada (o usuario vem do Supabase falso) com o corpo pedido. */
function chamar(body?: unknown): Promise<Response> {
  const req = new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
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

// 1. Payload valido e aceito.
Deno.test("teams-fetch-recordings: objeto vazio passa no schema", () => {
  const r = TeamsFetchRecordingsBodySchema.safeParse({});
  assertEquals(r.success, true);
});

Deno.test("teams-fetch-recordings: chave extra segue aceita (schema nao-estrito)", () => {
  // Documenta a escolha: a edge ignora o corpo, entao recusar chave extra
  // quebraria chamador que hoje funciona.
  assertEquals(TeamsFetchRecordingsBodySchema.safeParse({ qualquer: 1 }).success, true);
});

// Corpo valido nao pode cair na validacao — e o que a edge responde DEPOIS dela
// precisa ser afirmado por inteiro. `status !== 422 && status !== 400` deixava o
// teste verde com 500 ou qualquer outra quebra; aqui o esperado e o 503 concreto:
// neste ambiente de teste os secrets MS_TENANT_ID/MS_CLIENT_ID/MS_CLIENT_SECRET
// nao existem, entao `obterTokenGraph()` devolve `null` (index.ts:12-16) e a edge
// para em "Microsoft Teams nao configurado" (index.ts:92-105), antes de qualquer
// chamada ao Graph.
async function assertNaoConfigurado(res: Response) {
  assertEquals(res.status, 503);
  const corpo = await res.json();
  assertEquals(corpo.error, "Microsoft Teams nao configurado");
  assertEquals(corpo.configurado, false);
  assert(
    typeof corpo.detail === "string" && corpo.detail.includes("MS_TENANT_ID"),
    `detail nao cita os secrets: ${JSON.stringify(corpo.detail)}`,
  );
}

Deno.test("teams-fetch-recordings: body {} da tela passa a validacao e para no 503 de nao-configurado", async () => {
  // src/pages/ExternalRecordingsImport.tsx:31 chama exatamente assim.
  await assertNaoConfigurado(await chamar({}));
});

Deno.test("teams-fetch-recordings: corpo ausente passa a validacao e para no 503 de nao-configurado", async () => {
  await assertNaoConfigurado(await chamar());
});

// 3 e 4. Tipo incorreto e valor vazio, no nivel do corpo (nao ha campo declarado).
Deno.test("teams-fetch-recordings: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"texto"', "123", "null", "[]", '""', "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("teams-fetch-recordings: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

// A validacao nao pode vir antes do auth: sem Authorization o 401 continua primeiro.
Deno.test("teams-fetch-recordings: corpo invalido sem auth continua 401", async () => {
  const req = new Request(URL_FN, { method: "POST", body: "[]" });
  const res = await comBackendFalso({}, () => handler(req) as Promise<Response>);
  assertEquals(res.status, 401);
  assertEquals((await res.json()).code, "UNAUTHORIZED");
});
