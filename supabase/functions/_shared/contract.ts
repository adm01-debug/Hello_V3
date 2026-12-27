/**
 * Contrato unico de validacao das edges: um so formato de erro 422 e um so
 * jeito de escolher a versao do payload de um webhook.
 *
 * Antes desta etapa cada edge inventava o proprio corpo de erro: `webhook-handler`
 * respondia 422 com `{ error, issues }` (flatten cru do Zod), `login-attempt`
 * respondia 400 com `{ code, error }` e as que usam `validateBody` respondiam
 * 422 com `{ code, message, fields }`. Integrador nenhum conseguia tratar as tres
 * formas com um codigo so. Daqui para frente toda falha de validacao de corpo
 * responde EXATAMENTE:
 *
 *   422 { code: "VALIDATION_ERROR", message: "Validation failed", fields: [{ field, message, error }] }
 *
 * e todo corpo que nem e JSON responde:
 *
 *   400 { code: "INVALID_JSON", message: "Invalid JSON payload" }
 *
 * `fields[].field` e o caminho do Zod unido por ponto (`data.items.0.id`); corpo
 * que nao e objeto vira o campo `_body`, para o cliente nunca receber `fields: []`.
 */

import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

export const VALIDATION_ERROR_CODE = "VALIDATION_ERROR";
export const INVALID_JSON_CODE = "INVALID_JSON";
export const VALIDATION_ERROR_MESSAGE = "Validation failed";
export const INVALID_JSON_MESSAGE = "Invalid JSON payload";

export interface ContractFieldError {
  /** Caminho do campo no corpo, unido por ponto. `_body` quando nao ha caminho. */
  field: string;
  /** Mensagem do campo. E o que o front le em `src/lib/edgeError.ts:78` (`asFields`, que descarta campo sem ela). */
  message: string;
  /**
   * Alias legado de `message`. `_shared/validator.ts` emitia so `error`, e o leitor
   * do front descarta campo sem `message` — ou seja, os endpoints que usam
   * `validateBody` mandavam campos que a tela jogava fora. Os dois saem juntos para
   * nenhum consumidor quebrar enquanto a migracao nao termina.
   */
  error: string;
}

export interface ContractErrorBody {
  code: string;
  message: string;
  fields?: ContractFieldError[];
  /**
   * Id da requisicao, quando a edge passa um. Opcional de proposito: as edges que
   * ja emitiam `request_id` no corpo de erro (webhook-handler) nao podem perde-lo,
   * porque o front le essa chave em `src/lib/edgeError.ts:132`, e as que nunca
   * emitiram seguem respondendo sem ela.
   */
  request_id?: string;
}

/** Versoes de contrato aceitas pelos webhooks versionados. */
export const CONTRACT_VERSIONS = ["v1", "v2"] as const;
export type ContractVersion = (typeof CONTRACT_VERSIONS)[number];
export const DEFAULT_CONTRACT_VERSION: ContractVersion = "v1";

/** Monta um campo do formato unico com `message` e o alias `error` juntos. */
export function campo(field: string, message: string): ContractFieldError {
  return { field, message, error: message };
}

/** Issues do Zod -> lista de campos do formato unico, sempre com ao menos um item. */
export function fieldErrorsFromZod(error: z.ZodError): ContractFieldError[] {
  const fields = error.errors.map((issue) => campo(
    issue.path.length > 0 ? issue.path.join(".") : "_body",
    issue.message,
  ));
  return fields.length > 0 ? fields : [campo("_body", "Payload invalido")];
}

/** Corpo canonico de 422. `requestId` so entra no corpo quando a edge passa um. */
export function validationErrorBody(error: z.ZodError, requestId?: string): ContractErrorBody {
  return {
    code: VALIDATION_ERROR_CODE,
    message: VALIDATION_ERROR_MESSAGE,
    fields: fieldErrorsFromZod(error),
    ...(requestId ? { request_id: requestId } : {}),
  };
}

