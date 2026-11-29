/**
 * Etapa 124 (A-126): maquina de estados de `conversations`.
 *
 * O conjunto de estados foi levantado por medicao em producao (sonda de 28/11:
 * `SELECT status, count(*) FROM conversations GROUP BY 1` devolveu apenas
 * `open`) e completado com os estados que o produto ja usa na UI e nos tipos
 * abaixo — nao ha estado inventado.
 */

export const CONVERSATION_STATUSES = ['open', 'pending', 'snoozed', 'closed', 'resolved'] as const;

export type ConversationStatus = (typeof CONVERSATION_STATUSES)[number];

export function ehStatusValido(status: unknown): status is ConversationStatus {
  return typeof status === 'string' && (CONVERSATION_STATUSES as readonly string[]).includes(status);
}

/**
 * Transicoes permitidas. Regra de produto:
 *  - de `open` a conversa pode esperar, ser adiada, encerrar ou ser resolvida;
 *  - de `pending`/`snoozed` volta para `open` ou encerra;
 *  - `closed` e `resolved` so reabrem (para `open`) e **exigem motivo**.
 */
const TRANSICOES: Record<ConversationStatus, ConversationStatus[]> = {
  open: ['pending', 'snoozed', 'closed', 'resolved'],
  pending: ['open', 'closed', 'resolved'],
  snoozed: ['open', 'closed', 'resolved'],
  closed: ['open'],
  resolved: ['open'],
};

/** Estados de onde sair exige justificativa registrada. */
const EXIGE_MOTIVO: ConversationStatus[] = ['closed', 'resolved'];

export interface TransitionCheck {
  ok: boolean;
  motivo?: string;
}

/**
 * Valida a mudanca de status. `naoAlterou` = mesmo status, sempre permitido
 * (o update costuma vir com outros campos junto).
 */
export function canTransition(
  from: string | null | undefined,
  to: string,
  motivo?: string | null,
): TransitionCheck {
  if (!ehStatusValido(to)) {
    return { ok: false, motivo: `Status invalido: ${to}` };
  }
  if (from === to) return { ok: true };
  if (!from) return { ok: true };
  if (!ehStatusValido(from)) {
    return { ok: false, motivo: `Status atual desconhecido: ${from}` };
  }
  if (!TRANSICOES[from].includes(to)) {
    return { ok: false, motivo: `Nao e possivel ir de "${from}" para "${to}"` };
  }
  if (EXIGE_MOTIVO.includes(from) && !motivo?.trim()) {
    return { ok: false, motivo: 'Reabrir uma conversa encerrada exige um motivo' };
  }
  return { ok: true };
}
