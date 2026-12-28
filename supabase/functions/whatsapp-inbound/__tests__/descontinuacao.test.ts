// Compatibilidade retroativa de uma versao DESCONTINUADA no webhook de WhatsApp.
//
// O ponto do pedido: anunciar a descontinuacao NAO pode recusar nada. Com `v1`
// marcada no registro de `_shared/contract.ts`, quem ainda manda v1 tem de receber
// exatamente o mesmo status e o mesmo corpo de antes — a unica diferenca permitida
// sao os cabecalhos de aviso (`Deprecation`, `Sunset`, `Link`). Cada teste mede as
// DUAS respostas (sem e com a marcacao) e compara campo a campo.
//
// Este arquivo tambem fixa o seletor de versao desta edge, que continua lendo SO a
// query (`?v=`): os seis casos de `?v=` do contrato e o header `x-contract-version`,
// que aqui NAO e lido — ligar o schema pelo header mudaria de 200 para 422 um
// payload v1 hoje aceito, e 4xx em webhook descarta o evento (medido la embaixo).
//
// Nada toca banco nem rede: `comBackendFalso` troca o `fetch` global e o handler e
// importado direto (o `Deno.serve` so roda sob `import.meta.main`).

import { assert, assertEquals, assertFalse } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  type ContractVersion,
  DESCONTINUACOES,
  INVALID_JSON_CODE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
  versaoEncerrada,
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

semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");
const SEGREDO = "segredo-de-teste";
semear("WAVOIP_WEBHOOK_SECRET", SEGREDO);

const URL_FN = "https://test.invalid/functions/v1/whatsapp-inbound";
const CONV_ID = "conv-descontinuacao-1";

const DESDE = "2026-02-01T00:00:00Z";
const SUNSET_FUTURO = "2027-09-30T00:00:00Z";
const SUNSET_PASSADO = "2026-03-01T00:00:00Z";

// `Deprecation` e structured field Date (RFC 9745): `@<epoch>`, nao data HTTP.
const DESDE_EPOCH = "@1769904000";
const SUNSET_FUTURO_HTTP = "Thu, 30 Sep 2027 00:00:00 GMT";
const SUNSET_PASSADO_HTTP = "Sun, 01 Mar 2026 00:00:00 GMT";
const LINK_V2 = '<?v=v2>; rel="successor-version"';

/** Payload minimo aceito pelo v1 (`message_id`/`timestamp` sao opcionais). */
const VALIDO_V1 = { from: "5511999999999", name: "Ze da Silva", message: "oi" };
/** Payload do v2: `message_id` nao-vazio e `timestamp` ISO sao obrigatorios. */
const VALIDO_V2 = { ...VALIDO_V1, message_id: "msg-desc-1", timestamp: "2026-12-26T00:00:00.000Z" };

type Resposta = { status: number; corpo: string; headers: Record<string, string | null> };

/** Status, corpo cru e os tres cabecalhos de aviso de uma chamada ao handler. */
async function chamar(
  query: string,
  corpo: unknown,
  headers: Record<string, string> = {},
): Promise<Resposta> {
  return await comBackendFalso(
    { insercoes: { conversations: { id: CONV_ID } } },
    async () => {
      const texto = typeof corpo === "string" ? corpo : JSON.stringify(corpo);
      const res = await handler(new Request(URL_FN + query, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-signature": hmacHex(texto, SEGREDO), ...headers },
        body: texto,
      }));
      return {
        status: res.status,
        corpo: await res.text(),
        headers: {
          Deprecation: res.headers.get("Deprecation"),
          Sunset: res.headers.get("Sunset"),
          Link: res.headers.get("Link"),
        },
      };
    },
  );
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

function semAviso(r: Resposta, contexto: string) {
  assertEquals(r.headers.Deprecation, null, `Deprecation vazou em ${contexto}`);
  assertEquals(r.headers.Sunset, null, `Sunset vazou em ${contexto}`);
  assertEquals(r.headers.Link, null, `Link vazou em ${contexto}`);
}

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
  for (const query of ["", "?v=v1"]) {
    const sem = await chamar(query, VALIDO_V1);
    assertEquals(sem.status, 200, `v1 sem marcacao em "${query}"`);
    assertEquals(JSON.parse(sem.corpo).version, "v1");
    semAviso(sem, `v1 sem marcacao em "${query}"`);

    await comDescontinuada("v1", SUNSET_FUTURO, async () => {
      const com = await chamar(query, VALIDO_V1);
      mesmaResposta(sem, com, `sucesso v1 em "${query}"`);
      comAviso(com, SUNSET_FUTURO_HTTP, `sucesso v1 em "${query}"`);
    });

    // Desmarcada, o aviso some: o cabecalho sai do registro, nao de uma constante.
    semAviso(await chamar(query, VALIDO_V1), `v1 depois de desmarcar em "${query}"`);
  }
});

