// Contrato de corpo da edge whatsapp-inbound, exercitando o HANDLER.
//
// A pasta ja tinha `contract.test.ts` e `schema_test.ts`, mas os dois so chamam
// `safeParse` direto no schema: `grep -c status` devolve 0 nos dois e nenhum cita
// 422, entao nao provam resposta nenhuma. Se a fiacao do handler sumisse (o
// `validateBody` de index.ts:45/47 removido, ou o 422 virando outro formato),
// aqueles dois continuariam verdes. Este arquivo cobre o que eles nao cobrem: o
// status e o corpo que o chamador recebe, nas DUAS versoes de contrato.
//
// Nada toca banco nem rede: `comBackendFalso` troca o `fetch` global e o handler
// e importado direto (index.ts:15 exporta `handler`; o `Deno.serve` so roda sob
// `import.meta.main`, index.ts:267 — nao sobe porta no teste).

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso, type Registro } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { hmacHex } from "../../_shared/webhook-signature.ts";
import { handler } from "../index.ts";

/** Isola o ambiente: o valor semeado volta ao original no unload. */
function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

// Sem estas duas o `createClient` de index.ts:53-56 estoura com `!` em undefined
// e todo caso viraria 500, sem nenhum 422 exercitado.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");
const SEGREDO = "segredo-de-teste";
semear("WAVOIP_WEBHOOK_SECRET", SEGREDO);

const URL_FN = "https://test.invalid/functions/v1/whatsapp-inbound";
const CONV_ID = "conv-de-teste-1";

/** Payload minimo aceito pelo V1 (`message_id`/`timestamp` sao opcionais). */
const VALIDO_V1 = { from: "5511999999999", name: "Ze da Silva", message: "oi" };
/** Payload do V2: `message_id` nao-vazio e `timestamp` ISO sao obrigatorios. */
const VALIDO_V2 = {
  from: "5511999999999",
  name: "Ze da Silva",
  message: "oi",
  message_id: "msg-v2-1",
  timestamp: "2026-12-26T00:00:00.000Z",
};

// Query que liga cada versao. ATENCAO: o seletor do V2 e `?v=v2` LITERAL —
// index.ts:24-25 le a versao SO da query e index.ts:44 compara `version === 'v2'`,
// sem normalizar. `?v=2` NAO liga o V2 (caso coberto mais abaixo). Ausencia de query
// e `?v=v1` caem no V1 (index.ts:47).
const QUERIES_V1 = ["", "?v=v1"] as const;
const QUERY_V2 = "?v=v2";

function post(query: string, corpo: unknown): Request {
  const texto = typeof corpo === "string" ? corpo : JSON.stringify(corpo);
  return new Request(URL_FN + query, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-signature": hmacHex(texto, SEGREDO) },
    body: texto,
  });
}

/**
 * Roda o handler com Supabase falso. `insercoes.conversations` devolve a linha
 * criada para o `.select('id').single()` de index.ts:197-198 nao vir vazio.
 */
function chamar(query: string, corpo: unknown): Promise<Response> {
  return comBackendFalso(
    { insercoes: { conversations: { id: CONV_ID } } },
    () => handler(post(query, corpo)),
  );
}

/** Igual a `chamar`, mas entrega tambem o que a edge escreveu no PostgREST. */
function chamarComRegistro(
  query: string,
  corpo: unknown,
): Promise<{ res: Response; registro: Registro[] }> {
  return comBackendFalso(
    { insercoes: { conversations: { id: CONV_ID } } },
    async (registro) => ({ res: await handler(post(query, corpo)), registro }),
  );
}

/** Consistencia do formato unico: code, message e todo item de fields preenchido. */
// deno-lint-ignore no-explicit-any
function assertFormatoUnico(corpo: any, contexto: string) {
  assertEquals(corpo.code, VALIDATION_ERROR_CODE, `code errado em ${contexto}`);
  assertEquals(corpo.message, VALIDATION_ERROR_MESSAGE, `message errada em ${contexto}`);
  assert(Array.isArray(corpo.fields), `fields precisa ser lista em ${contexto}`);
  assert(corpo.fields.length > 0, `fields nunca pode vir vazio em ${contexto}`);
  for (const campo of corpo.fields) {
    assert(
      typeof campo.field === "string" && campo.field.length > 0,
      `field vazio em ${contexto}: ${JSON.stringify(campo)}`,
    );
    assert(
      typeof campo.message === "string" && campo.message.length > 0,
      `message vazia em ${contexto}: ${JSON.stringify(campo)}`,
    );
    assert(
      typeof campo.error === "string" && campo.error.length > 0,
      `error vazio em ${contexto}: ${JSON.stringify(campo)}`,
    );
  }
}

