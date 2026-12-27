// Contrato de corpo da edge voip-failover-notifier.
//
// O 422 do formato unico ja vem de `validateBody` (`_shared/validator.ts:99-118`);
// o que faltava era a matriz de casos exercitando o HANDLER — so o schema deixaria
// passar a fiacao errada (validacao removida, ou 422 trocado pelo 400 antigo).
//
// Achado desta cobertura: em `VoipFailoverNotifierBodySchema`
// (`_shared/numeric-body-schemas.ts:55-59`) os TRES campos sao `.optional()` e
// nenhuma string tem `.min(1)`. Logo nao existe "campo obrigatorio ausente" nem
// "valor vazio" para esta edge: `{}`, `""` e `"   "` passam pela validacao. Os
// testes abaixo fixam esse comportamento real em vez de inventar um 422 que a edge
// nao da.
//
// Nada toca banco nem rede: o Supabase e falso (comBackendFalso) e o handler vem de
// `handler.ts` (o `index.ts` so chama `serve`).

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { VoipFailoverNotifierBodySchema } from "../../_shared/numeric-body-schemas.ts";
import { handler } from "../handler.ts";

/** Isola o ambiente: o valor semeado volta ao original no unload. */
function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

// `handler.ts:15-16` le as duas com `!` antes de qualquer validacao.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");
// A autorizacao roda ANTES da validacao de corpo (handler.ts:23-31): sem este token
// a resposta seria 401 e nenhum 422 seria exercitado.
const TOKEN_CRON = "token-de-cron-de-teste";
semear("FAILOVER_NOTIFY_TOKEN", TOKEN_CRON);

const URL_FN = "https://test.invalid/functions/v1/voip-failover-notifier";
const VALIDO = {
  failed_trunk_id: "tronco-principal",
  backup_trunk_id: "tronco-reserva",
  reason: "sem registro SIP ha 3 minutos",
};

const CENARIO = {
  tabelas: {
    voip_trunks: { body: { name: "Tronco A" } },
    agent_trunk_assignments: { body: [{ agent_id: "agente-1" }, { agent_id: "agente-2" }] },
  },
};

function post(corpo: unknown, auth = `Bearer ${TOKEN_CRON}`): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: auth },
    ...(corpo === undefined
      ? {}
      : { body: typeof corpo === "string" ? corpo : JSON.stringify(corpo) }),
  });
}

/** Roda o handler autorizado pelo token de cron, com Supabase falso. */
function chamar(corpo: unknown, auth?: string): Promise<Response> {
  return comBackendFalso(CENARIO, () => handler(post(corpo, auth)) as Promise<Response>);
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

const campos = (corpo: { fields: { field: string }[] }) => corpo.fields.map((f) => f.field).sort();

// 0. A ordem das checagens nao pode inverter: auth vem antes da validacao.
Deno.test("voip-failover-notifier: sem token o corpo invalido ainda devolve 401, nao 422", async () => {
  const res = await chamar({ failed_trunk_id: 42 }, "Bearer token-errado");
  assertEquals(res.status, 401);
  assertEquals((await res.json()).code, "UNAUTHORIZED");
});

// 1. Payload valido.
Deno.test("voip-failover-notifier: payload valido passa no schema", () => {
  const r = VoipFailoverNotifierBodySchema.safeParse(VALIDO);
  assertEquals(r.success, true);
  if (r.success) {
    assertEquals(r.data.failed_trunk_id, "tronco-principal");
    assertEquals(r.data.backup_trunk_id, "tronco-reserva");
    assertEquals(r.data.reason, "sem registro SIP ha 3 minutos");
  }
});

Deno.test("voip-failover-notifier (handler): payload valido responde 200 e notifica os agentes", async () => {
  const res = await chamar(VALIDO);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.success, true);
  // Dois agentes vem de `agent_trunk_assignments` no cenario falso (handler.ts:44-49).
  assertEquals(corpo.notified_count, 2);
});

// 2. "Campo obrigatorio ausente" NAO EXISTE neste schema: os tres sao `.optional()`
//    (_shared/numeric-body-schemas.ts:56-58). O corpo vazio chega ao handler.
Deno.test("voip-failover-notifier: corpo vazio passa pela validacao e responde 200", async () => {
  const res = await chamar({});
  assertEquals(res.status, 200);
  assertEquals((await res.json()).success, true);
  assertEquals(VoipFailoverNotifierBodySchema.safeParse({}).success, true);
});

// 3. Tipo incorreto.
Deno.test("voip-failover-notifier: tipos errados viram 422 nos tres campos", async () => {
  const res = await chamar({ failed_trunk_id: 42, backup_trunk_id: ["a"], reason: true });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["backup_trunk_id", "failed_trunk_id", "reason"]);
});

Deno.test("voip-failover-notifier: null em campo opcional vira 422 (optional nao e nullable)", async () => {
  const res = await chamar({ ...VALIDO, reason: null });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["reason"]);
});

// 4. Valor vazio: aceito de proposito — as strings nao tem `.min(1)`.
Deno.test("voip-failover-notifier: string vazia e so-espacos seguem aceitas (sem min(1))", async () => {
  for (const reason of ["", "   "]) {
    const res = await chamar({ ...VALIDO, reason });
    assertEquals(res.status, 200, `reason ${JSON.stringify(reason)} nao respondeu 200`);
    assertEquals((await res.json()).success, true);
  }
});

// 5. Valor fora do limite de tamanho.
Deno.test("voip-failover-notifier: id acima de 100 caracteres vira 422", async () => {
  const res = await chamar({ ...VALIDO, failed_trunk_id: "x".repeat(101) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["failed_trunk_id"]);
});

Deno.test("voip-failover-notifier: reason acima de 500 caracteres vira 422", async () => {
  const res = await chamar({ ...VALIDO, reason: "y".repeat(501) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["reason"]);
});

Deno.test("voip-failover-notifier: id no limite exato de 100 caracteres passa", async () => {
  const res = await chamar({ ...VALIDO, failed_trunk_id: "x".repeat(100) });
  assertEquals(res.status, 200);
  assertEquals((await res.json()).success, true);
});

// 6. Corpo que nao e objeto.
Deno.test("voip-failover-notifier: corpo nao-objeto vira 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 7. Corpo que nem e JSON.
Deno.test("voip-failover-notifier: corpo nao-JSON vira 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("voip-failover-notifier: corpo ausente vira 400 INVALID_JSON", async () => {
  const res = await chamar(undefined);
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