Deno.test("descontinuacao: a mensagem continua sendo GRAVADA com a v1 descontinuada", async () => {
  // 200 com aviso nao pode ser 200 vazio: o INSERT em conversation_messages tem de
  // acontecer igual, com a mesma `metadata.version`.
  await comDescontinuada("v1", SUNSET_FUTURO, async () => {
    const { res, registro } = await comBackendFalso(
      { insercoes: { conversations: { id: CONV_ID } } },
      async (reg) => ({
        res: await handler(new Request(URL_FN, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-signature": hmacHex(JSON.stringify(VALIDO_V1), SEGREDO) },
          body: JSON.stringify(VALIDO_V1),
        })),
        registro: reg,
      }),
    );
    assertEquals(res.status, 200);
    assertEquals(res.headers.get("Sunset"), SUNSET_FUTURO_HTTP);
    await res.body?.cancel();
    const insert = registro.find((r) =>
      r.metodo === "POST" && r.url.includes("/rest/v1/conversation_messages")
    );
    assert(insert, "a mensagem deixou de ser gravada com a versao descontinuada");
    const gravado = JSON.parse(insert.corpo!);
    assertEquals(gravado.content, "oi");
    assertEquals(gravado.metadata.version, "v1");
  });
});

// ─── (c) 422: formato unico intacto e os mesmos cabecalhos ─────────────────

Deno.test("descontinuacao: 422 de payload v1 invalido segue no formato unico e leva os cabecalhos", async () => {
  const sem = await chamar("", {});
  assertEquals(sem.status, 422);
  assertEquals(
    JSON.parse(sem.corpo).fields.map((f: { field: string }) => f.field).sort(),
    ["from", "message"],
  );
  semAviso(sem, "422 v1 sem marcacao");

  await comDescontinuada("v1", SUNSET_FUTURO, async () => {
    const com = await chamar("", {});
    mesmaResposta(sem, com, "422 v1");
    const corpoCom = JSON.parse(com.corpo);
    assertEquals(corpoCom.code, VALIDATION_ERROR_CODE);
    assertEquals(corpoCom.message, VALIDATION_ERROR_MESSAGE);
    assert(Array.isArray(corpoCom.fields) && corpoCom.fields.length > 0, "fields vazio no 422");
    for (const campo of corpoCom.fields) {
      assert(typeof campo.field === "string" && campo.field.length > 0, "field vazio");
      assert(typeof campo.message === "string" && campo.message.length > 0, "message vazia");
      assert(typeof campo.error === "string" && campo.error.length > 0, "error (alias) vazio");
    }
    comAviso(com, SUNSET_FUTURO_HTTP, "422 v1");
  });
});

Deno.test("descontinuacao: 400 INVALID_JSON do v1 tambem leva os cabecalhos", async () => {
  const sem = await chamar("", "isto nao e json {");
  assertEquals(sem.status, 400);
  assertEquals(JSON.parse(sem.corpo).code, INVALID_JSON_CODE);
  semAviso(sem, "400 sem marcacao");

  await comDescontinuada("v1", SUNSET_FUTURO, async () => {
    const com = await chamar("", "isto nao e json {");
    mesmaResposta(sem, com, "400 INVALID_JSON");
    comAviso(com, SUNSET_FUTURO_HTTP, "400 INVALID_JSON");
  });
});

// ─── (d) a sucessora nao herda aviso nenhum ────────────────────────────────

Deno.test("descontinuacao: a sucessora v2 responde SEM os cabecalhos, com a v1 marcada", async () => {
  await comDescontinuada("v1", SUNSET_FUTURO, async () => {
    const com = await chamar("?v=v2", VALIDO_V2);
    assertEquals(com.status, 200);
    assertEquals(JSON.parse(com.corpo).version, "v2");
    semAviso(com, "sucesso v2 com v1 marcada");

    // Nem no 422 do v2: o aviso e por versao RESOLVIDA, nao por rota.
    const invalido = await chamar("?v=v2", VALIDO_V1);
    assertEquals(invalido.status, 422);
    semAviso(invalido, "422 v2 com v1 marcada");
  });
});

