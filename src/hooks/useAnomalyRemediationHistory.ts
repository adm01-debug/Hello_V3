import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';

const log = logger.create('useAnomalyRemediationHistory');

/** Janela usada pela edge de remediação para o skip idempotente. */
const WINDOW_HOURS = 24;

export interface RemediationRecord {
  applied_at: string | null;
  outcome: string;
  action_type: string;
}

/** id da anomalia -> última ação registrada dentro da janela. */
export type RemediationHistory = Record<string, RemediationRecord>;

/**
 * Lê `voip_recommendation_actions` para saber quais anomalias já receberam ação.
 * Motivo: a edge recalcula a lista a partir das métricas, então a anomalia continua
 * aparecendo depois de remediada; sem este histórico o cartão oferece "Remediar" de novo
 * e a edge responde `idempotent_skip`.
 */
export function useAnomalyRemediationHistory() {
  return useQuery<RemediationHistory>({
    queryKey: ['voip-anomaly-remediation-history'],
    queryFn: async (): Promise<RemediationHistory> => {
      const since = new Date(Date.now() - WINDOW_HOURS * 3_600_000).toISOString();
      const { data, error } = await supabase
        .from('voip_recommendation_actions')
        .select('recommendation_id, outcome, applied_at, action_type')
        .gte('applied_at', since)
        .order('applied_at', { ascending: false })
        .limit(200);
      if (error) {
        log.error('Falha ao buscar histórico de remediações', error);
        return {};
      }
      const history: RemediationHistory = {};
      for (const row of data ?? []) {
        const id = row.recommendation_id;
        if (!id || history[id]) continue;
        history[id] = {
          applied_at: row.applied_at,
          outcome: row.outcome,
          action_type: row.action_type,
        };
      }
      return history;
    },
    staleTime: 60_000,
  });
}
