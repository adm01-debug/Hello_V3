/**
 * Login, ramal e pessoa do Departamento Pessoal: quem é quem no Hello.
 *
 * O DP é o dono da pessoa (`rh_colaboradores_espelho`, somente leitura). Aqui só se guarda a ligação, por
 * `vincular_login_ramal_pessoa`: tudo ou nada, só administrador, com auditoria. Ela decide quem ouve cada gravação.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { ColaboradorEspelho } from '@/hooks/useColaboradores';

export interface LoginVinculo {
  id: string;
  email: string;
  nome: string;
  papel: string | null;
  ramalId: string | null;
  pessoaId: string | null;
}

export interface RamalVinculo {
  id: string;
  nome: string;
  numero: string;
  pessoaId: string | null;
}

export type SituacaoVinculo = 'completo' | 'falta_ramal' | 'falta_pessoa' | 'sem_vinculo' | 'desligado' | 'fora_do_dp';

/** O banco considera a pessoa do login e, na falta dela, a do ramal. */
export function pessoaEfetiva(login: Pick<LoginVinculo, 'ramalId' | 'pessoaId'>, ramais: RamalVinculo[]): string | null {
  return login.pessoaId ?? ramais.find((r) => r.id === login.ramalId)?.pessoaId ?? null;
}

export function situacaoDoVinculo(
  login: Pick<LoginVinculo, 'ramalId' | 'pessoaId'>,
  ramais: RamalVinculo[],
  pessoas: Pick<ColaboradorEspelho, 'origem_id' | 'status'>[],
): SituacaoVinculo {
  const pessoaId = pessoaEfetiva(login, ramais);
  if (!pessoaId) return login.ramalId ? 'falta_pessoa' : 'sem_vinculo';
  const pessoa = pessoas.find((p) => p.origem_id === pessoaId);
  if (!pessoa) return 'fora_do_dp';
  if (pessoa.status === 'desligado') return 'desligado';
  return login.ramalId ? 'completo' : 'falta_ramal';
}

export function useVinculosPessoas() {
  return useQuery({
    queryKey: ['vinculos-pessoas'],
    queryFn: async (): Promise<{ logins: LoginVinculo[]; ramais: RamalVinculo[] }> => {
      const [logins, ramais] = await Promise.all([
        supabase
          .from('user_profiles')
          .select('id, email, full_name, role, agent_id, colaborador_origem_id')
          .order('full_name', { ascending: true, nullsFirst: false }),
        supabase.from('agents').select('id, name, extension, colaborador_origem_id').order('extension', { ascending: true }),
      ]);
      if (logins.error) throw logins.error;
      if (ramais.error) throw ramais.error;
      return {
        logins: (logins.data ?? []).map((l) => ({
          id: l.id,
          email: l.email,
          nome: l.full_name?.trim() || l.email,
          papel: l.role,
          ramalId: l.agent_id,
          pessoaId: l.colaborador_origem_id,
        })),
        ramais: (ramais.data ?? []).map((r) => ({
          id: r.id,
          nome: r.name,
          numero: r.extension,
          pessoaId: r.colaborador_origem_id,
        })),
      };
    },
    staleTime: 60 * 1000,
  });
}

/** O ramal já tem gravações: quem ficar ligado a ele passa a ouvi-las, então o banco pede confirmação. */
export const PEDE_CONFIRMACAO = 'VG001';

export function mensagemDoErro(erro: { code?: string; message?: string }): string {
  switch (erro.code) {
    case '42501':
      return 'Só administrador liga login, ramal e pessoa.';
    case '23505':
      return /ramal/i.test(erro.message ?? '')
        ? 'Este ramal já está ligado a outro login.'
        : 'Esta pessoa já está ligada a outro login.';
    case '22023':
      return 'Pessoa desligada no Departamento Pessoal não recebe vínculo.';
    case 'PGRST202':
      return 'Esta ligação ainda não está disponível no banco.';
    default:
      return erro.message || 'Falha desconhecida';
  }
}

export function useVincularLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { loginId: string; ramalId: string | null; pessoaId: string | null; confirmar?: boolean }) => {
      const { error } = await supabase.rpc('vincular_login_ramal_pessoa', {
        p_login: v.loginId,
        p_ramal: v.ramalId as string,
        p_pessoa: v.pessoaId as string,
        p_confirmar: v.confirmar ?? false,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vinculos-pessoas'] });
      qc.invalidateQueries({ queryKey: ['extensions-overview'] });
    },
  });
}
