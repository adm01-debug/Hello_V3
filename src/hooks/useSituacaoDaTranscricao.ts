/** Situação da transcrição de cada gravação da tela: `pronta`, `enviando`, `falhou`, `sem_texto` ou `sem_fala`. */
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';

// O filtro vai no endereço do pedido, que tem tamanho limitado.
const POR_PEDIDO = 100;

/** @param momento muda quando uma transcrição começa ou termina, para buscar de novo. */
export function useSituacaoDaTranscricao(gravacoes: string[], momento: string | null) {
  const { data } = useQuery({
    queryKey: ['situacao-da-transcricao', gravacoes, momento],
    enabled: gravacoes.length > 0,
    placeholderData: (anterior) => anterior,
    retry: false,
    queryFn: async () => {
      const mapa: Record<string, string> = {};
      for (let i = 0; i < gravacoes.length; i += POR_PEDIDO) {
        const { data: linhas, error } = await supabase
          .from('gravacao_transcricoes')
          .select('gravacao_id, situacao')
          .in('gravacao_id', gravacoes.slice(i, i + POR_PEDIDO));
        // A marca é um complemento: sem ela a lista continua inteira.
        if (error) { logger.warn('Situação da transcrição não carregada', error); return mapa; }
        for (const l of linhas ?? []) mapa[l.gravacao_id] = l.situacao;
      }
      return mapa;
    },
  });
  return data ?? {};
}
