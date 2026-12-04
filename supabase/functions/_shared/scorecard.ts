/**
 * Rubrica do scorecard — fonte unica das duas rotas que avaliam chamada.
 *
 * Antes da etapa 107 cada edge tinha a sua conta:
 *   score-call/index.ts      dividia pelo maximo de TODOS os criterios;
 *   auto-scorecard/index.ts  dividia so pelos criterios que a IA respondeu.
 * A mesma chamada recebia percentuais diferentes conforme a rota, e pela
 * `score-call` um criterio que a IA nao julgou baixava injustamente a nota.
 *
 * Decisao (etapa 107): o denominador e a soma dos criterios EFETIVAMENTE
 * pontuados. Um criterio que o avaliador nao pode julgar nao conta contra o
 * agente. Nota acima do `max_score` e limitada ao `max_score`.
 *
 * Data de corte: 2026-12-05. Scorecards gravados antes disso mantem a nota
 * calculada pela formula antiga — nao ha recálculo em massa, porque nota de
 * desempenho de pessoa e dado sensivel (decisao registrada na etapa 107).
 */

export interface ScorecardCriterion {
  id: string;
  weight: number;
  max_score: number;
}

export interface ScorecardResponse {
  criterion_id: string;
  score: number;
  comment?: string;
}

export interface ScorecardScore {
  total: number;
  max: number;
  /** Percentual 0-100 do total sobre o maximo pontuado. 0 quando nada foi pontuado. */
  percent: number;
  /** Respostas validas: criterio existente e nota limitada ao maximo. */
  responses: Array<{ criterion_id: string; score: number; comment: string }>;
}

/**
 * Calcula a nota de um scorecard.
 *
 * - Resposta de criterio que nao existe no template e descartada.
 * - Nota negativa vira 0; acima do `max_score` vira `max_score`;
 *   nao-numerica vira 0.
 * - `max` soma so os criterios com resposta valida.
 */
export function computeScorecard(
  responses: ReadonlyArray<ScorecardResponse>,
  criteria: ReadonlyArray<ScorecardCriterion>,
): ScorecardScore {
  const byId = new Map(criteria.map((c) => [c.id, c]));
  let total = 0;
  let max = 0;
  const valid: Array<{ criterion_id: string; score: number; comment: string }> = [];

  for (const r of responses) {
    const crit = byId.get(r.criterion_id);
    if (!crit) continue;
    const maxScore = Number(crit.max_score); // safe-numeric-ok: coluna numerica do banco
    const weight = Number(crit.weight); // safe-numeric-ok: coluna numerica do banco
    const clamped = Math.max(0, Math.min(maxScore, Number(r.score) || 0)); // safe-numeric-ok: clamp defensivo da nota da IA
    total += clamped * weight;
    max += maxScore * weight;
    valid.push({
      criterion_id: crit.id,
      score: clamped,
      comment: (r.comment ?? "").slice(0, 500),
    });
  }

  return {
    total,
    max,
    percent: max > 0 ? (total / max) * 100 : 0,
    responses: valid,
  };
}
