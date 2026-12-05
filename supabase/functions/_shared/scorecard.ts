/**
 * Rubrica unica dos scorecards (etapa 107 / achado A-029).
 *
 * Antes desta extracao havia duas implementacoes da mesma conta:
 * - `score-call` dividia pelo maximo de TODOS os criterios do template;
 * - `auto-scorecard` dividia so pelos criterios EFETIVAMENTE pontuados.
 * A mesma chamada recebia percentuais diferentes conforme a rota, e um
 * criterio em branco baixava injustamente a nota na rota `score-call`.
 *
 * Denominador escolhido: somente os criterios pontuados. Um criterio que o
 * avaliador (humano ou IA) nao pode julgar nao deve contar contra o agente.
 *
 * Data de corte: 2026-12-04. Scorecards gravados antes disso mantem a nota
 * calculada pela formula antiga — nao houve recalculo em massa (nota de
 * desempenho de agente e dado sensivel e isso e decisao do dono).
 */

export interface ScorecardCriterion {
  id: string;
  max_score: number;
  weight: number;
}

export interface ScorecardResponse {
  criterion_id: string;
  score: number;
}

export interface ScorecardScore {
  total: number;
  max: number;
  /** Respostas usadas no calculo, com a nota ja limitada ao maximo do criterio. */
  validos: ScorecardResponse[];
  /** Percentual 0-100. `null` quando nenhum criterio foi pontuado. */
  percentual: number | null;
}

/**
 * Soma ponderada das respostas, limitando cada nota ao `max_score` do criterio
 * (a IA pode devolver nota acima do maximo) e ignorando criterios desconhecidos.
 */
export function computeScore(
  criteria: ScorecardCriterion[],
  responses: ScorecardResponse[],
): ScorecardScore {
  const byId = new Map(criteria.map((c) => [c.id, c]));
  let total = 0;
  let max = 0;
  const validos: ScorecardResponse[] = [];

  for (const r of responses) {
    const crit = byId.get(r.criterion_id);
    if (!crit) continue;
    const peso = Number(crit.weight) || 0;
    const teto = Number(crit.max_score) || 0;
    // safe-numeric-ok: valor ja validado por schema Zod ou vindo de linha do DB tipada
    const clamped = Math.max(0, Math.min(teto, Number(r.score) || 0));
    total += clamped * peso;
    max += teto * peso;
    validos.push({ criterion_id: crit.id, score: clamped });
  }

  // Peso zero ou nenhuma resposta: nao existe percentual, nao existe 0/0.
  const percentual = max > 0 ? Math.round((total / max) * 10000) / 100 : null;

  return { total: Number(total.toFixed(2)), max: Number(max.toFixed(2)), validos, percentual };
}