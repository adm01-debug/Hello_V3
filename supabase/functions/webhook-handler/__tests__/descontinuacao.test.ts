// Compatibilidade retroativa de uma versao DESCONTINUADA no webhook generico.
//
// O ponto do pedido: anunciar a descontinuacao NAO pode recusar nada. Com `v1`
// marcada no registro de `_shared/contract.ts`, quem ainda manda v1 tem de receber
// exatamente o mesmo status e o mesmo corpo de antes — a unica diferenca permitida
// sao os cabecalhos de aviso (`Deprecation`, `Sunset`, `Link`). Cada teste mede as
// DUAS respostas (sem e com a marcacao) e compara campo a campo, em vez de supor.
//
// Nada toca banco nem rede: Supabase falso (`comBackendFalso`) e HMAC calculado no
// teste com o mesmo segredo que o backend falso devolve, entao a verificacao de
// assinatura de producao roda inteira.

import { assert, assertEquals, assertFalse } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { createHmac } from "https://deno.land/std@0.177.0/node/crypto.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  type ContractVersion,
  DESCONTINUACOES,
  INVALID_JSON_CODE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
  versaoEncerrada,
} from "../../_shared/contract.ts";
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

semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");

const SEGREDO = "segredo-de-teste-do-webhook";
const URL_FN = "https://test.invalid/functions/v1/webhook-handler";
const REQUEST_ID = "req-descontinuacao-1";

const DESDE = "2026-02-01T00:00:00Z";
const SUNSET_FUTURO = "2027-09-30T00:00:00Z";
const SUNSET_PASSADO = "2026-03-01T00:00:00Z";

// `Deprecation` e structured field Date (RFC 9745): `@<epoch>`, nao data HTTP.
const DESDE_EPOCH = "@1769904000";
const SUNSET_FUTURO_HTTP = "Thu, 30 Sep 2027 00:00:00 GMT";
const SUNSET_PASSADO_HTTP = "Sun, 01 Mar 2026 00:00:00 GMT";
const LINK_V2 = '<?v=v2>; rel="successor-version"';

/** Payload minimo valido no v1 (so `id` e `type` sao obrigatorios). */
const V1_MINIMO = { id: "evt_desc_1", type: "contact.created" };
/** Payload valido no v2 (v1 + source, timestamp ISO e data). */
const V2_VALIDO = {
  id: "evt_desc_2",
  type: "deal.updated",
  source: "crm-externo",
  timestamp: "2026-12-26T00:00:00.000Z",
  data: { deal_id: "d-1" },
};
/** Payload invalido ate no v1: `type` ausente (schema.ts:41 -> WebhookEventSchema). */
const V1_INVALIDO = { id: "evt_desc_3" };

function cenario() {
  return {
    tabelas: { webhook_secrets: { body: { secret_key: SEGREDO } } },
    rpc: { webhook_inbox_receive: { body: [{ created: true, inbox_id: "ib-desc-1" }] } },
  };
}

