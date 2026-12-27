// Contrato de corpo da edge search-calls.
//
// Antes desta etapa a edge respondia `400 { code: "BAD_REQUEST", error: "Invalid
// input", details }` (formato so dela); agora toda falha de validacao de corpo sai
// no formato unico de `_shared/contract.ts` (422 VALIDATION_ERROR / 400
// INVALID_JSON). Cobre o schema E o handler: so o schema nao prova o 422 da edge.
// Nada aqui toca banco nem rede — o Supabase e falso (comBackendFalso) e o handler
// e capturado do `Deno.serve`.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { SearchCallsBodySchema } from "../schema.ts";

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
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/search-calls";
const handler = await capturarHandler(() => import("../index.ts"));

function post(body: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer jwt-falso" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

/** Roda o handler com Supabase falso (getUser devolve usuario, tabela devolve vazio). */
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

// 1. Payload valido.
Deno.test("search-calls: payload valido passa no schema", () => {
  const r = SearchCallsBodySchema.safeParse({
    query: "cancelamento",
    agentName: "Maria",
    limit: 10,
    offset: 0,
    dateFrom: "2026-01-01",
    dateTo: "2026-12-31",
    minDurationSeconds: 30,
    momentType: "objection",
  });
  assertEquals(r.success, true);
  if (r.success) {
    assertEquals(r.data.limit, 10);
    assertEquals(r.data.query, "cancelamento");
  }
});

Deno.test("search-calls: payload valido nao cai em 422", async () => {
  const res = await chamar({ query: "cancelamento", limit: 10 });
  assert(res.status !== 422, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
});

// Chave extra segue ignorada: `useCallSearch` espalha um objeto de filtros no
// corpo, entao schema estrito quebraria a busca em producao.
Deno.test("search-calls: chave extra no corpo continua aceita", async () => {
  const res = await chamar({ query: "cancelamento", filtroQueNinguemLe: true });
  assertEquals(res.status, 200);
});

// 2. Campo obrigatorio ausente.
Deno.test("search-calls: query ausente devolve 422 apontando query", async () => {
  const res = await chamar({ limit: 10 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["query"]);
});

// 3. Tipo incorreto.
Deno.test("search-calls: query numero devolve 422", async () => {
  const res = await chamar({ query: 42 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "query");
});

Deno.test("search-calls: limit booleano devolve 422", async () => {
  const res = await chamar({ query: "teste", limit: true });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "limit");
});

Deno.test("search-calls: agentName array devolve 422", async () => {
  const res = await chamar({ query: "teste", agentName: ["Maria"] });
  assertEquals(res.status, 422);
  assertFormatoUnico(await res.json());
});

// 4. Valor vazio e fora dos limites.
Deno.test("search-calls: query vazia devolve 422", async () => {
  const res = await chamar({ query: "" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "query");
});

Deno.test("search-calls: limites de limit/offset recusados viram 422", async () => {
  for (const [body, campo] of [
    [{ query: "teste", limit: 0 }, "limit"],
    [{ query: "teste", limit: 101 }, "limit"],
    [{ query: "teste", offset: -1 }, "offset"],
    [{ query: "teste", minDurationSeconds: 36001 }, "minDurationSeconds"],
    [{ query: "a".repeat(201) }, "query"],
    [{ query: "teste", agentName: "a".repeat(101) }, "agentName"],
    [{ query: "teste", momentType: "a".repeat(51) }, "momentType"],
  ] as Array<[Record<string, unknown>, string]>) {
    const res = await chamar(body);
    assertEquals(res.status, 422, `${JSON.stringify(body)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, campo, `${JSON.stringify(body)} nao apontou ${campo}`);
  }
});

// Dois campos errados no MESMO payload tem de sair os dois em `fields`: com
// `z.preprocess` no `numeroOpcional` (como era ate 26/12/2026) o Zod 3.22 pulava o
// parse interno quando ja havia issue no contexto e `fields` saia com um campo so,
// obrigando o cliente a corrigir um por vez.
Deno.test("search-calls: dois campos errados saem os dois em fields", async () => {
  for (const [body, esperados] of [
    [{ query: "ok", limit: 999, offset: -5 }, ["limit", "offset"]],
    [{ query: 123, limit: "abc" }, ["query", "limit"]],
  ] as Array<[Record<string, unknown>, string[]]>) {
    const res = await chamar(body);
    assertEquals(res.status, 422, `${JSON.stringify(body)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    const vistos = corpo.fields.map((f: { field: string }) => f.field).sort();
    assertEquals(
      vistos,
      [...esperados].sort(),
      `${JSON.stringify(body)} devia apontar ${esperados.join(" e ")}, veio ${vistos.join(", ")}`,
    );
  }
});

// Fidelidade ao validador legado (`_shared/validate-schema.ts:22-53`): numero podia
// vir como string numerica e campo opcional aceitava `null`. Apertar isso agora
// quebraria chamador que hoje recebe 200.
Deno.test("search-calls: limit como string numerica segue aceito", () => {
  const r = SearchCallsBodySchema.safeParse({ query: "teste", limit: "30" });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.limit, 30);
});

Deno.test("search-calls: campo opcional nulo segue aceito", async () => {
  const r = SearchCallsBodySchema.safeParse({ query: "teste", agentName: null, limit: null });
  assertEquals(r.success, true);
  const res = await chamar({ query: "teste", agentName: null, limit: null });
  assertEquals(res.status, 200);
});

Deno.test("search-calls: string nao numerica em limit devolve 422", async () => {
  const res = await chamar({ query: "teste", limit: "muitos" });
  assertEquals(res.status, 422);
  assertFormatoUnico(await res.json());
});

// 5. Corpo que nao e objeto.
Deno.test("search-calls: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("search-calls: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("search-calls: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso(
    {},
    () =>
      handler(
        new Request(URL_FN, { method: "POST", headers: { Authorization: "Bearer jwt-falso" } }),
      ) as Promise<Response>,
  );
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
