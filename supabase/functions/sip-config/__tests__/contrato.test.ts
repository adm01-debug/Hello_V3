// Contrato de corpo da edge sip-config.
//
// A validacao acontece em handler.ts (`validateBody` com `SipConfigBodySchema`,
// de `_shared/numeric-body-schemas.ts:67`), DEPOIS do 401 de Authorization e do
// 401 de sessao. Por isso todo teste manda Authorization — sem isso o 422 nunca
// seria exercitado. A ordem das checagens da edge nao muda aqui.
//
// O corpo da edge foi movido de `index.ts` para `handler.ts` nesta etapa (o
// `serve()` do std no topo do modulo subiria uma porta se o teste importasse
// `index.ts`); nenhuma linha de logica mudou.
//
// ATENCAO ao desenho do schema: o UNICO campo e `action`, e ele e `.optional()`
// (numeric-body-schemas.ts:68). Entao nesta edge NAO existe "campo obrigatorio
// ausente" nem enum: `{}` e payload valido (`action` cai no default `'check'`) e
// qualquer string de ate 30 caracteres passa, inclusive "" e "   ". O que resta
// de falha de corpo e: tipo errado, string longa demais, corpo nao-objeto e
// corpo nao-JSON — e e isso que este arquivo cobra.
//
// Nada toca banco nem rede: `comBackendFalso` troca o `fetch` global.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { SipConfigBodySchema } from "../../_shared/numeric-body-schemas.ts";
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

// handler.ts le as tres com `!`; sem elas o createClient estoura e o catch
// generico devolveria 500 em vez do 422.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/sip-config";

// Agente com um trunk ativo e saudavel: o payload valido chega ao 200 com
// `source: 'trunk'`, que so existe depois da validacao.
const CENARIO = {
  tabelas: {
    user_profiles: { body: { agent_id: "ag-1" } },
    agent_trunk_assignments: {
      body: [{
        trunk_id: "tr-1",
        is_primary: true,
        voip_trunks: {
          id: "tr-1",
          name: "Trunk Teste",
          sip_server: "sip.test.invalid",
          sip_username: "ramal-1",
          vault_secret_name: null,
          sip_realm: null,
          transport: "wss",
          is_active: true,
          last_health_status: "online",
        },
      }],
    },
  },
};

function chamar(body?: unknown): Promise<Response> {
  const req = new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
  });
  return comBackendFalso(CENARIO, () => handler(req));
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
Deno.test("sip-config: payload valido passa no schema", () => {
  const r = SipConfigBodySchema.safeParse({ action: "check" });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.action, "check");
});

Deno.test("sip-config (handler): action check responde 200 com o trunk do agente", async () => {
  const res = await chamar({ action: "check" });
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.configured, true);
  assertEquals(corpo.source, "trunk");
  assertEquals(corpo.trunk_id, "tr-1");
  // `check` nao devolve credencial (handler.ts: so o ramo nao-check resolve a senha).
  assertEquals(corpo.password, undefined);
});

// E381: a senha do tronco nao pode sair no corpo da resposta.
//
// O cenario de CENARIO nao tem senha no Vault. Estes dois casos usam um tronco com
// `vault_secret_name` e o RPC do Vault respondendo uma senha, que e o caminho que
// antes devolvia `password` em claro para quem tivesse aberto o painel.
const CENARIO_COM_SENHA = {
  ...CENARIO,
  tabelas: {
    ...CENARIO.tabelas,
    agent_trunk_assignments: {
      body: [{
        trunk_id: "tr-1",
        is_primary: true,
        voip_trunks: {
          id: "tr-1",
          name: "Trunk Teste",
          sip_server: "sip.test.invalid",
          sip_username: "ramal-1",
          vault_secret_name: "sip_trunk_tr-1",
          sip_realm: null,
          transport: "wss",
          is_active: true,
          last_health_status: "online",
        },
      }],
    },
  },
  rpc: { voip_trunk_secret_read: { body: "senha-secreta-do-tronco" } },
};

function chamarComSenha(body?: unknown): Promise<Response> {
  const req = new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return comBackendFalso(CENARIO_COM_SENHA, () => handler(req));
}

Deno.test("sip-config (handler): a senha do Vault nao vai no corpo e a linha e registravel", async () => {
  const res = await chamarComSenha({ action: "connect" });
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.password, undefined, "a senha do tronco vazou no corpo da resposta");
  assertEquals(JSON.stringify(corpo).includes("senha-secreta-do-tronco"), false, "a senha aparece em algum campo");
  assertEquals(corpo.connectable, true);
  assertEquals(corpo.has_password, true);
  assertEquals(corpo.credential_source, "vault");
  assertEquals(corpo.source, "trunk");
});

Deno.test("sip-config (handler): tronco sem credencial no Vault nao e registravel", async () => {
  const res = await chamar({ action: "connect" });
  const corpo = await res.json();
  assertEquals(corpo.password, undefined);
  assertEquals(corpo.connectable, false);
});

// 2. Nao ha campo obrigatorio: `{}` e payload valido de ponta a ponta.
Deno.test("sip-config: schema nao tem campo obrigatorio (o unico campo e optional)", () => {
  // numeric-body-schemas.ts:67-69 — `{}` e payload valido PARA O SCHEMA.
  assertEquals(SipConfigBodySchema.safeParse({}).success, true);
});

Deno.test("sip-config (handler): corpo vazio nao e 422 — cai no default action='check'", async () => {
  const res = await chamar({});
  assert(res.status !== 422, `corpo vazio virou 422: ${res.status}`);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.source, "trunk");
  assertEquals(corpo.password, undefined);
});

// 3. Tipo incorreto.
Deno.test("sip-config (handler): action de tipo errado devolve 422", async () => {
  for (const valor of [42, true, [], { action: "check" }, 0, false]) {
    const res = await chamar({ action: valor });
    assertEquals(res.status, 422, `action ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["action"]);
  }
});

// 4. Valor vazio: aceito pelo schema. Fixado aqui porque o efeito no handler
// NAO e o mesmo de ausente — o default so vale para `undefined`.
Deno.test("sip-config (handler): action vazia nao e 422 e NAO cai no default check", async () => {
  const res = await chamar({ action: "" });
  assert(res.status !== 422, `action "" virou 422: ${res.status}`);
  assertEquals(res.status, 200);
  // "" !== 'check', entao o handler segue pelo ramo que resolve a credencial.
  assertEquals((await res.json()).connectable, false);
});

Deno.test("sip-config (handler): action so com espacos tambem nao e 422", async () => {
  const res = await chamar({ action: "   " });
  assert(res.status !== 422, `action "   " virou 422: ${res.status}`);
  assertEquals(res.status, 200);
});

// 5. Valor acima do limite do schema.
Deno.test("sip-config (handler): action acima de 30 caracteres devolve 422", async () => {
  const res = await chamar({ action: "x".repeat(31) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "action");
});

Deno.test("sip-config (handler): action com exatamente 30 caracteres passa", async () => {
  const res = await chamar({ action: "x".repeat(30) });
  assert(res.status !== 422, `action de 30 chars virou 422: ${res.status}`);
  assertEquals(res.status, 200);
});

// 6. Corpo que nao e objeto.
Deno.test("sip-config (handler): corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 7. Corpo que nem e JSON.
Deno.test("sip-config (handler): corpo nao-JSON devolve 400 INVALID_JSON, nao 500", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("sip-config (handler): corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await chamar();
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
