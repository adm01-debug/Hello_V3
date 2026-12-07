// Deteccao de trackers de conversa (etapa 005).
// O painel /trackers cria regras (palavra-chave + match_type) e a aba de matches
// ja existia lendo `tracker_matches` - mas nada nunca gravava ali. Este modulo e
// a regra pura que decide o que casa, para o chamador so persistir o resultado.

export interface TrackerRule {
  id: string;
  keywords: string[] | null;
  match_type: string | null;
  is_active?: boolean | null;
}

export interface TranscriptSegment {
  speaker?: string | null;
  text: string | null;
  start_time?: number | null;
}

export interface DetectedMatch {
  tracker_id: string;
  matched_keyword: string;
  quote: string;
  timestamp_seconds: number | null;
  agent_name: string | null;
}

export const TRACKER_QUOTE_MAX = 240;

/** Minusculas e sem acento: "Prazo" casa com "prazo" e "atraso" com "Atraso". */
export function normalizeForMatch(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeKeywords(keywords: string[] | null | undefined): string[] {
  const seen = new Set<string>();
  for (const raw of keywords ?? []) {
    const key = normalizeForMatch(raw);
    if (key) seen.add(key);
  }
  return [...seen];
}

function buildQuote(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= TRACKER_QUOTE_MAX) return clean;
  return `${clean.slice(0, TRACKER_QUOTE_MAX - 1).trimEnd()}…`;
}

/**
 * Regras: `any` casa com qualquer palavra-chave; `all` so casa quando TODAS
 * aparecem na conversa (uma regra "cliente insatisfeito + reembolso" nao pode
 * disparar so com uma das duas). Cada ocorrencia vira uma linha, com o trecho
 * exato e o segundo em que apareceu. Tracker inativo, sem palavra-chave ou com
 * `match_type` desconhecido e ignorado - regra quebrada nunca casa com todos.
 */
export function detectTrackerMatches(
  trackers: TrackerRule[] | null | undefined,
  segments: TranscriptSegment[] | null | undefined,
): DetectedMatch[] {
  const cleanSegments = (segments ?? [])
    .map((segment) => ({
      normalized: normalizeForMatch(segment.text),
      text: (segment.text ?? '').trim(),
      start_time: typeof segment.start_time === 'number' && Number.isFinite(segment.start_time)
        ? segment.start_time
        : null,
    }))
    .filter((segment) => segment.normalized.length > 0);

  if (cleanSegments.length === 0) return [];

  const matches: DetectedMatch[] = [];

  for (const tracker of trackers ?? []) {
    if (tracker.is_active === false) continue;
    const keywords = normalizeKeywords(tracker.keywords);
    if (keywords.length === 0) continue;
    const matchType = (tracker.match_type ?? 'any') === 'all' ? 'all' : 'any';

    if (matchType === 'all') {
      const everyKeywordAppears = keywords.every((keyword) =>
        cleanSegments.some((segment) => segment.normalized.includes(keyword)),
      );
      if (!everyKeywordAppears) continue;
    }

    for (const segment of cleanSegments) {
      for (const keyword of keywords) {
        if (!segment.normalized.includes(keyword)) continue;
        matches.push({
          tracker_id: tracker.id,
          matched_keyword: keyword,
          quote: buildQuote(segment.text),
          timestamp_seconds: segment.start_time,
          agent_name: null,
        });
      }
    }
  }

  return matches;
}

/** Chave de idempotencia: reprocessar a mesma transcricao nao duplica match. */
export function matchSignature(match: {
  tracker_id: string;
  matched_keyword: string;
  timestamp_seconds?: number | string | null;
  quote?: string | null;
}): string {
  const second = match.timestamp_seconds === null || match.timestamp_seconds === undefined
    ? ''
    : String(match.timestamp_seconds);
  return `${match.tracker_id}|${match.matched_keyword}|${second}|${match.quote ?? ''}`;
}
