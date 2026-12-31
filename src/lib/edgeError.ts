/**
 * Etapa 213 (achado A-130): leitor unico das respostas de erro das edge functions.
 *
 * Hoje o repositorio tem tres formatos convivendo: `{ error: "texto" }` (79 arquivos),
 * `{ success: false, error }` (wavoip-call, webauthn-*) e o envelope padrao
 * `{ code, message, fields }` de `_shared/validator.ts`. Cada tela tratava o erro do seu
 * jeito e, quando o formato nao era o esperado, a mensagem sumia da frente do usuario.
 *
 * Este modulo aceita OS TRES formatos durante a transicao — por isso ele pode entrar
 * antes da migracao das edges sem quebrar nenhuma tela. O status HTTP decide o tipo
 * do erro quando o corpo nao traz `code`.
 */

export type EdgeErrorKind =
  | 'validation' // 422: o corpo chegou, mas os campos nao passaram
  | 'bad_request' // 400: corpo malformado
  | 'auth' // 401/403: sem sessao ou sem permissao
  | 'rate_limit' // 429
  | 'unavailable' // 503: servico de fora fora do ar
  | 'internal' // 500
  | 'unknown';

export interface EdgeErrorField {
  field: string;
  message: string;
}

export interface ParsedEdgeError {
  /** Mensagem pronta para mostrar ao usuario. Nunca vazia. */
  message: string;
  /** Codigo estavel para log e para decisao na tela. */
  code: string;
  kind: EdgeErrorKind;
  status: number;
  /** Erros por campo, quando existirem — a tela usa para marcar o input. */
  fields: EdgeErrorField[];
  /** Identificador de correlacao, quando a edge mandar. Ajuda a achar o log. */
  correlationId?: string;
}

const MENSAGEM_POR_KIND: Record<EdgeErrorKind, string> = {
  validation: 'Confira os campos destacados.',
  bad_request: 'Envio inválido. Recarregue a página e tente de novo.',
  auth: 'Sua sessão expirou. Entre de novo para continuar.',
  rate_limit: 'Muitas tentativas. Aguarde um instante e tente de novo.',
  unavailable: 'O serviço está fora do ar no momento. Tente de novo em instantes.',
  internal: 'Algo falhou do nosso lado. Tente de novo; se repetir, avise o suporte.',
  unknown: 'Não foi possível concluir a operação.',
};

export function kindFromStatus(status: number): EdgeErrorKind {
  if (status === 401 || status === 403) return 'auth';
  if (status === 400) return 'bad_request';
  if (status === 422) return 'validation';
  if (status === 429) return 'rate_limit';
  if (status === 503) return 'unavailable';
  if (status >= 500) return 'internal';
  return 'unknown';
}

const CODIGO_POR_KIND: Record<EdgeErrorKind, string> = {
  validation: 'VALIDATION_ERROR',
  bad_request: 'BAD_REQUEST',
  auth: 'UNAUTHORIZED',
  rate_limit: 'RATE_LIMITED',
  unavailable: 'UPSTREAM_UNAVAILABLE',
  internal: 'INTERNAL_ERROR',
  unknown: 'UNKNOWN_ERROR',
};

function asFields(value: unknown): EdgeErrorField[] {
  if (!Array.isArray(value)) return [];
  const saida: EdgeErrorField[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const campo = (item as Record<string, unknown>).field;
    const mensagem = (item as Record<string, unknown>).message;
    if (typeof campo === 'string' && typeof mensagem === 'string') {
      saida.push({ field: campo, message: mensagem });
    }
  }
  return saida;
}

/**
 * Extrai o erro de uma resposta da edge, aceitando corpo JSON ou texto puro.
 * Nunca lanca: em caso de corpo ilegivel devolve a mensagem do status.
 */
export async function parseEdgeErrorResponse(
  resp: Response,
): Promise<ParsedEdgeError> {
  const status = resp.status;
  const kindStatus = kindFromStatus(status);

  let corpo: unknown = null;
  let texto = '';
  try {
    texto = await resp.text();
    if (texto.trim()) {
      try {
        corpo = JSON.parse(texto);
      } catch {
        corpo = null;
      }
    }
  } catch {
    corpo = null;
  }

  const obj = (corpo && typeof corpo === 'object') ? (corpo as Record<string, unknown>) : {};

  // Envelope padrao: { code, message, fields }
  const mensagemEnvelope = typeof obj.message === 'string' ? obj.message : '';
  // Formato legado: { error } ou { success: false, error } — error pode ser string ou objeto
  let mensagemLegado = '';
  if (typeof obj.error === 'string') {
    mensagemLegado = obj.error;
  } else if (obj.error && typeof obj.error === 'object') {
    const errObj = obj.error as Record<string, unknown>;
    if (typeof errObj.message === 'string') mensagemLegado = errObj.message;
  }

  // Corpo de texto puro (algumas edges antigas devolvem so a frase)
  const mensagemCorpo = !corpo && texto.trim() ? texto.trim().slice(0, 300) : '';

  const fields = asFields(obj.fields);
  const code = typeof obj.code === 'string' && obj.code.trim()
    ? obj.code
    : CODIGO_POR_KIND[kindStatus];

  const correlationId =
    (typeof obj.request_id === 'string' && obj.request_id) ||
    (typeof obj.correlation_id === 'string' && obj.correlation_id) ||
    resp.headers.get('x-request-id') ||
    resp.headers.get('x-correlation-id') ||
    undefined;

  // Ordem de preferencia: envelope > legado > texto puro > mensagem por status.
  const message =
    mensagemEnvelope.trim() ||
    mensagemLegado.trim() ||
    mensagemCorpo ||
    MENSAGEM_POR_KIND[kindStatus];

  return {
    message,
    code,
    kind: kindStatus,
    status,
    fields,
    correlationId: correlationId ?? undefined,
  };
}

/**
 * Adapta o erro de `supabase.functions.invoke` (que traz o `Response` em `.context`)
 * para o mesmo leitor. Sem corpo legivel, cai na mensagem da propria excecao.
 */
export async function parseEdgeErrorFromContext(
  error: unknown,
): Promise<ParsedEdgeError> {
  const ctx = (error as { context?: unknown } | null)?.context;
  if (ctx instanceof Response) {
    const parsed = await parseEdgeErrorResponse(ctx.clone ? ctx.clone() : ctx);
    if (parsed.message) return parsed;
  }
  return parseEdgeError(error);
}

/**
 * Detalhe do aviso quando a edge esta fora do ar ou no limite de uso: `toast.error('Titulo', ...(await motivoDaEdge(e)))`.
 * Outra falha nao acrescenta nada, para nao mostrar texto tecnico.
 */
export async function motivoDaEdge(error: unknown): Promise<[{ description: string }] | []> {
  if (!((error as { context?: unknown } | null)?.context instanceof Response)) return [];
  const { kind, message } = await parseEdgeErrorFromContext(error);
  return kind === 'unavailable' || kind === 'rate_limit' ? [{ description: message }] : [];
}

/**
 * Atalho para o caso mais comum no front: o erro de uma invocacao que ja falhou.
 */
export function parseEdgeError(error: unknown, status = 500): ParsedEdgeError {
  const kind = kindFromStatus(status);
  const message =
    error instanceof Error && error.message.trim()
      ? error.message
      : MENSAGEM_POR_KIND[kind];
  return {
    message,
    code: CODIGO_POR_KIND[kind],
    kind,
    status,
    fields: [],
  };
}