/** Espera 422 no formato unico e devolve os campos apontados, ordenados. */
async function campos422(query: string, corpo: unknown, contexto: string): Promise<string[]> {
  const res = await chamar(query, corpo);
  assertEquals(res.status, 422, `${contexto} nao virou 422 (veio ${res.status})`);
  const body = await res.json();
  assertFormatoUnico(body, contexto);
  return body.fields.map((f: { field: string }) => f.field).sort();
}

// ---------------------------------------------------------------------------
// 1. Payload valido: status de sucesso real, nas duas versoes.
// ---------------------------------------------------------------------------

Deno.test("whatsapp-inbound: payload V1 valido responde 200 e grava a mensagem", async () => {
  for (const query of QUERIES_V1) {
    const { res, registro } = await chamarComRegistro(query, VALIDO_V1);
    assert(res.status !== 422 && res.status !== 400, `payload valido recusado em "${query}": ${res.status}`);
    assertEquals(res.status, 200);
    const body = await res.json();
    assertEquals(body.success, true);
    assertEquals(body.conversation_id, CONV_ID);
    assertEquals(body.version, "v1");

    // Sucesso de verdade = mensagem gravada, nao so 200 no envelope.
    const insert = registro.find((r) => r.metodo === "POST" && r.url.includes("/rest/v1/conversation_messages"));
    assert(insert, `nao houve INSERT em conversation_messages com query "${query}"`);
    const gravado = JSON.parse(insert.corpo!);
    assertEquals(gravado.content, "oi");
    assertEquals(gravado.sender_identifier, "5511999999999");
    assertEquals(gravado.metadata.version, "v1");
  }
});