function assinado(corpo: string, query = ""): Request {
  const assinatura = createHmac("sha256", SEGREDO).update(corpo).digest("hex");
  return new Request(`${URL_FN}${query}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-webhook-signature": assinatura,
      "x-request-id": REQUEST_ID,
    },
    body: corpo,
  });
}

type Resposta = { status: number; corpo: string; headers: Record<string, string | null> };

/** Status, corpo cru e os tres cabecalhos de aviso de uma chamada ao handler. */
async function chamar(corpo: unknown, query = ""): Promise<Resposta> {
  const cru = typeof corpo === "string" ? corpo : JSON.stringify(corpo);
  const res = await comBackendFalso(cenario(), () => handler(assinado(cru, query)));
  return {
    status: res.status,
    corpo: await res.text(),
    headers: {
      Deprecation: res.headers.get("Deprecation"),
      Sunset: res.headers.get("Sunset"),
      Link: res.headers.get("Link"),
    },
  };
}

/**
 * Marca `version` como descontinuada so durante `corpo`. O `finally` apaga a chave
 * mesmo se `corpo` lancar: o registro e global ao processo e vazaria para os outros
 * arquivos da suite. `delete` e nao `clear` para nao apagar chave de terceiro.
 */
async function comDescontinuada(
  version: ContractVersion,
  sunset: string,
  corpo: () => Promise<void>,
) {
  DESCONTINUACOES.set(version, { desde: DESDE, sunset, sucessora: "v2" });
  try {
    await corpo();
  } finally {
    DESCONTINUACOES.delete(version);
  }
}

/** Nenhum dos tres cabecalhos saiu. */
function semAviso(r: Resposta, contexto: string) {
  assertEquals(r.headers.Deprecation, null, `Deprecation vazou em ${contexto}`);
  assertEquals(r.headers.Sunset, null, `Sunset vazou em ${contexto}`);
  assertEquals(r.headers.Link, null, `Link vazou em ${contexto}`);
}

/** Os tres cabecalhos sairam, com os valores exatos do registro. */
function comAviso(r: Resposta, sunsetHttp: string, contexto: string) {
  assertEquals(r.headers.Deprecation, DESDE_EPOCH, `Deprecation errado em ${contexto}`);
  assertEquals(r.headers.Sunset, sunsetHttp, `Sunset errado em ${contexto}`);
  assertEquals(r.headers.Link, LINK_V2, `Link errado em ${contexto}`);
}

/** Mesmo status e mesmo corpo, campo a campo e depois o objeto inteiro. */
function mesmaResposta(sem: Resposta, com: Resposta, contexto: string) {
  assertEquals(com.status, sem.status, `status mudou com a descontinuacao em ${contexto}`);
  const a = JSON.parse(sem.corpo) as Record<string, unknown>;
  const b = JSON.parse(com.corpo) as Record<string, unknown>;
  assertEquals(
    Object.keys(b).sort(),
    Object.keys(a).sort(),
    `o conjunto de chaves do corpo mudou em ${contexto}`,
  );
  for (const chave of Object.keys(a)) {
    assertEquals(b[chave], a[chave], `o campo ${chave} mudou com a descontinuacao em ${contexto}`);
  }
  assertEquals(b, a, `o corpo inteiro mudou em ${contexto}`);
}

// ─── (a) + (b) sucesso: mesmo status, mesmo corpo, mais os tres cabecalhos ──

Deno.test("descontinuacao: payload v1 responde o MESMO 200 de antes, so ganhando os cabecalhos", async () => {
  const sem = await chamar(V1_MINIMO);
  assertEquals(sem.status, 200);
  assertEquals(JSON.parse(sem.corpo).version, "v1");
  semAviso(sem, "v1 sem marcacao");

  await comDescontinuada("v1", SUNSET_FUTURO, async () => {
    const com = await chamar(V1_MINIMO);
    mesmaResposta(sem, com, "sucesso v1");
    comAviso(com, SUNSET_FUTURO_HTTP, "sucesso v1");
  });

  // Desmarcada, o aviso some: o cabecalho sai do registro, nao de uma constante.
  semAviso(await chamar(V1_MINIMO), "v1 depois de desmarcar");
});

// ─── (c) 422: formato unico intacto e os mesmos cabecalhos ─────────────────

Deno.test("descontinuacao: 422 de payload v1 invalido segue no formato unico e leva os cabecalhos", async () => {
  const sem = await chamar(V1_INVALIDO);
  assertEquals(sem.status, 422);
  const corpoSem = JSON.parse(sem.corpo);
  assertEquals(corpoSem.code, VALIDATION_ERROR_CODE);
  assertEquals(corpoSem.message, VALIDATION_ERROR_MESSAGE);
  assertEquals(corpoSem.fields.map((f: { field: string }) => f.field), ["type"]);
  semAviso(sem, "422 v1 sem marcacao");

  await comDescontinuada("v1", SUNSET_FUTURO, async () => {
    const com = await chamar(V1_INVALIDO);
    mesmaResposta(sem, com, "422 v1");
    const corpoCom = JSON.parse(com.corpo);
    // O formato unico continua inteiro, nao so "igual ao de antes".
    assertEquals(corpoCom.code, VALIDATION_ERROR_CODE);
    assertEquals(corpoCom.message, VALIDATION_ERROR_MESSAGE);
    assert(Array.isArray(corpoCom.fields) && corpoCom.fields.length > 0, "fields vazio no 422");
    for (const campo of corpoCom.fields) {
      assert(typeof campo.field === "string" && campo.field.length > 0, "field vazio");
      assert(typeof campo.message === "string" && campo.message.length > 0, "message vazia");
      assert(typeof campo.error === "string" && campo.error.length > 0, "error (alias) vazio");
    }
    assertEquals(corpoCom.request_id, REQUEST_ID);
    comAviso(com, SUNSET_FUTURO_HTTP, "422 v1");
  });
});

Deno.test("descontinuacao: 400 INVALID_JSON do v1 tambem leva os cabecalhos", async () => {
  const sem = await chamar("isto nao e json {");
  assertEquals(sem.status, 400);
  assertEquals(JSON.parse(sem.corpo).code, INVALID_JSON_CODE);
  semAviso(sem, "400 sem marcacao");

  await comDescontinuada("v1", SUNSET_FUTURO, async () => {
    const com = await chamar("isto nao e json {");
    mesmaResposta(sem, com, "400 INVALID_JSON");
    comAviso(com, SUNSET_FUTURO_HTTP, "400 INVALID_JSON");
  });
});

// ─── (d) a sucessora nao herda aviso nenhum ────────────────────────────────

Deno.test("descontinuacao: a sucessora v2 responde SEM os cabecalhos, com a v1 marcada", async () => {
  await comDescontinuada("v1", SUNSET_FUTURO, async () => {
    const com = await chamar(V2_VALIDO, "?v=v2");
    assertEquals(com.status, 200);
    assertEquals(JSON.parse(com.corpo).version, "v2");
    semAviso(com, "sucesso v2 com v1 marcada");

    // Nem no 422 do v2: o aviso e por versao RESOLVIDA, nao por rota.
    const invalido = await chamar(V1_MINIMO, "?v=v2");
    assertEquals(invalido.status, 422);
    semAviso(invalido, "422 v2 com v1 marcada");
  });
});

Deno.test("descontinuacao: versao desconhecida na query cai no v1 e recebe o aviso do v1", async () => {
  // `?v=2` nao e versao conhecida: handler.ts:68-80 segue no v1 e, como o aviso sai
  // da versao RESOLVIDA, esse trafego de fallback tambem e avisado.
  await comDescontinuada("v1", SUNSET_FUTURO, async () => {
    const com = await chamar(V1_MINIMO, "?v=2");
    assertEquals(com.status, 200);
    assertEquals(JSON.parse(com.corpo).version, "v1");
    comAviso(com, SUNSET_FUTURO_HTTP, "fallback de ?v=2");
  });
});

// ─── (e) sunset no passado nao recusa nada ─────────────────────────────────

Deno.test("descontinuacao: com o sunset JA no passado a requisicao v1 continua servida", async () => {
  const sem = await chamar(V1_MINIMO);
  assertEquals(sem.status, 200);

  await comDescontinuada("v1", SUNSET_PASSADO, async () => {
    // O sunset e mesmo passado: nao e uma data futura disfarcada.
    assertEquals(versaoEncerrada("v1", new Date()), true);
    assertFalse(versaoEncerrada("v2", new Date()));

    const com = await chamar(V1_MINIMO);
    mesmaResposta(sem, com, "v1 com sunset vencido");
    assertEquals(JSON.parse(com.corpo).success, true);
    comAviso(com, SUNSET_PASSADO_HTTP, "v1 com sunset vencido");

    // Nem o payload invalido muda de status por causa do sunset vencido.
    const invalido = await chamar(V1_INVALIDO);
    assertEquals(invalido.status, 422, "sunset vencido nao pode virar 403/410");
    comAviso(invalido, SUNSET_PASSADO_HTTP, "422 com sunset vencido");
  });

  assertEquals(DESCONTINUACOES.size, 0, "o registro vazou para os testes seguintes");
});
