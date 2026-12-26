// Transporte do webhook generico: exercita o HANDLER DE VERDADE
// (`../handler.ts`), nao so os schemas.
//
// Por que existe: `contrato.test.ts` cobre a matriz de validacao chamando os
// schemas direto, entao a FIACAO (que versao escolhe que schema, 422 de versao,
// 400 de JSON invalido, request_id no corpo) ficava com cobertura zero — fixar o
// schema em V1 ou apagar a validacao inteira deixava aquele arquivo verde.
//
// Nada aqui toca banco nem rede: o Supabase e falso (comBackendFalso) e a
// assinatura HMAC e calculada no teste com o mesmo segredo que o backend falso
// devolve em `webhook_secrets` — a verificacao de producao roda inteira.

import { assert, assertEquals, assertStringIncludes } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { createHmac } from "https://deno.land/std@0.177.0/node/crypto.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { crmActionFor, handler, providerDaInbox } from "../handler.ts";

/** Isola o ambiente: o valor semeado volta ao original no unload. */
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

const SEGREDO = "segredo-de-teste-do-webhook";
const URL_FN = "https://test.invalid/functions/v1/webhook-handler";
const REQUEST_ID = "req-teste-1";

const V1_MINIMO = { id: "evt_1", type: "contact.created" };
const SO_ID_E_TYPE = { id: "evt_v2", type: "deal.updated" };

/** Cenario padrao: segredo do HMAC + resposta da RPC da inbox. */
function cenario() {
  return {
    tabelas: { webhook_secrets: { body: { secret_key: SEGREDO } } },
    rpc: { webhook_inbox_receive: { body: [{ created: true, inbox_id: "ib-1" }] } },
  };
}

/** Request assinado com o mesmo segredo do backend falso (HMAC de producao roda). */
function assinado(corpo: string, opcoes: { query?: string; headers?: Record<string, string> } = {}): Request {
  const assinatura = createHmac("sha256", SEGREDO).update(corpo).digest("hex");
  return new Request(`${URL_FN}${opcoes.query ?? ""}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-webhook-signature": assinatura,
      "x-request-id": REQUEST_ID,
      ...(opcoes.headers ?? {}),
    },
    body: corpo,
  });
}

type Chamada = { metodo: string; url: string; corpo: string | null };

/** Roda o handler com backend falso e devolve resposta + chamadas registradas. */
async function chamar(
  corpo: unknown,
  opcoes: { query?: string; headers?: Record<string, string> } = {},
): Promise<{ res: Response; registro: Chamada[] }> {
  const cru = typeof corpo === "string" ? corpo : JSON.stringify(corpo);
  let registro: Chamada[] = [];
  const res = await comBackendFalso(cenario(), async (reg) => {
    registro = reg;
    return await handler(assinado(cru, opcoes));
  });
  return { res, registro };
}

const camposDe = (corpo: { fields?: Array<{ field: string }> }) => (corpo.fields ?? []).map((f) => f.field);

// ─── 1. Sem ?v=: cai no v1 e o corpo V1 minimo e aceito ───────────────────

Deno.test("handler: sem ?v= e corpo V1 valido nao cai em 422 (grava na inbox)", async () => {
  const { res, registro } = await chamar(V1_MINIMO);
  assert(res.status !== 422, `payload V1 valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.success, true);
  assertEquals(corpo.version, "v1");
  assertEquals(corpo.duplicate, false);
  assertEquals(corpo.request_id, REQUEST_ID);
  // A RPC da inbox foi mesmo chamada, com o provider 'generic' (source ausente no V1).
  const rpc = registro.find((r) => r.url.includes("/rpc/webhook_inbox_receive"));
  assert(rpc, "a RPC webhook_inbox_receive deveria ter sido chamada");
  const args = JSON.parse(rpc!.corpo ?? "{}");
  assertEquals(args.p_provider, "generic");
  assertEquals(args.p_event_id, "evt_1");
  assertEquals(args.p_crm_action, "crm_sync_contact");
});

// ─── 2. ?v=v2 com corpo que so tem id+type ────────────────────────────────