function jsonResponse(body: ContractErrorBody, status: number, headers: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, "Content-Type": "application/json" },
  });
}

/**
 * 422 com o formato unico. `extraHeaders` costuma trazer CORS e `x-request-id`;
 * `requestId` repete o id no CORPO, para o cliente que le JSON e nao header.
 */
export function validationErrorResponse(
  error: z.ZodError,
  extraHeaders: Record<string, string> = {},
  requestId?: string,
): Response {
  return jsonResponse(validationErrorBody(error, requestId), 422, extraHeaders);
}

/** 400 para corpo que nem chega a ser JSON (nao existe campo para apontar). */
export function invalidJsonResponse(
  extraHeaders: Record<string, string> = {},
  requestId?: string,
): Response {
  return jsonResponse(
    {
      code: INVALID_JSON_CODE,
      message: INVALID_JSON_MESSAGE,
      ...(requestId ? { request_id: requestId } : {}),
    },
    400,
    extraHeaders,
  );
}

/**
 * Valida um payload ja parseado contra o schema e devolve ou o dado tipado ou a
 * resposta 422 pronta. Nao le o corpo do request: quem precisa do corpo cru para
 * conferir HMAC le uma vez e passa o objeto aqui.
 */
export function parseContract<T>(
  schema: z.ZodType<T>,
  payload: unknown,
  extraHeaders: Record<string, string> = {},
  requestId?: string,
): { ok: true; data: T } | { ok: false; response: Response } {
  const result = schema.safeParse(payload);
  if (result.success) return { ok: true, data: result.data };
  return { ok: false, response: validationErrorResponse(result.error, extraHeaders, requestId) };
}

/** De onde veio a versao pedida. `default` = o chamador nao pediu nenhuma. */
export type ContractVersionFonte = "query" | "header" | "default";

export interface ContractVersionPedida {
  /** Versao resolvida, ou `null` quando a pedida nao existe. */
  version: ContractVersion | null;
  /** O valor cru que o chamador pediu (string vazia quando nao pediu nada). */
  pedida: string;
  fonte: ContractVersionFonte;
}

/**
 * Versao pedida pelo chamador, COM a origem do pedido. Ordem: `?v=` na URL (o que
 * `whatsapp-inbound` ja usava), depois o header `x-contract-version`.
 *
 * A origem importa porque a reacao a uma versao desconhecida nao pode ser a mesma
 * nos dois casos: `?v=` ja esta em URL cadastrada em provedor externo, entao
 * recusar um valor desconhecido vindo dali DESCARTA o evento (4xx nao e
 * reentregue) — quem chama cai no v1 e avisa no log. O header
 * `x-contract-version` nasceu nesta etapa e ninguem manda hoje, entao valor
 * desconhecido ali pode virar 422 sem quebrar trafego nenhum.
 *
 * Query vazia ou so com espaco (`?v=`) conta como AUSENTE e segue para o header:
 * com `??` a string vazia ganhava do header e `x-contract-version` era ignorado
 * em silencio.
 *
 * A comparacao e LITERAL contra `CONTRACT_VERSIONS` (`v1`/`v2`), igual a de
 * `whatsapp-inbound/index.ts:44` (`version === 'v2'`). Normalizar (`2` -> `v2`,
 * `V2` -> `v2`) parecia gentileza e e um tiro no pe: um `?v=2` que o provedor
 * use para outro fim (versao da API dele, cache-bust) passaria a ligar o schema
 * ESTRITO do V2 e a recusar com 422 o mesmo payload que hoje responde 200 — e o
 * fallback de versao desconhecida nao pegaria, porque `2` teria virado versao
 * conhecida. Valor que nao seja exatamente `v1` ou `v2` e desconhecido.
 */
