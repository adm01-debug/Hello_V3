import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';

const log = logger.create('useOptimisticLockConflicts');

/** Quantas ocorrencias recentes a tela lista. */
const RECENT_CONFLICTS_LIMIT = 50;

export type ConflictPeriod = '24h' | '7d' | '30d';

export interface OptimisticLockConflict {
  id: string;
  table_name: string;
  record_id: string;
  user_id: string | null;
  client_version: number | null;
  current_version: number | null;
  attempted_at: string;
}

export interface ConflictStats {
  total: number;
  topTables: Array<{ table_name: string; count: number }>;
  topUsers: Array<{ user_id: string; count: number }>;
  timeline: Array<{ date: string; count: number }>;
  recent: OptimisticLockConflict[];
}

const periodToHours = (p: ConflictPeriod): number => {
  if (p === '24h') return 24;
  if (p === '7d') return 24 * 7;
  return 24 * 30;
};

export function useOptimisticLockConflicts(period: ConflictPeriod = '24h', tableFilter?: string) {
  return useQuery<ConflictStats>({
    queryKey: ['optimistic-lock-conflicts', period, tableFilter ?? 'all'],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const since = new Date(Date.now() - periodToHours(period) * 3600 * 1000).toISOString();

      // Etapa 238: antes eram ate 1.000 linhas para o navegador montar total,
      // top 5 tabelas, top 5 usuarios e serie diaria — acima do teto do
      // PostgREST o "total" era o tamanho da amostra. Agora os numeros vem
      // prontos do banco e so as 50 ocorrencias recentes sao lidas como linha.
      const [statsRes, recentRes] = await Promise.all([
        supabase.rpc('get_optimistic_lock_stats', {
          p_since: since,
          p_table: tableFilter && tableFilter !== 'all' ? tableFilter : null,
        }),
        (() => {
          let recentQuery = supabase
            .from('optimistic_lock_conflicts')
            .select('*')
            .gte('attempted_at', since)
            .order('attempted_at', { ascending: false })
            .order('id', { ascending: false })
            .range(0, RECENT_CONFLICTS_LIMIT - 1);
          if (tableFilter && tableFilter !== 'all') {
            recentQuery = recentQuery.eq('table_name', tableFilter);
          }
          return recentQuery;
        })(),
      ]);

      if (statsRes.error) {
        log.error('Falha ao buscar conflitos', statsRes.error);
        throw statsRes.error;
      }
      if (recentRes.error) {
        log.error('Falha ao buscar conflitos recentes', recentRes.error);
        throw recentRes.error;
      }

      const stats = (statsRes.data ?? {}) as {
        total?: number | string;
        top_tables?: Array<{ table_name: string; count: number | string }>;
        top_users?: Array<{ user_id: string; count: number | string }>;
        timeline?: Array<{ date: string; count: number | string }>;
      };

      return {
        total: Number(stats.total ?? 0),
        topTables: (stats.top_tables ?? []).map((t) => ({
          table_name: t.table_name,
          count: Number(t.count ?? 0),
        })),
        topUsers: (stats.top_users ?? []).map((u) => ({
          user_id: u.user_id,
          count: Number(u.count ?? 0),
        })),
        timeline: (stats.timeline ?? []).map((d) => ({
          date: d.date,
          count: Number(d.count ?? 0),
        })),
        recent: (recentRes.data ?? []) as OptimisticLockConflict[],
      };
    },
  });
}
