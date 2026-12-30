/**
 * Ligação não se apaga: sai das telas com motivo e autor, e pode voltar. O banco decide quem pode (gestor da
 * equipe e administrador) e guarda cada passo na auditoria.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface LigacaoArquivada {
  ligacao_id: string;
  cliente_nome: string | null;
  telefone: string | null;
  atendente_nome: string | null;
  iniciada_em: string;
  duracao_segundos: number | null;
  arquivada_em: string;
  arquivada_por_nome: string | null;
  motivo: string;
}

/** O banco exige de 5 a 500 letras, sem contar espaços nas pontas. */
export const motivoValido = (motivo: string) => {
  const tamanho = motivo.trim().length;
  return tamanho >= 5 && tamanho <= 500;
};

export function mensagemDeArquivo(erro: { code?: string; message?: string }): string {
  switch (erro.code) {
    case '42501':
      return 'Só o gestor da equipe ou um administrador pode fazer isto.';
    case '22023':
      return 'Escreva o motivo, com pelo menos 5 letras.';
    case '55000':
      return /andamento/i.test(erro.message ?? '')
        ? 'A ligação ainda está em andamento.'
        : 'Alguém já fez isto. Atualize a lista.';
    default:
      return erro.message || 'Falha desconhecida';
  }
}

export function useLigacoesArquivadas(ativo: boolean) {
  return useQuery({
    queryKey: ['ligacoes-arquivadas'],
    enabled: ativo,
    queryFn: async (): Promise<LigacaoArquivada[]> => {
      const { data, error } = await supabase.rpc('ligacoes_arquivadas');
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useMudarArquivo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ ligacaoId, motivo, arquivar }: { ligacaoId: string; motivo: string; arquivar: boolean }) => {
      const { error } = await supabase.rpc(arquivar ? 'ligacao_arquivar' : 'ligacao_reabrir', {
        p_ligacao: ligacaoId,
        p_motivo: motivo.trim(),
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ligacoes-arquivadas'] }),
  });
}
