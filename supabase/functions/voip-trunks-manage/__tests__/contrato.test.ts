// Contrato de corpo da edge voip-trunks-manage.
//
// O 422 do formato unico ja vem de `validateBody` (`_shared/validator.ts:99-118`);
// o que faltava era a matriz de casos exercitando o HANDLER — so o schema deixaria
// passar a fiacao errada (validacao removida, ou 422 trocado por outro formato).
//
// Achado desta cobertura: em `VoipTrunksManageBodySchema`
// (`_shared/numeric-body-schemas.ts:71-89`) TODOS os campos sao `.optional()` e
// nenhuma string tem `.min(1)`. Logo nao existe "campo obrigatorio ausente" nem
// "valor vazio" no contrato: `{}` passa pela validacao e so e recusado depois, pelo
// roteador de acao (`handler.ts` final: `400 { error: "Ação inválida" }`). Os testes
// abaixo fixam esse comportamento real, e separam esse 400 do 400 INVALID_JSON, em
// vez de inventar um 422 que a edge nao da.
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
import { VoipTrunksManageBodySchema } from "../../_shared/numeric-body-schemas.ts";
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

// `handler.ts:25-26` le as duas com `!` antes da validacao de corpo.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/voip-trunks-manage";
const TRONCOS = [
  { id: "t-1", name: "Tronco A", provider: "generic", priority: 200 },
  { id: "t-2", name: "Tronco B", provider: "generic", priority: 100 },
];

// Antes da validacao a edge exige Bearer, usuario e papel admin (handler.ts:18-48):
// sem o `is_admin_user` verdadeiro o teste pararia em 403 e nenhum 422 seria visto.
const CENARIO = {
  rpc: { is_admin_user: { body: true } },
  tabelas: { voip_trunks: { body: TRONCOS } },
};

function post(corpo: unknown, comAuth = true): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(comAuth ? { Authorization: "Bearer jwt-de-teste" } : {}),
    },
    ...(corpo === undefined
      ? {}
      : { body: typeof corpo === "string" ? corpo : JSON.stringify(corpo) }),
  });
}

/** Roda o handler como admin, com Supabase falso. */
function chamar(corpo: unknown, comAuth?: boolean): Promise<Response> {
  return comBackendFalso(CENARIO, () => handler(post(corpo, comAuth)) as Promise<Response>);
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

// 0. A ordem das checagens nao pode inverter: auth e papel vem antes da validacao.
Deno.test("voip-trunks-manage: sem Authorization o corpo invalido ainda devolve 401, nao 422", async () => {
  const res = await chamar({ action: 42 }, false);
  assertEquals(res.status, 401);
  assertEquals((await res.json()).code, "UNAUTHORIZED");
});

Deno.test("voip-trunks-manage: sem papel admin o corpo invalido ainda devolve 403, nao 422", async () => {
  const res = await comBackendFalso(
    // is_admin_user falso e `user_roles` vazio -> 403 (handler.ts:41-47).
    { rpc: { is_admin_user: { body: false } }, tabelas: { user_roles: { body: null } } },
    () => handler(post({ action: 42 })) as Promise<Response>,
  );
  assertEquals(res.status, 403);
  assertEquals((await res.json()).code, "FORBIDDEN");
});

// 1. Payload valido.
Deno.test("voip-trunks-manage: payload valido passa no schema", () => {
  const r = VoipTrunksManageBodySchema.safeParse({
    action: "update",
    id: "t-1",
    version: 3,
    name: "Tronco A",
    max_channels: 10,
    priority: 100,
    is_active: true,
  });
  assertEquals(r.success, true);
  if (r.success) {
    assertEquals(r.data.version, 3);
    assertEquals(r.data.max_channels, 10);
    assertEquals(r.data.is_active, true);
  }
});

Deno.test("voip-trunks-manage (handler): action list responde 200 com os troncos", async () => {
  const res = await chamar({ action: "list" });
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.trunks.length, 2);
  assertEquals(corpo.trunks[0].id, "t-1");
});

// 2. "Campo obrigatorio ausente" NAO EXISTE neste schema: todos sao `.optional()`.
//    O corpo vazio passa pela validacao e morre no roteador de acao — 400, mas com
//    corpo diferente do INVALID_JSON. Trocar um pelo outro quebra este teste.
Deno.test("voip-trunks-manage: corpo vazio passa a validacao e cai em 400 Acao invalida", async () => {
  const res = await chamar({});
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.error, "Ação inválida");
  assertEquals(corpo.code, undefined);
  assertEquals(VoipTrunksManageBodySchema.safeParse({}).success, true);
});

// 3. Tipo incorreto.
Deno.test("voip-trunks-manage: tipos errados viram 422 nos campos certos", async () => {
  const res = await chamar({ action: 42, id: ["t-1"], is_primary: "sim", version: "3" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["action", "id", "is_primary", "version"]);
});

Deno.test("voip-trunks-manage: null em campo opcional vira 422 (optional nao e nullable)", async () => {
  const res = await chamar({ action: "list", notes: null });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["notes"]);
});

// 4. Valor vazio: aceito de proposito — as strings nao tem `.min(1)`.
Deno.test("voip-trunks-manage: string vazia e so-espacos seguem aceitas (sem min(1))", async () => {
  for (const name of ["", "   "]) {
    const res = await chamar({ action: "list", name, sip_server: name });
    assertEquals(res.status, 200, `name ${JSON.stringify(name)} nao respondeu 200`);
    assertEquals((await res.json()).trunks.length, 2);
  }
});

// 5. Valor fora do limite numerico e de tamanho.
Deno.test("voip-trunks-manage: version negativa ou fracionada vira 422", async () => {
  for (const version of [-1, 1.5]) {
    const res = await chamar({ action: "update", id: "t-1", version });
    assertEquals(res.status, 422, `version ${version} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(campos(corpo), ["version"]);
  }
});

Deno.test("voip-trunks-manage: max_channels e priority acima do teto viram 422", async () => {
  const res = await chamar({ action: "create", max_channels: 10_001, priority: 100_001 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["max_channels", "priority"]);
});

Deno.test("voip-trunks-manage: action acima de 30 caracteres vira 422", async () => {
  const res = await chamar({ action: "l".repeat(31) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["action"]);
});

Deno.test("voip-trunks-manage: notes e sip_password acima do limite viram 422", async () => {
  const res = await chamar({
    action: "create",
    notes: "n".repeat(2_001),
    sip_password: "p".repeat(513),
  });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["notes", "sip_password"]);
});

Deno.test("voip-trunks-manage: version 0 e max_channels no teto exato passam", async () => {
  // Fronteira do `nonNegativeInt().max(10_000)`: nao pode virar 422 por engano.
  const r = VoipTrunksManageBodySchema.safeParse({ action: "list", version: 0, max_channels: 10_000 });
  assertEquals(r.success, true);
  const res = await chamar({ action: "list", version: 0, max_channels: 10_000 });
  assertEquals(res.status, 200);
  assertEquals((await res.json()).trunks.length, 2);
});

// 6. Corpo que nao e objeto.
Deno.test("voip-trunks-manage: corpo nao-objeto vira 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 7. Corpo que nem e JSON.
Deno.test("voip-trunks-manage: corpo nao-JSON vira 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("voip-trunks-manage: corpo ausente vira 400 INVALID_JSON", async () => {
  const res = await chamar(undefined);
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
