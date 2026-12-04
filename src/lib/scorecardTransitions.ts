/**
 * Etapa 125 (A-126): maquina de estados de `call_scorecards`.
 *
 * O conjunto foi confrontado com o CHECK criado na etapa 108
 * (`call_scorecards_status_check`: draft | submitted | approved) e com o
 * `CallScorecard["status"]` do hook — nao ha estado inventado.
 */

export const SCORECARD_STATUSES = ['draft', 'submitted', 'approved'] as const;

export type ScorecardStatus = (typeof SCORECARD_STATUSES)[number];

export function ehStatusScorecardValido(status: unknown): status is ScorecardStatus {
  return typeof status === 'string' && (SCORECARD_STATUSES as readonly string[]).includes(status);
}

/**
 * Transicoes permitidas:
 *  - `draft` e enviado (`submitted`) ou aprovado direto por quem revisa;
 *  - `submitted` e aprovado, ou devolvido para rascunho (reabrir a avaliacao);
 *  - `approved` volta para `submitted` (refazer) ou para `draft` (reabrir para o agente).
 */
const TRANSICOES: Record<ScorecardStatus, ScorecardStatus[]> = {
  draft: ['submitted', 'approved'],
  submitted: ['approved', 'draft'],
  approved: ['draft', 'submitted'],
};

export interface ScorecardTransitionCheck {
  ok: boolean;
  motivo?: string;
  /** Transicao acima de avaliador comum: exige admin/supervisor. */
  exigeSupervisor: boolean;
}

/**
 * `draft -> submitted` e o envio pelo proprio avaliado, entao e permitido a
 * qualquer agente. Toda transicao a partir de `submitted` ou `approved` mexe
 * em avaliacao ja enviada e exige admin/supervisor (etapa 108: so supervisor
 * avalia). A policy do banco ja restringe escrita a admin/supervisor; o front
 * recusa antes para dar a mensagem certa em vez de "sem permissao".
 */
export function canTransitionScorecard(
  from: unknown,
  to: unknown,
): ScorecardTransitionCheck {
  if (!ehStatusScorecardValido(to)) {
    return { ok: false, motivo: `Status invalido: ${String(to)}`, exigeSupervisor: false };
  }
  if (!ehStatusScorecardValido(from)) {
    return { ok: false, motivo: `Status atual desconhecido: ${String(from)}`, exigeSupervisor: false };
  }
  if (from === to) return { ok: true, exigeSupervisor: false };
  if (!TRANSICOES[from].includes(to)) {
    return {
      ok: false,
      motivo: `Nao e possivel ir de "${from}" para "${to}"`,
      exigeSupervisor: false,
    };
  }
  const exigeSupervisor = !(from === 'draft' && to === 'submitted');
  return { ok: true, exigeSupervisor };
}