export function resolveContractVersionDetalhada(req: Request): ContractVersionPedida {
  const url = new URL(req.url);
  const naQuery = (url.searchParams.get("v") ?? "").trim();
  const noHeader = (req.headers.get("x-contract-version") ?? "").trim();
  const pedida = naQuery !== "" ? naQuery : noHeader;
  const fonte: ContractVersionFonte = naQuery !== ""
    ? "query"
    : noHeader !== ""
    ? "header"
    : "default";

  if (pedida === "") return { version: DEFAULT_CONTRACT_VERSION, pedida: "", fonte: "default" };

  const version = (CONTRACT_VERSIONS as readonly string[]).includes(pedida)
    ? (pedida as ContractVersion)
    : null;
  return { version, pedida, fonte };
}

/**
 * Versao pedida pelo chamador, sem a origem. Valor desconhecido devolve `null`
 * para a edge decidir o que fazer (422 ou fallback) — ver
 * `resolveContractVersionDetalhada`.
 */
export function resolveContractVersion(req: Request): ContractVersion | null {
  return resolveContractVersionDetalhada(req).version;
}

/** 422 no mesmo formato para versao de contrato desconhecida. */
export function unknownVersionResponse(
  pedida: string,
  extraHeaders: Record<string, string> = {},
  requestId?: string,
): Response {
  return jsonResponse(
    {
      code: VALIDATION_ERROR_CODE,
      message: VALIDATION_ERROR_MESSAGE,
      fields: [campo(
        "_version",
        `Versao de contrato desconhecida: ${pedida.slice(0, 16)}. Aceitas: ${CONTRACT_VERSIONS.join(", ")}`,
      )],
      ...(requestId ? { request_id: requestId } : {}),
    },
    422,
    extraHeaders,
  );
}

/**
 * Descontinuacao anunciada de uma versao de contrato: `desde` e a data ISO em que
 * o aviso comecou a sair na resposta, `sunset` a data ISO em que a versao para de
 * ser servida e `sucessora` a versao para onde o integrador deve migrar.
 */
export interface Descontinuacao {
  desde: string;
  sunset: string;
  sucessora: ContractVersion;
}

// Registro VAZIO de proposito: hoje nenhuma versao esta descontinuada em producao.
// O Map e mutavel para o teste marcar uma versao e exercitar o caminho real sem que
// o codigo que roda em producao declare `v1` como descontinuada.
export const DESCONTINUACOES = new Map<ContractVersion, Descontinuacao>();

/**
 * Cabecalhos padronizados de descontinuacao da versao, ou `{}` quando ela nao esta
 * no registro: `Deprecation` com a data do anuncio, `Sunset` com a data em que a
 * versao para de ser servida e `Link` apontando a sucessora
 * (`rel="successor-version"`, RFC 8288). Cada um no formato do seu RFC:
 * `Deprecation` como structured field Date (`@<epoch em segundos>`, RFC 9745 — data
 * HTTP era o draft antigo, que o RFC publicado nao aceita) e `Sunset` em data HTTP
 * (`toUTCString()`, RFC 8594).
 */
export function descontinuacaoHeaders(version: ContractVersion): Record<string, string> {
  const aviso = DESCONTINUACOES.get(version);
  if (!aviso) return {};
  return {
    Deprecation: `@${Math.floor(new Date(aviso.desde).getTime() / 1000)}`,
    Sunset: new Date(aviso.sunset).toUTCString(),
    Link: `<?v=${aviso.sucessora}>; rel="successor-version"`,
  };
}

/** `true` quando a versao tem descontinuacao anunciada no registro. */
export function versaoDescontinuada(version: ContractVersion): boolean {
  return DESCONTINUACOES.has(version);
}

/**
 * `true` quando o `sunset` da versao ja chegou (a data e o instante em que ela para
 * de ser servida, entao o proprio instante ja conta como encerrada). So INFORMA: nao
 * recusa requisicao nenhuma, porque compatibilidade retroativa e o ponto da
 * descontinuacao — quem decide o que fazer com isso e a edge.
 */
export function versaoEncerrada(version: ContractVersion, agora: Date): boolean {
  const aviso = DESCONTINUACOES.get(version);
  if (!aviso) return false;
  return agora.getTime() >= new Date(aviso.sunset).getTime();
}