Deno.test("whatsapp-inbound: payload V2 valido responde 200 e grava message_id", async () => {
  const { res, registro } = await chamarComRegistro(QUERY_V2, VALIDO_V2);
  assert(res.status !== 422 && res.status !== 400, `payload V2 valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  const body = await res.json();
  assertEquals(body.success, true);
  assertEquals(body.conversation_id, CONV_ID);
  assertEquals(body.version, "v2");

  const insert = registro.find((r) => r.metodo === "POST" && r.url.includes("/rest/v1/conversation_messages"));
  assert(insert, "nao houve INSERT em conversation_messages no V2");
  const gravado = JSON.parse(insert.corpo!);
  assertEquals(gravado.metadata.message_id, "msg-v2-1");
  assertEquals(gravado.metadata.version, "v2");
});

// ---------------------------------------------------------------------------
// 2. Campo obrigatorio ausente.
// ---------------------------------------------------------------------------

Deno.test("whatsapp-inbound: V1 sem from nem message devolve 422 apontando os dois", async () => {
  for (const query of QUERIES_V1) {
    assertEquals(await campos422(query, {}, `V1 corpo vazio em "${query}"`), ["from", "message"]);
  }
});

Deno.test("whatsapp-inbound: V2 sem message_id e timestamp devolve 422 apontando os dois", async () => {
  // Sao exatamente os dois campos que o V2 endurece (schema.ts:33-35).
  assertEquals(
    await campos422(QUERY_V2, VALIDO_V1, "V2 recebendo payload V1"),
    ["message_id", "timestamp"],
  );
});

Deno.test("whatsapp-inbound: from ausente devolve 422 nas duas versoes", async () => {
  const semFrom = { message: "oi", message_id: "m-1", timestamp: VALIDO_V2.timestamp };
  for (const query of [...QUERIES_V1, QUERY_V2]) {
    assertEquals(await campos422(query, semFrom, `sem from em "${query}"`), ["from"]);
  }
});

// ---------------------------------------------------------------------------
// 3. Tipo incorreto.
// ---------------------------------------------------------------------------

Deno.test("whatsapp-inbound: from de tipo errado devolve 422 nas duas versoes", async () => {
  for (const query of [...QUERIES_V1, QUERY_V2]) {
    for (const valor of [123, true, null, ["5511999999999"], { numero: "5511999999999" }]) {
      const contexto = `from=${JSON.stringify(valor)} em "${query}"`;
      assertEquals(await campos422(query, { ...VALIDO_V2, from: valor }, contexto), ["from"]);
    }
  }
});

Deno.test("whatsapp-inbound: message de tipo errado devolve 422 nas duas versoes", async () => {
  for (const query of [...QUERIES_V1, QUERY_V2]) {
    for (const valor of [42, false, ["oi"]]) {
      const contexto = `message=${JSON.stringify(valor)} em "${query}"`;
      assertEquals(await campos422(query, { ...VALIDO_V2, message: valor }, contexto), ["message"]);
    }
  }
});

Deno.test("whatsapp-inbound: V2 recusa message_id, timestamp, metadata e client_id de tipo errado", async () => {
  assertEquals(await campos422(QUERY_V2, { ...VALIDO_V2, message_id: 42 }, "message_id numero"), ["message_id"]);
  assertEquals(await campos422(QUERY_V2, { ...VALIDO_V2, timestamp: 1 }, "timestamp numero"), ["timestamp"]);
  assertEquals(await campos422(QUERY_V2, { ...VALIDO_V2, metadata: "texto" }, "metadata texto"), ["metadata"]);
  assertEquals(await campos422(QUERY_V2, { ...VALIDO_V2, client_id: "nao-uuid" }, "client_id nao-uuid"), ["client_id"]);
});

Deno.test("whatsapp-inbound: anexo com url invalida aponta o indice nas duas versoes", async () => {
  const anexos = [
    { url: "https://exemplo.invalid/a.png", type: "image" },
    { url: "nao-e-url", type: "image" },
  ];
  for (const query of [...QUERIES_V1, QUERY_V2]) {
    assertEquals(
      await campos422(query, { ...VALIDO_V2, attachments: anexos }, `anexo ruim em "${query}"`),
      ["attachments.1.url"],
    );
  }
});

// ---------------------------------------------------------------------------
// 4. Valor vazio ("" e "   ").
// ---------------------------------------------------------------------------

Deno.test("whatsapp-inbound: from vazio ou so com espacos devolve 422 nas duas versoes", async () => {
  // PHONE_REGEX (schema.ts:6) recusa os dois: o alfabeto do telefone vira filtro
  // PostgREST em index.ts:101-105, entao string em branco nao pode passar.
  for (const query of [...QUERIES_V1, QUERY_V2]) {
    for (const valor of ["", "   "]) {
      const contexto = `from=${JSON.stringify(valor)} em "${query}"`;
      assertEquals(await campos422(query, { ...VALIDO_V2, from: valor }, contexto), ["from"]);
    }
  }
});

Deno.test("whatsapp-inbound: message vazia devolve 422 nas duas versoes", async () => {
  for (const query of [...QUERIES_V1, QUERY_V2]) {
    assertEquals(await campos422(query, { ...VALIDO_V2, message: "" }, `message vazia em "${query}"`), ["message"]);
  }
});

Deno.test("whatsapp-inbound: V2 recusa message_id vazio", async () => {
  assertEquals(await campos422(QUERY_V2, { ...VALIDO_V2, message_id: "" }, "message_id vazio"), ["message_id"]);
});

Deno.test("whatsapp-inbound: estado atual - string so com espacos passa em message e message_id", async () => {
  // Estado atual, NAO desejo: `z.string().min(1)` (schema.ts:22 e :34) conta o
  // espaco como caractere, entao "   " e aceito onde "" e recusado. Fixado aqui
  // para que apertar isso seja uma mudanca consciente, e nao um efeito colateral.
  const resV1 = await chamar("", { ...VALIDO_V1, message: "   " });
  assertEquals(resV1.status, 200);
  assertEquals((await resV1.json()).success, true);

  const resV2 = await chamar(QUERY_V2, { ...VALIDO_V2, message_id: "   " });
  assertEquals(resV2.status, 200);
  assertEquals((await resV2.json()).version, "v2");
});

// ---------------------------------------------------------------------------
// 5. Corpo que nao e objeto -> fields[0].field === "_body".
// ---------------------------------------------------------------------------

Deno.test("whatsapp-inbound: corpo nao-objeto devolve 422 em _body nas duas versoes", async () => {
  for (const query of [...QUERIES_V1, QUERY_V2]) {
    for (const cru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
      const res = await chamar(query, cru);
      assertEquals(res.status, 422, `corpo ${cru} em "${query}" nao virou 422`);
      const body = await res.json();
      assertFormatoUnico(body, `corpo ${cru} em "${query}"`);
      assertEquals(body.fields[0].field, "_body", `corpo ${cru} em "${query}" nao apontou _body`);
    }
  }
});

// ---------------------------------------------------------------------------
// 6. Corpo que nem e JSON -> 400 INVALID_JSON.
// ---------------------------------------------------------------------------

Deno.test("whatsapp-inbound: corpo nao-JSON devolve 400 INVALID_JSON, nao 500", async () => {
  for (const query of [...QUERIES_V1, QUERY_V2]) {
    for (const cru of ["isto nao e json {", "{ from: 5511 }", ""]) {
      const res = await chamar(query, cru);
      assertEquals(res.status, 400, `corpo cru ${JSON.stringify(cru)} em "${query}" nao virou 400`);
      const body = await res.json();
      assertEquals(body.code, INVALID_JSON_CODE);
      assertEquals(body.message, INVALID_JSON_MESSAGE);
    }
  }
});

Deno.test("whatsapp-inbound: corpo ausente devolve 400 INVALID_JSON nas duas versoes", async () => {
  for (const query of [...QUERIES_V1, QUERY_V2]) {
    const res = await comBackendFalso(
      {},
      () => handler(new Request(URL_FN + query, { method: "POST", headers: { "x-signature": hmacHex("", SEGREDO) } })),
    );
    assertEquals(res.status, 400, `corpo ausente em "${query}" nao virou 400`);
    assertEquals((await res.json()).code, INVALID_JSON_CODE);
  }
});

// ---------------------------------------------------------------------------
// 7. Compatibilidade retroativa entre versoes.
// ---------------------------------------------------------------------------

Deno.test("whatsapp-inbound: payload V1 segue aceito quando o V2 nao e pedido", async () => {
  // Quem integrou no V1 nao manda `message_id` nem `timestamp`. Se o V2 virasse o
  // default (ou o `else` de index.ts:46-48 passasse a usar o schema estrito), todo
  // esse trafego comecaria a tomar 422 e o provedor descartaria os eventos.
  for (const query of QUERIES_V1) {
    const res = await chamar(query, VALIDO_V1);
    assertEquals(res.status, 200, `payload V1 recusado em "${query}"`);
    assertEquals((await res.json()).version, "v1");
  }
});

Deno.test("whatsapp-inbound: o V2 nao e exigido de quem manda V1 - os campos do V2 sao opcionais no V1", async () => {
  for (const query of QUERIES_V1) {
    // Nenhum dos tres campos que o V2 cobra derruba um envio V1.
    for (const corpo of [
      VALIDO_V1,
      { ...VALIDO_V1, message_id: "m-1" },
      { ...VALIDO_V1, timestamp: "qualquer-coisa-nao-ISO" },
    ]) {
      const res = await chamar(query, corpo);
      assertEquals(res.status, 200, `V1 recusou ${JSON.stringify(corpo)} em "${query}"`);
      await res.body?.cancel();
    }
  }
});

Deno.test("whatsapp-inbound: payload V2 enviado sem pedir V2 e aceito pelo V1", async () => {
  // Estado atual: `z.object` descarta chave desconhecida em vez de recusar, entao
  // `metadata`/`client_id` do V2 nao quebram o remetente que esqueceu o `?v=v2`.
  for (const query of QUERIES_V1) {
    const res = await chamar(query, { ...VALIDO_V2, metadata: { origem: "teste" } });
    assertEquals(res.status, 200, `payload V2 recusado no V1 em "${query}"`);
    assertEquals((await res.json()).version, "v1");
  }
});

Deno.test("whatsapp-inbound: o caminho contrario NAO e compativel - payload V1 sob ?v=v2 e 422", async () => {
  // Assimetria de proposito (schema.ts:32): quem pede o V2 aceita o contrato
  // estrito. Fixado para que ninguem "conserte" isso afrouxando o V2.
  assertEquals(
    await campos422(QUERY_V2, VALIDO_V1, "payload V1 sob ?v=v2"),
    ["message_id", "timestamp"],
  );
});

// ---------------------------------------------------------------------------
// 8. Estado atual do seletor de versao (nao e desejo: e o que a edge faz hoje).
// ---------------------------------------------------------------------------

Deno.test("whatsapp-inbound: estado atual - ?v=2 NAO liga o V2", async () => {
  // index.ts:25 ecoa o valor cru pedido e index.ts:44 compara `version === 'v2'`
  // LITERAL: `?v=2` cai no else (schema V1) e o "2" ainda e ecoado. Documentado
  // em _shared/contract.ts:162-168, que proibe normalizar `2` -> `v2` justamente
  // para nao passar a recusar com 422 payload que hoje responde 200.
  const res = await chamar("?v=2", VALIDO_V1);
  assertEquals(res.status, 200, "?v=2 com payload V1 deixou de responder 200");
  assertEquals((await res.json()).version, "2");
});

Deno.test("whatsapp-inbound: estado atual - versao desconhecida cai no V1 em silencio", async () => {
  // `?v=9`, `?v=V2` e `?v=` nao existem em CONTRACT_VERSIONS e nao viram 422 aqui:
  // 4xx em URL cadastrada no provedor DESCARTA o evento (contract.ts:151-156).
  for (const query of ["?v=9", "?v=V2", "?v="]) {
    const res = await chamar(query, VALIDO_V1);
    assertEquals(res.status, 200, `${query} nao respondeu 200`);
    const body = await res.json();
    assertEquals(body.success, true);
    // O valor cru volta no corpo (ou 'v1' quando a query vem vazia).
    assertEquals(body.version, query === "?v=" ? "v1" : query.slice(3));
  }
});
