/**
 * Etapa 166: validacao de UUID para colunas com FK.
 *
 * `call_quality_metrics.call_session_id`, `voip_quality_alerts.call_session_id`
 * e `call_translations.call_session_id` sao `UUID REFERENCES call_sessions(id)`.
 * O softphone carimbava `sip-<epoch>` nesses campos, o Postgres recusava o
 * valor e a metrica/traducao/alerta eram perdidos em silencio (as tres tabelas
 * estavam com 0 linhas em producao em 2026-12-12).
 */
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Devolve o UUID normalizado ou null - nunca um id sintetico para o banco. */
export function cleanUuid(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return UUID_RE.test(trimmed) ? trimmed.toLowerCase() : null;
}
