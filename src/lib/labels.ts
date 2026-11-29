/**
 * Etapa 279 — texto que o usuario le.
 * Um papel do sistema chamado `supervisor` aparece como "Supervisor" em toda a
 * interface, e o caminho que ele tentou abrir aparece com nome legivel, nao como
 * `/audit-logs`. Fonte unica: o que estiver aqui e o que todas as telas mostram.
 */
import type { UserRole } from '@/hooks/useAuth';

const ROTULO_PAPEL: Record<UserRole, string> = {
  admin: 'Administrador',
  supervisor: 'Supervisor',
  agent: 'Agente',
  viewer: 'Visualizador',
};

export function rotuloPapel(papel: UserRole | string | null | undefined): string {
  if (!papel) return 'sem papel definido';
  return ROTULO_PAPEL[papel as UserRole] ?? String(papel);
}

/** Junta papeis em frase natural: "Administrador", "Supervisor ou Administrador". */
export function rotuloPapeis(papeis: readonly string[] | null | undefined): string {
  if (!papeis || papeis.length === 0) return 'perfil autorizado';
  const nomes = papeis.map((p) => rotuloPapel(p));
  if (nomes.length === 1) return nomes[0];
  return `${nomes.slice(0, -1).join(', ')} ou ${nomes[nomes.length - 1]}`;
}

const ROTULO_ROTA: Record<string, string> = {
  '/': 'Painel inicial',
  '/audit-logs': 'Registro de auditoria',
  '/roles': 'Papéis e permissões',
  '/permissions': 'Permissões',
  '/security-report': 'Relatório de segurança',
  '/security-monitoring': 'Monitoramento de segurança',
  '/ip-whitelist': 'Lista de IPs liberados',
  '/blocked-access-logs': 'Acessos bloqueados',
  '/users': 'Usuários',
  '/settings': 'Configurações',
  '/reports': 'Relatórios',
  '/executive': 'Painel executivo',
  '/executive-dashboard': 'Painel executivo',
  '/dialer': 'Discador',
  '/queues': 'Filas de atendimento',
  '/queue-dashboard': 'Painel de filas',
  '/ring-groups': 'Grupos de toque',
  '/call-park': 'Estacionamento de chamada',
  '/blf-board': 'Painel de ramais',
  '/recordings': 'Gravações',
  '/coaching': 'Coaching',
  '/cadences': 'Cadências',
  '/battle-cards': 'Cards de atendimento',
  '/external-recordings-import': 'Importação de gravações externas',
  '/hold-metrics': 'Métricas de espera',
  '/hold-alerts': 'Alertas de espera',
  '/hold-alert-settings': 'Configuração de alertas de espera',
  '/agent-ranking': 'Ranking de agentes',
  '/analytics': 'Análises de chamadas',
  '/call-analytics': 'Análises de chamadas',
};

/**
 * Nome legivel da tela tentada. Caminho desconhecido cai num texto generico —
 * nunca vaza a existencia de uma tela que o usuario nao poderia ver, porque ele
 * ja tentou abri-la.
 */
export function rotuloRota(caminho: string | null | undefined): string {
  if (!caminho) return 'esta página';
  const limpo = caminho.split('?')[0].replace(/\/+$/, '') || '/';
  if (ROTULO_ROTA[limpo]) return ROTULO_ROTA[limpo];
  const termo = limpo.split('/').filter(Boolean).pop();
  if (!termo) return 'esta página';
  return termo.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
}