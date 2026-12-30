/**
 * Colaboradores da Promo Brindes — espelho do Departamento Pessoal V3.
 *
 * O DP e o dono do dado. Esta tela le `rh_colaboradores_espelho`, que a rotina
 * `rh_espelho_sincronizar()` mantem de hora em hora (cron
 * `sync-colaboradores-dp-hourly`; a edge de mesmo nome foi arquivada em
 * `docs/arquivo/edges/` quando o projeto bateu no teto de 100 funcoes). Nada
 * aqui edita cadeira, cargo ou nome: o vinculo `colaborador_origem_id` e o id do DP.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

export interface ColaboradorEspelho {
  origem_id: string;
  nome: string;
  nome_social: string | null;
  cargo: string;
  departamento: string | null;
  matricula: string | null;
  email: string | null;
  status: 'ativo' | 'ferias' | 'afastado' | 'desligado' | 'pendente' | string;
  data_admissao: string | null;
  data_desligamento: string | null;
  cargo_nivel: string | null;
  cargo_cbo: string | null;
  sincronizado_em: string | null;
  sincronizacao_erro: string | null;
}

export function useColaboradores() {
  return useQuery({
    queryKey: ['rh', 'colaboradores-espelho'],
    queryFn: async (): Promise<ColaboradorEspelho[]> => {
      const { data, error } = await supabase
        .from('rh_colaboradores_espelho')
        .select(
          'origem_id, nome, nome_social, cargo, departamento, matricula, email, status, data_admissao, data_desligamento, cargo_nivel, cargo_cbo, sincronizado_em, sincronizacao_erro',
        )
        .order('nome', { ascending: true });
      if (error) throw error;
      return (data ?? []) as ColaboradorEspelho[];
    },
    staleTime: 10 * 60 * 1000,
  });
}

/** Cargo e departamento de um colaborador pelo id do DP, para usar em badges. */
export function useColaborador(origemId: string | null | undefined) {
  const { data, ...resto } = useColaboradores();
  return {
    colaborador: origemId ? data?.find((c) => c.origem_id === origemId) ?? null : null,
    ...resto,
  };
}

export interface EstadoEspelhoColaboradores {
  origem_max_atualizado_em: string | null;
  origem_total: number | null;
  sincronizado_em: string | null;
  verificado_em: string | null;
  ultimo_erro: string | null;
}

/** Marca d''agua da sincronização: quando rodou por último e qual foi o último erro. */
export function useEstadoEspelhoColaboradores() {
  return useQuery({
    queryKey: ['rh', 'colaboradores-espelho-estado'],
    queryFn: async (): Promise<EstadoEspelhoColaboradores | null> => {
      const { data, error } = await supabase
        .from('rh_colaboradores_espelho_estado')
        .select('origem_max_atualizado_em, origem_total, sincronizado_em, verificado_em, ultimo_erro')
        .maybeSingle();
      if (error) throw error;
      return (data as EstadoEspelhoColaboradores | null) ?? null;
    },
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Vincula (ou desvincula) um ramal ao colaborador do DP. O DP continua dono do
 * nome e do cargo; aqui só se aponta qual pessoa é aquele ramal.
 */
export function useVincularColaborador() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      agentId,
      origemId,
      rotulo,
    }: {
      agentId: string;
      origemId: string | null;
      rotulo: string;
    }) => {
      const { error } = await supabase
        .from('agents')
        .update({ colaborador_origem_id: origemId })
        .eq('id', agentId);
      if (error) throw error;
      // Auditoria é acessória: o vínculo já foi gravado, falha no log não reverte.
      const { error: auditError } = await supabase.rpc('log_audit_event', {
        p_action: origemId ? 'agent_link_colaborador' : 'agent_unlink_colaborador',
        p_resource_type: 'agent',
        p_resource_id: agentId,
        p_details: { colaborador_origem_id: origemId, rotulo } as Json,
      });
      if (auditError) console.warn('agent_link_colaborador: auditoria', auditError.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['extensions-overview'] });
    },
  });
}
