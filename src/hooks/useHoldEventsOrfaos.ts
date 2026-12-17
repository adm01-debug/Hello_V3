import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { safeParseInt } from '@/lib/safe-number';

/**
 * Diagnostico de `hold_events` incompletos, lido da RPC `hold_events_orfaos`.
 *
 * Contexto (etapa 068): a etapa foi fechada em 05/12 por medicao -- `hold_events`
 * tinha 0 linhas em producao, entao nao havia orfao a tratar. O diagnostico
 * continuava existindo no banco sem nenhuma tela que o mostrasse, ou seja, uma
 * regressao (hold sem `ended_at` voltando a aparecer) passaria despercebida.
 *
 * A funcao de remediacao `hold_events_marcar_orfaos` NAO e chamada aqui de
 * proposito: ela reescreve `ended_at`, `duration_seconds` e `agent_name` das
 * linhas afetadas, e essa decisao e do dono, nao de um botao de painel.
 */
export const HOLD_EVENTS_ORFAOS_KEY = ['hold-events-orfaos'] as const;

export interface HoldEventsOrfaos {
  semSessao: number;
  semFim: number;
  semSessaoESemFim: number;
}

export function useHoldEventsOrfaos() {
  return useQuery({
    queryKey: HOLD_EVENTS_ORFAOS_KEY,
    queryFn: async (): Promise<HoldEventsOrfaos> => {
      const { data, error } = await supabase.rpc('hold_events_orfaos');
      if (error) throw error;
      const linha = Array.isArray(data) ? data[0] : null;
      const asInt = (valor: unknown, context: string) =>
        safeParseInt(valor as number | string | null | undefined, { fallback: 0, context });
      return {
        semSessao: asInt(linha?.sem_sessao, 'HoldEventsOrfaos.sem_sessao'),
        semFim: asInt(linha?.sem_fim, 'HoldEventsOrfaos.sem_fim'),
        semSessaoESemFim: asInt(linha?.sem_sessao_e_fim, 'HoldEventsOrfaos.sem_sessao_e_fim'),
      };
    },
    staleTime: 5 * 60 * 1000,
  });
}
