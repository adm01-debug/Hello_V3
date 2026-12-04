/**
 * Vocabulario unico do status do agente (etapa 117 / achado A-034).
 *
 * Antes havia tres listas incompatíveis:
 * - `useAgentStatus` escrevia `available | busy | away | offline`;
 * - `useQueueMetrics` contava `available | busy | on_call | break | away`;
 * - o unico CHECK versionado falava em `online | offline | busy | away | break`.
 *
 * Medido em producao em 2026-12-04: `agents.status` **nao tem nenhum CHECK**
 * (a lista acima era de um `CREATE TABLE` que nao vigora) e a unica linha tem
 * `offline`. Ou seja: valores como `available` e `on_call` eram gravados e
 * contados sem contrato nenhum — o discador podia sempre ver zero disponivel.
 *
 * Conjunto adotado: o do front, que e o que o app realmente escreve.
 * `on_call` e `break` nao sao estados separados — quem esta em chamada esta
 * `busy` e quem esta em pausa esta `away`. A migration `20261204150000`
 * normaliza esses valores, se existirem, antes de criar o CHECK.
 */

export const AGENT_STATUSES = ['available', 'busy', 'away', 'offline'] as const;

export type AgentStatus = (typeof AGENT_STATUSES)[number];

export const AGENT_STATUS_PADRAO: AgentStatus = 'offline';

const APELIDOS: Record<string, AgentStatus> = {
  // estados do vocabulario antigo que nao existem no novo
  online: 'available',
  on_call: 'busy',
  em_chamada: 'busy',
  break: 'away',
  em_pausa: 'away',
  pausa: 'away',
  indisponivel: 'offline',
};

/** Converte qualquer grafia conhecida para o status canonico. */
export function normalizarStatus(bruto: string | null | undefined): AgentStatus {
  if (!bruto) return AGENT_STATUS_PADRAO;
  const chave = bruto.trim().toLowerCase();
  if ((AGENT_STATUSES as readonly string[]).includes(chave)) return chave as AgentStatus;
  return APELIDOS[chave] ?? AGENT_STATUS_PADRAO;
}

/** Status que contam como o agente ocupado (em chamada, em pausa nao). */
export function estaOcupado(status: string | null | undefined): boolean {
  return normalizarStatus(status) === 'busy';
}

/** Status que contam como o agente disponivel para receber chamada. */
export function estaDisponivel(status: string | null | undefined): boolean {
  return normalizarStatus(status) === 'available';
}

export const AGENT_STATUS_LABEL: Record<AgentStatus, string> = {
  available: 'Disponível',
  busy: 'Em chamada',
  away: 'Em pausa',
  offline: 'Offline',
};