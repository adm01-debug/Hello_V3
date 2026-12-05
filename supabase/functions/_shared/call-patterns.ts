// Etapa 248 — agregação do histórico de chamadas por contato.
//
// Antes, `compute-best-time` buscava até 500 linhas por contato (200 contatos → até
// 200 consultas) e agrupava no TypeScript. Hoje a contagem por hora/dia vem pronta da
// RPC `call_patterns_by_contact`, e este módulo só monta o registro. As funções de
// agregação em memória continuam aqui: são o contrato testado e a referência para
// comparar o resultado da RPC.
//
// Hora e dia são os do fuso da operação (etapa 116): `getHours()` no Deno é UTC e
// devolvia 3 horas de erro no Brasil.

export interface CallSample {
  started_at: string;
  duration_seconds: number | null;
  status: string | null;
}

export interface Bucket {
  attempts: number;
  answered: number;
}

export interface PatternRow {
  contact_id: string;
  hour_bucket: number;
  day_bucket: number;
  attempts: number | string;
  answered: number | string;
  last_attempt_at: string | null;
  last_answered_at: string | null;
  avg_answered_seconds: number | string | null;
}

export interface ContactPattern {
  contact_id: string;
  best_hour: number | null;
  best_day_of_week: number | null;
  answer_rate: number;
  total_attempts: number;
  total_answered: number;
  avg_call_duration_seconds: number;
  hourly_distribution: Record<number, Bucket>;
  daily_distribution: Record<number, Bucket>;
  last_attempt_at: string | null;
  last_answered_at: string | null;
  computed_at: string;
  timezone: string;
}

const MIN_ATTEMPTS_FOR_BEST = 2;
export const ANSWERED_MIN_SECONDS = 5;

export function answeredCall(sample: CallSample): boolean {
  return (sample.duration_seconds ?? 0) > ANSWERED_MIN_SECONDS && sample.status !== 'failed';
}

function hourAndDay(iso: string, timeZone: string): { hour: number; day: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: '2-digit',
    hourCycle: 'h23',
    weekday: 'short',
  }).formatToParts(new Date(iso));
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const weekday = parts.find((p) => p.type === 'weekday')?.value ?? 'Sun';
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(weekday);
  return { hour: hour % 24, day: day < 0 ? 0 : day };
}

/** Maior taxa com pelo menos 2 tentativas; empate fica com a primeira chave numérica. */
export function pickBest(distribution: Record<number, Bucket>): number | null {
  let best: number | null = null;
  let bestRate = 0;
  for (const key of Object.keys(distribution)) {
    const bucket = distribution[Number(key)];
    if (bucket.attempts < MIN_ATTEMPTS_FOR_BEST) continue;
    const rate = bucket.answered / bucket.attempts;
    if (rate > bestRate) {
      bestRate = rate;
      best = Number(key);
    }
  }
  return best;
}

export function aggregateContact(
  contactId: string,
  samples: CallSample[],
  timeZone: string,
  computedAt = new Date().toISOString(),
): ContactPattern | null {
  if (samples.length === 0) return null;

  const hourly: Record<number, Bucket> = {};
  const daily: Record<number, Bucket> = {};
  let totalAnswered = 0;
  let totalDuration = 0;
  let lastAttemptAt: string | null = null;
  let lastAnsweredAt: string | null = null;

  for (const sample of samples) {
    const { hour, day } = hourAndDay(sample.started_at, timeZone);
    hourly[hour] = hourly[hour] ?? { attempts: 0, answered: 0 };
    daily[day] = daily[day] ?? { attempts: 0, answered: 0 };
    hourly[hour].attempts++;
    daily[day].attempts++;

    if (answeredCall(sample)) {
      hourly[hour].answered++;
      daily[day].answered++;
      totalAnswered++;
      totalDuration += sample.duration_seconds ?? 0;
      if (!lastAnsweredAt || sample.started_at > lastAnsweredAt) lastAnsweredAt = sample.started_at;
    }
    if (!lastAttemptAt || sample.started_at > lastAttemptAt) lastAttemptAt = sample.started_at;
  }

  return {
    contact_id: contactId,
    best_hour: pickBest(hourly),
    best_day_of_week: pickBest(daily),
    answer_rate: parseFloat((totalAnswered / samples.length).toFixed(4)), // safe-numeric-ok: divisão limitada a [0,1] e arredondada em 4 casas
    total_attempts: samples.length,
    total_answered: totalAnswered,
    avg_call_duration_seconds: totalAnswered > 0 ? Math.round(totalDuration / totalAnswered) : 0,
    hourly_distribution: hourly,
    daily_distribution: daily,
    last_attempt_at: lastAttemptAt,
    last_answered_at: lastAnsweredAt,
    computed_at: computedAt,
    timezone: timeZone,
  };
}

/**
 * Monta o registro a partir das linhas agrupadas da RPC `call_patterns_by_contact`.
 *
 * A média de duração é reconstruída a partir da média das atendidas de cada linha
 * (`média × atendidas`), então a soma não depende de carregar as chamadas uma a uma.
 * Contatos sem nenhuma linha não geram registro.
 */
export function patternFromRows(
  contactId: string,
  rows: PatternRow[],
  timeZone: string,
  computedAt = new Date().toISOString(),
): ContactPattern | null {
  if (rows.length === 0) return null;

  const hourly: Record<number, Bucket> = {};
  const daily: Record<number, Bucket> = {};
  let totalAttempts = 0;
  let totalAnswered = 0;
  let durationSum = 0;
  let lastAttemptAt: string | null = null;
  let lastAnsweredAt: string | null = null;

  for (const row of rows) {
    const attempts = Number(row.attempts) || 0;
    const answered = Number(row.answered) || 0;
    hourly[row.hour_bucket] = hourly[row.hour_bucket] ?? { attempts: 0, answered: 0 };
    daily[row.day_bucket] = daily[row.day_bucket] ?? { attempts: 0, answered: 0 };
    hourly[row.hour_bucket].attempts += attempts;
    daily[row.day_bucket].attempts += attempts;
    hourly[row.hour_bucket].answered += answered;
    daily[row.day_bucket].answered += answered;
    totalAttempts += attempts;
    totalAnswered += answered;
    if (answered > 0 && row.avg_answered_seconds !== null) {
      durationSum += Number(row.avg_answered_seconds) * answered;
    }
    if (row.last_attempt_at && (!lastAttemptAt || row.last_attempt_at > lastAttemptAt)) {
      lastAttemptAt = row.last_attempt_at;
    }
    if (row.last_answered_at && (!lastAnsweredAt || row.last_answered_at > lastAnsweredAt)) {
      lastAnsweredAt = row.last_answered_at;
    }
  }

  if (totalAttempts === 0) return null;

  return {
    contact_id: contactId,
    best_hour: pickBest(hourly),
    best_day_of_week: pickBest(daily),
    answer_rate: parseFloat((totalAnswered / totalAttempts).toFixed(4)), // safe-numeric-ok: divisão limitada a [0,1] e arredondada em 4 casas
    total_attempts: totalAttempts,
    total_answered: totalAnswered,
    avg_call_duration_seconds: totalAnswered > 0 ? Math.round(durationSum / totalAnswered) : 0,
    hourly_distribution: hourly,
    daily_distribution: daily,
    last_attempt_at: lastAttemptAt,
    last_answered_at: lastAnsweredAt,
    computed_at: computedAt,
    timezone: timeZone,
  };
}