Deno.test("descontinuacao: ?v= desconhecido cai no v1 e recebe o aviso do v1", async () => {
  // `?v=2` e `?v=banana` nao sao versoes conhecidas: seguem no v1 e, como o aviso
  // sai da versao RESOLVIDA, esse trafego de fallback tambem e avisado — ainda
  // ecoando o valor cru no corpo, como antes.
  await comDescontinuada("v1", SUNSET_FUTURO, async () => {
    for (const query of ["?v=2", "?v=banana"]) {
      const com = await chamar(query, VALIDO_V1);
      assertEquals(com.status, 200, `${query} deixou de responder 200`);
      assertEquals(JSON.parse(com.corpo).version, query.slice(3));
      comAviso(com, SUNSET_FUTURO_HTTP, `fallback de ${query}`);
    }
  });
});

// ─── (e) sunset no passado nao recusa nada ─────────────────────────────────

Deno.test("descontinuacao: com o sunset JA no passado a requisicao v1 continua servida", async () => {
  const sem = await chamar("", VALIDO_V1);
  assertEquals(sem.status, 200);

  await comDescontinuada("v1", SUNSET_PASSADO, async () => {
    // O sunset e mesmo passado: nao e uma data futura disfarcada.
    assertEquals(versaoEncerrada("v1", new Date()), true);
    assertFalse(versaoEncerrada("v2", new Date()));

    const com = await chamar("", VALIDO_V1);
    mesmaResposta(sem, com, "v1 com sunset vencido");
    assertEquals(JSON.parse(com.corpo).success, true);
    comAviso(com, SUNSET_PASSADO_HTTP, "v1 com sunset vencido");

    // Nem o payload invalido muda de status por causa do sunset vencido.
    const invalido = await chamar("", {});
    assertEquals(invalido.status, 422, "sunset vencido nao pode virar 403/410");
    comAviso(invalido, SUNSET_PASSADO_HTTP, "422 com sunset vencido");
  });

  assertEquals(DESCONTINUACOES.size, 0, "o registro vazou para os testes seguintes");
});

// ─── Seletor de versao da edge: so a query, valor cru ecoado ───────────────

Deno.test("descontinuacao: os seis casos de ?v= desta edge, com o valor cru ecoado", async () => {
  // O seletor e `searchParams.get('v') || 'v1'` (index.ts:24-25): os seis casos
  // abaixo sao o que a edge responde hoje. O corpo ecoa o valor CRU pedido, por
  // isso `?v=1`/`?v=2`/`?v=banana` voltam com a propria string.
  const esperado: Array<[string, number, string]> = [
    ["", 200, "v1"],
    ["?v=v1", 200, "v1"],
    ["?v=1", 200, "1"],
    ["?v=2", 200, "2"],
    ["?v=banana", 200, "banana"],
  ];
  for (const [query, status, versao] of esperado) {
    const r = await chamar(query, VALIDO_V1);
    assertEquals(r.status, status, `${query || "(sem ?v)"} mudou de status`);
    assertEquals(JSON.parse(r.corpo).version, versao, `${query || "(sem ?v)"} mudou a versao ecoada`);
  }
  // `?v=v2` e o unico que liga o schema estrito: payload v1 ali e 422, como antes.
  const v2 = await chamar("?v=v2", VALIDO_V1);
  assertEquals(v2.status, 422);
  assertEquals(
    JSON.parse(v2.corpo).fields.map((f: { field: string }) => f.field).sort(),
    ["message_id", "timestamp"],
  );
});

Deno.test("descontinuacao: x-contract-version NAO e lido nesta edge", async () => {
  // Diferente de webhook-handler: aqui o header nao escolhe schema nem e ecoado.
  // Unificar isso faria `x-contract-version: v2` recusar com 422 o payload v1 que
  // hoje responde 200 — e 4xx numa URL cadastrada no provedor DESCARTA o evento.
  // Fixado para que a unificacao nao volte por engano (index.ts:26-29).
  const header = await chamar("", VALIDO_V1, { "x-contract-version": "v2" });
  assertEquals(header.status, 200, "o header passou a ligar o v2");
  assertEquals(JSON.parse(header.corpo).version, "v1");

  // Valor desconhecido no header tampouco muda status ou corpo.
  const desconhecido = await chamar("", VALIDO_V1, { "x-contract-version": "v9" });
  assertEquals(desconhecido.status, 200);
  assertEquals(JSON.parse(desconhecido.corpo).version, "v1");

  // So a query escolhe o schema, com ou sem header contrario.
  const queryManda = await chamar("?v=v2", VALIDO_V2, { "x-contract-version": "v1" });
  assertEquals(queryManda.status, 200);
  assertEquals(JSON.parse(queryManda.corpo).version, "v2");
});
