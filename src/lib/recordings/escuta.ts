import type { UserRole } from '@/hooks/auth/useAuthState';
import type { Recording } from '@/hooks/useRecordings';

/**
 * Quem pode ouvir cada gravação (decisão do dono em 26/12/2026):
 * atendente ouve as próprias, gestor as da equipe, diretoria e administrador todas.
 *
 * "Diretoria" não é papel do sistema: a diretoria opera com o papel `admin`, que
 * é a mesma lista de acesso da tela em `protectedRoutes.tsx`. Ninguém baixa:
 * o acesso é só de escuta e fica registrado em `audit_logs`.
 */
export type EscopoEscuta = 'proprias' | 'equipe' | 'todas' | 'nenhuma';

/** O que o usuário logado tem para comparar com a gravação. */
export interface IdentidadeEscuta {
  role: UserRole | null | undefined;
  /** `user_profiles.full_name` — é o valor que `call_sessions.agent_name` grava. */
  fullName: string | null | undefined;
  /** `agents.department` do ramo de atendimento vinculado ao login; define a equipe. */
  department?: string | null;
}

/** O que a gravação diz sobre quem atendeu. */
export interface AtendenteGravacao {
  agentName: string | null | undefined;
  /** `agents.department` do ramo de atendimento que atendeu. */
  department?: string | null;
}

export function escopoDeEscuta(role: IdentidadeEscuta['role']): EscopoEscuta {
  switch (role) {
    case 'admin':
      return 'todas';
    case 'supervisor':
      return 'equipe';
    case 'agent':
      return 'proprias';
    default:
      return 'nenhuma';
  }
}

const normalizar = (valor: string | null | undefined) =>
  (valor ?? '').trim().toLowerCase();

/**
 * Gestor enxerga a equipe pelo departamento do seu ramo de atendimento
 * (`agents.department`), comparado ao departamento de quem atendeu. Sem
 * departamento de um dos lados não há equipe para comparar e a gravação fica
 * fora do escopo dele — negar em dúvida é o lado seguro com gravação de cliente.
 * O time também ouve as próprias chamadas (a regra do atendente continua valendo).
 */
export function podeEscutar(
  identidade: IdentidadeEscuta,
  gravacao: AtendenteGravacao,
): boolean {
  const escopo = escopoDeEscuta(identidade.role);
  if (escopo === 'todas') return true;
  if (escopo === 'nenhuma') return false;

  const nome = normalizar(identidade.fullName);
  const ehPropria = nome !== '' && normalizar(gravacao.agentName) === nome;
  if (escopo === 'proprias') return ehPropria;

  const departamento = normalizar(identidade.department);
  const mesmaEquipe = departamento !== '' && normalizar(gravacao.department) === departamento;
  return ehPropria || mesmaEquipe;
}

/**
 * Regra pronta para a lista da tela: o papel e o nome vêm do login, o atendente
 * vem da própria gravação (`atendente_nome`). A linha do banco já restringe por
 * departamento nas outras telas; aqui a escuta por papel é o que a tela aplica.
 */
export function podeEscutarGravacao(
  identidade: IdentidadeEscuta,
  gravacao: Pick<Recording, 'atendente_nome'>,
): boolean {
  return podeEscutar(identidade, { agentName: gravacao.atendente_nome });
}