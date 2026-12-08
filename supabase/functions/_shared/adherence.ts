// Etapa 296 - Aderencia a escala calculada de historico real.
//
// `compute-adherence` lia `agent_status_history` (tabela inexistente),
// `statusHistory` vinha nulo e o codigo caia em "assume aderencia total":
// 100% para todo agente, todo dia. A tabela passou a existir com gatilho em
// `agents.status` (migration 20261209180000); esta modulo faz a conta.
//
// Regras:
// - So conta tempo dentro da janela da escala, cortada em `now` quando o turno
//   ainda esta em andamento (senao o painel acusaria falta de quem esta
//   trabalhando agora).
// - `break_minutes` e descontado proporcionalmente a janela considerada.
// - `available`/`busy` contam como presenca; `away` acima de 15 min vira
//   desvio; `offline` dentro da escala tambem.
// - Agente sem nenhum ponto de historico devolve `adherence_percent: null`
//   (nunca 0% nem 100%): faltar dado nao e evidencia de nada.

export const ADHERENCE_PRESENT_STATUSES = ['available', 'busy'];
export const ADHERENCE_AWAY_TOLERANCE_MINUTES = 15;
export const ADHERENCE_OFFLINE_TOLERANCE_MINUTES = 5;

export interface AdherenceShift {
  agent_name: string;
  start_time: string;
  end_time: string;
  break_minutes?: number | null;
}

export interface AdherenceStatusPoint {
  status: string;
  changed_at: string;
}

export interface AdherenceDeviation {
  type: 'away_too_long' | 'offline_during_shift';
  minutes: number;
}

export interface ShiftAdherence {
  scheduled_minutes: number;
  actual_minutes: number;
  adherence_percent: number | null;
  deviations: AdherenceDeviation[];
  has_history: boolean;
  in_progress: boolean;
}

const minutesBetween = (fromMs: number, toMs: number) => Math.max(0, (toMs - fromMs) / 60000);

export function shiftWindow(shift: AdherenceShift, now: Date): { from: number; to: number; inProgress: boolean } {
  const start = new Date(shift.start_time).getTime();
  const end = new Date(shift.end_time).getTime();
  const nowMs = now.getTime();
  return { from: start, to: Math.min(end, nowMs), inProgress: nowMs < end };
}

/**
 * Historico deve vir ordenado por `changed_at` e pode incluir o ultimo ponto
 * anterior ao inicio do turno (o status vigente quando a escala comecou).
 */
export function computeShiftAdherence(
  shift: AdherenceShift,
  history: AdherenceStatusPoint[],
  now: Date,
): ShiftAdherence {
  const { from, to, inProgress } = shiftWindow(shift, now);
  const totalShiftMinutes = minutesBetween(new Date(shift.start_time).getTime(), new Date(shift.end_time).getTime());
  const windowMinutes = minutesBetween(from, to);
  const breakMinutes = Math.max(0, shift.break_minutes ?? 0);
  const breakShare = totalShiftMinutes > 0 ? breakMinutes * (windowMinutes / totalShiftMinutes) : 0;
  const scheduledMinutes = Math.max(0, Math.round(windowMinutes - breakShare));

  const points = [...history]
    .filter((p) => p && p.status)
    .map((p) => ({ status: p.status.toLowerCase(), at: new Date(p.changed_at).getTime() }))
    .filter((p) => Number.isFinite(p.at) && p.at <= to)
    .sort((a, b) => a.at - b.at);

  if (points.length === 0 || windowMinutes <= 0) {
    return {
      scheduled_minutes: scheduledMinutes,
      actual_minutes: 0,
      adherence_percent: null,
      deviations: [],
      has_history: false,
      in_progress: inProgress,
    };
  }

  const timeline: Array<{ status: string; at: number }> = [];
  const lastBefore = [...points].reverse().find((p) => p.at <= from);
  timeline.push({ status: lastBefore?.status ?? points[0].status, at: from });
  for (const p of points) {
    if (p.at > from) timeline.push(p);
  }
  if (timeline.length === 1) timeline.push({ status: timeline[0].status, at: to });

  let actualMinutes = 0;
  const deviations: AdherenceDeviation[] = [];

  for (let i = 0; i < timeline.length; i++) {
    const cur = timeline[i];
    const segEnd = i + 1 < timeline.length ? timeline[i + 1].at : to;
    const dur = minutesBetween(cur.at, segEnd);
    if (dur <= 0) continue;

    if (ADHERENCE_PRESENT_STATUSES.includes(cur.status)) {
      actualMinutes += dur;
    } else if (cur.status === 'away' && dur > ADHERENCE_AWAY_TOLERANCE_MINUTES) {
      deviations.push({ type: 'away_too_long', minutes: Math.round(dur) });
    } else if (cur.status === 'offline' && dur > ADHERENCE_OFFLINE_TOLERANCE_MINUTES) {
      deviations.push({ type: 'offline_during_shift', minutes: Math.round(dur) });
    }
  }

  const roundedScheduled = scheduledMinutes;
  const roundedActual = Math.round(actualMinutes);

  return {
    scheduled_minutes: roundedScheduled,
    actual_minutes: roundedActual,
    adherence_percent: roundedScheduled > 0 ? Math.round((roundedActual / roundedScheduled) * 100) : null,
    deviations,
    has_history: true,
    in_progress: inProgress,
  };
}

export function mergeShiftAdherences(parts: ShiftAdherence[]): ShiftAdherence {
  const scheduled = parts.reduce((sum, p) => sum + p.scheduled_minutes, 0);
  const actual = parts.reduce((sum, p) => sum + p.actual_minutes, 0);
  return {
    scheduled_minutes: scheduled,
    actual_minutes: actual,
    adherence_percent: scheduled > 0 ? Math.round((actual / scheduled) * 100) : null,
    deviations: parts.flatMap((p) => p.deviations),
    has_history: parts.some((p) => p.has_history),
    in_progress: parts.some((p) => p.in_progress),
  };
}