Deno.test("handler: ?v=v2 com corpo so de id+type devolve 422 apontando source/timestamp/data", async () => {
  const { res, registro } = await chamar(SO_ID_E_TYPE, { query: "?v=v2" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertEquals(corpo.code, VALIDATION_ERROR_CODE);
  assertEquals(corpo.message, VALIDATION_ERROR_MESSAGE);
  const campos = camposDe(corpo);
  for (const esperado of ["source", "timestamp", "data"]) {
    assert(campos.includes(esperado), `fields deveria conter '${esperado}': ${JSON.stringify(campos)}`);
  }
  assertEquals(corpo.request_id, REQUEST_ID);
  assert(
    !registro.some((r) => r.url.includes("/rpc/webhook_inbox_receive")),
    "payload recusado nao pode chegar na inbox",
  );
});

Deno.test("handler: ?v=v2 com corpo V2 completo e aceito e grava o source como provider", async () => {
  const { res, registro } = await chamar({
    id: "evt_v2_ok",
    type: "deal.updated",
    source: "crm-externo",
    timestamp: "2026-12-25T10:00:00.000Z",
    data: { deal_id: "d-1" },
  }, { query: "?v=v2" });
  assertEquals(res.status, 200);
  assertEquals((await res.json()).version, "v2");
  const rpc = registro.find((r) => r.url.includes("/rpc/webhook_inbox_receive"));
  assertEquals(JSON.parse(rpc!.corpo ?? "{}").p_provider, "crm-externo");
});

// ─── 2b. V1 invalido tambem precisa de 422 PELO HANDLER ───────────────────
// V1 e a unica versao que algum provedor usa hoje: sem este teste, apagar o
// `if (!parsed.ok)` do handler so quebrava os casos de V2.

Deno.test("handler: corpo V1 invalido (sem type) devolve 422 e nao grava na inbox", async () => {
  const { res, registro } = await chamar({ id: "evt_sem_tipo" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertEquals(corpo.code, VALIDATION_ERROR_CODE);
  assertEquals(corpo.message, VALIDATION_ERROR_MESSAGE);
  assert(camposDe(corpo).includes("type"), `fields deveria apontar 'type': ${JSON.stringify(corpo.fields)}`);
  assertEquals(corpo.request_id, REQUEST_ID);
  assert(
    !registro.some((r) => r.url.includes("/rpc/webhook_inbox_receive")),
    "payload V1 recusado nao pode chegar na inbox",
  );
});

Deno.test("handler: corpo V1 com latency_ms Infinity devolve 422 (regra numerica finita)", async () => {
  const { res } = await chamar({ ...V1_MINIMO, latency_ms: "Infinity" });
  assertEquals(res.status, 422);
  assertEquals((await res.json()).code, VALIDATION_ERROR_CODE);
});

Deno.test("handler: corpo que e JSON mas nao e objeto devolve 422 em _body", async () => {
  const { res } = await chamar("[1,2,3]");
  assertEquals(res.status, 422);
  assertEquals(camposDe(await res.json()), ["_body"]);
});

// ─── 3. Versao desconhecida na QUERY: cai no v1, nao descarta o evento ────

Deno.test("handler: ?v=1.0 (desconhecida na query) NAO e 422 — cai no v1 e avisa no log", async () => {
  const avisos: unknown[][] = [];
  const warnOriginal = console.warn;
  console.warn = (...args: unknown[]) => void avisos.push(args);
  try {
    // `2` e `V2` entram de proposito: normalizar para v2 ligaria o schema estrito
    // e recusaria com 422 o payload que hoje responde 200 (ver contract.ts).
    for (const pedida of ["1.0", "2.0", "abc", "2", "V2"]) {
      const { res, registro } = await chamar(V1_MINIMO, { query: `?v=${pedida}` });
      assert(res.status !== 422, `?v=${pedida} virou 422 e o evento seria descartado`);
      assertEquals(res.status, 200);
      assertEquals((await res.json()).version, "v1");
      assert(
        registro.some((r) => r.url.includes("/rpc/webhook_inbox_receive")),
        `?v=${pedida} nao gravou o evento na inbox`,
      );
    }
  } finally {
    console.warn = warnOriginal;
  }
  assertEquals(avisos.length, 5, "cada versao desconhecida na query precisa de um aviso no log");
  const primeiro = avisos[0].map(String).join(" ");
  assertStringIncludes(primeiro, REQUEST_ID);
  assertStringIncludes(primeiro, "1.0");
});

// ─── 4. Versao desconhecida no HEADER: segue 422 ──────────────────────────

Deno.test("handler: header x-contract-version desconhecido devolve 422 em _version", async () => {
  const { res, registro } = await chamar(V1_MINIMO, { headers: { "x-contract-version": "v9" } });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertEquals(corpo.code, VALIDATION_ERROR_CODE);
  assertEquals(camposDe(corpo), ["_version"]);
  assertStringIncludes(corpo.fields[0].message, "v9");
  assertEquals(corpo.request_id, REQUEST_ID);
  assert(
    !registro.some((r) => r.url.includes("/rpc/webhook_inbox_receive")),
    "versao recusada nao pode chegar na inbox",
  );
});

Deno.test("handler: header x-contract-version v2 escolhe o schema V2", async () => {
  const { res } = await chamar(SO_ID_E_TYPE, { headers: { "x-contract-version": "v2" } });
  assertEquals(res.status, 422);
  const campos = camposDe(await res.json());
  assert(campos.includes("source"), `o header deveria ter ligado o V2: ${JSON.stringify(campos)}`);
});

Deno.test("handler: ?v= vazio nao engole o header x-contract-version", async () => {
  const { res } = await chamar(SO_ID_E_TYPE, { query: "?v=", headers: { "x-contract-version": "v2" } });
  assertEquals(res.status, 422);
  const campos = camposDe(await res.json());
  assert(campos.includes("source"), `?v= vazio deveria cair no header: ${JSON.stringify(campos)}`);
});

// ─── 5. Corpo que nem e JSON ──────────────────────────────────────────────

Deno.test("handler: corpo nao-JSON devolve 400 INVALID_JSON com request_id no corpo", async () => {
  const { res, registro } = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
  assertEquals(corpo.request_id, REQUEST_ID);
  assertEquals(res.headers.get("x-request-id"), REQUEST_ID);
  assert(
    !registro.some((r) => r.url.includes("/rpc/webhook_inbox_receive")),
    "corpo invalido nao pode chegar na inbox",
  );
});

// ─── 6. Assinatura: a verificacao de producao continua de pe ──────────────

Deno.test("handler: assinatura errada devolve 401 e nao grava nada na inbox", async () => {
  const { res, registro } = await comBackendFalso(cenario(), async (reg) => {
    const r = await handler(new Request(URL_FN, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-webhook-signature": "assinatura-errada" },
      body: JSON.stringify(V1_MINIMO),
    }));
    return { res: r, registro: reg };
  });
  assertEquals(res.status, 401);
  assert(
    !registro.some((r) => r.url.includes("/rpc/webhook_inbox_receive")),
    "assinatura invalida nao pode chegar na inbox",
  );
});

// ─── 7. Chave de idempotencia: comportamento ATUAL do provider (risco aberto) ──

Deno.test("providerDaInbox: documenta o provider de hoje (risco de chave do V2)", () => {
  // V1 sem source -> 'generic'. V2 obriga source -> provider diferente para o MESMO
  // event_id: a chave (provider, event_id) nao casa e o evento reentregue viraria
  // linha nova. Ver o bloco de risco em ../schema.ts.
  assertEquals(providerDaInbox({}), "generic");
  assertEquals(providerDaInbox({ source: undefined }), "generic");
  assertEquals(providerDaInbox({ source: "crm-externo" }), "crm-externo");
  assert(
    providerDaInbox({}) !== providerDaInbox({ source: "crm-externo" }),
    "o mesmo event_id gravaria sob providers diferentes entre v1 e v2",
  );
});

Deno.test("crmActionFor: mapeia os tipos conhecidos e devolve null no resto", () => {
  assertEquals(crmActionFor("contact.created"), "crm_sync_contact");
  assertEquals(crmActionFor("deal.stage_changed"), "crm_sync_deal");
  assertEquals(crmActionFor("call.completed"), "crm_sync_call");
  assertEquals(crmActionFor("tipo.que.ninguem.mapeou"), null);
});
