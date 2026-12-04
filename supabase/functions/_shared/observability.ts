/**
 * Observabilidade estruturada para edge functions (JSON em 1 linha).
 * Logs parseáveis por ferramentas de observabilidade (Supabase Logs, Logflare).
 */

import { getCorrelationId } from "./errors.ts";

function jsonLine(level: string, event: string, data: Record<string, unknown> = {}) {
  return JSON.stringify({ level, event, ts: new Date().toISOString(), ...data });
}

export function logInfo(event: string, data: Record<string, unknown> = {}) {
  console.log(jsonLine('info', event, data));
}

export function logError(event: string, error: unknown, data: Record<string, unknown> = {}) {
  console.error(jsonLine('error', event, {
    error: error instanceof Error ? error.message : String(error),
    ...data,
  }));
}

export function logRequest(req: Request, status: number, durationMs: number, userId = 'anon') {
  const url = new URL(req.url);
  logInfo('request', {
    // Sem o id do chamador, um erro 4xx/5xx nao e rastreavel a partir do
    // codigo que o front mostra ao usuario (etapa 229).
    correlation_id: getCorrelationId(req),
    method: req.method,
    path: url.pathname + url.search,
    status,
    duration_ms: Math.round(durationMs * 10) / 10,
    user: userId,
  });
}

/**
 * Devolve o id de correlacao no header da resposta (etapa 229).
 *
 * O front le esse header quando a edge responde erro, e mostra o id ao usuario:
 * sem ele, um erro sem corpo JSON chega na tela sem nenhum caminho ate o log.
 */
export function comCorrelacao(req: Request, res: Response): Response {
  if (res.headers.has("x-correlation-id")) return res;
  const headers = new Headers(res.headers);
  headers.set("x-correlation-id", getCorrelationId(req));
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

export function withRequestLog(
  fn: string,
  handler: (req: Request) => Promise<Response> | Response,
): (req: Request) => Promise<Response> {
  return async (req: Request): Promise<Response> => {
    const started = performance.now();
    try {
      const res = await handler(req);
      logRequest(req, res.status, performance.now() - started);
      return comCorrelacao(req, res);
    } catch (err) {
      logError('unhandled_exception', err, { fn });
      throw err;
    }
  };
}

/**
 * Mock observability system (Sentry/Prometheus)
 */
export async function trackMetric(name: string, value: number, tags: Record<string, string> = {}) {
  console.log(jsonLine('metric', name, { value, ...tags }));

  if (name === 'rate_limit_exceeded' || name === 'validation_error_422') {
    if (value > 10) {
      console.warn(jsonLine('alert', 'spike_' + name, { value }));
    }
  }
}

/**
 * Log structured error for observability
 */
export function logStructuredError(error: unknown, context: Record<string, unknown> = {}) {
  logError('structured_error', error, context);
}