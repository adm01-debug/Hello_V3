/**
 * Decide se a chamada ao Bitrix (via edge `bitrix-api`) merece nova tentativa.
 *
 * A regra e conservadora de proposito: repetir o que nao e transitorio so
 * multiplica a espera do usuario, e repetir escrita duplica dados no CRM.
 */

/** Acoes que alteram estado no Bitrix. Nunca sao repetidas automaticamente. */
const ACOES_DE_ESCRITA = new Set([
  'create_lead',
  'create_contact',
  'create_deal',
  'update_lead',
  'update_contact',
  'update_deal',
  'add_comment',
]);

export function ehAcaoDeEscrita(action: string): boolean {
  return ACOES_DE_ESCRITA.has(action);
}

/** Status HTTP que valem nova tentativa: concorrencia, limite e falha do provedor. */
export function statusTransitorio(status: number | undefined | null): boolean {
  if (!status) return false;
  return status === 408 || status === 429 || status >= 500;
}

/**
 * Extrai o status do erro devolvido por `supabase.functions.invoke`.
 * O SDK poe a resposta em `context`, e o corpo JSON pode carregar `status`
 * quando a edge repassa a falha do Bitrix com 200.
 */
export async function statusDoErro(err: unknown): Promise<{
  status: number | null;
  retryAfterMs: number | null;
}> {
  if (!err || typeof err !== 'object') return { status: null, retryAfterMs: null };
  const e = err as { context?: Response; status?: number; message?: string };
  const ctx = e.context;
  const status = ctx?.status ?? (typeof e.status === 'number' ? e.status : null);
  let retryAfterMs: number | null = null;
  const header = ctx?.headers?.get?.('Retry-After');
  if (header) {
    const segundos = Number(header);
    if (Number.isFinite(segundos) && segundos >= 0) retryAfterMs = segundos * 1000;
  }
  return { status, retryAfterMs };
}

/** Espera antes da tentativa seguinte: 1 s, 2 s, 4 s — sem passar de 8 s. */
export function esperaDaTentativa(attempt: number, retryAfterMs: number | null): number {
  const base = 1000 * Math.pow(2, attempt);
  const alvo = retryAfterMs && retryAfterMs > 0 ? retryAfterMs : base;
  return Math.min(alvo, 8000);
}
