import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/**
 * Ranking de qualidade de voz por agente, agregado NO BANCO sobre todas as
 * medicoes da janela (RPC `get_agent_quality_ranking`, SECURITY DEFINER).
 *
 * Existe porque o painel de /admin/voice-quality agrega no cliente a partir de
 * uma amostra das ultimas 500 medicoes: util para ver tendencia, mas nao e o
 * numero da janela inteira. Esta RPC era backend sem consumidor ate 2026-12-17.
 */
export const AGENT_QUALITY_RANKING_KEY = ['agent-quality-ranking'] as const;

export interface AgentQualityRankingRow {
  agent_name: string;
  total_calls: number;
  mos_avg: number | null;
  sla_pct: number | null;
}

export function useAgentQualityRanking(hours: number) {
  return useQuery({
    queryKey: [...AGENT_QUALITY_RANKING_KEY, hours],
    queryFn: async (): Promise<AgentQualityRankingRow[]> => {
      const { data, error } = await supabase.rpc('get_agent_quality_ranking', { p_hours: hours });
      if (error) throw error;
      return (data ?? []) as AgentQualityRankingRow[];
    },
    staleTime: 60_000,
  });
}
