import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';
import { usePageVisibility } from '@/hooks/usePageVisibility';

const dashboardLog = logger.create('useDashboardData');

interface DashboardStats {
  totalCallsToday: number;
  totalCallsChange: number;
  avgCallDuration: number;
  durationChange: number;
  answeredRate: number;
  rateChange: number;
  activeAgents: number;
  totalAgents: number;
}

interface AgentRow {
  id: string;
  name: string;
  status: string;
  avatar_url: string | null;
  extension: string;
}

interface CallSessionRow {
  id: string;
  caller_name: string | null;
  caller_phone: string | null;
  agent_name: string | null;
  status: string | null;
  duration_seconds: number | null;
  started_at: string;
  ended_at: string | null;
}

interface HourlyVolume {
  hour: string;
  incoming: number;
  outgoing: number;
}

interface QueueStats {
  waiting: number;
  avgWaitTime: number;
  longestWait: number;
  abandoned: number;
  serviceLevelPercent: number;
}

 export function useDashboardStats() {
   const isVisible = usePageVisibility();
   return useQuery<DashboardStats>({
     queryKey: ['dashboard-stats'],
     queryFn: async () => {
       const { data, error } = await supabase.rpc('get_dashboard_stats');
        if (error) {
          dashboardLog.error('fetch stats failed', error);
          throw error;
        }
       return data as unknown as DashboardStats;
     },
     refetchInterval: isVisible ? 15000 : false, // Faster refresh for real-time feel
   });
 }

 export function useAgentsListData() {
   const isVisible = usePageVisibility();
   return useQuery<(AgentRow & { active_call_started_at?: string; active_call_caller?: string })[]>({
     queryKey: ['agents-list'],
     queryFn: async () => {
       const { data, error } = await supabase.rpc('get_agents_with_active_calls');
        if (error) {
          dashboardLog.error('fetch agents failed', error);
          throw error;
        }
       return (data as unknown as (AgentRow & { active_call_started_at?: string; active_call_caller?: string })[]) || [];
     },
     refetchInterval: isVisible ? 10000 : false,
   });
 }

export function useRecentCallsData() {
  const isVisible = usePageVisibility();
  return useQuery<CallSessionRow[]>({
    queryKey: ['recent-calls'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('call_sessions')
        .select('id, caller_name, caller_phone, agent_name, status, duration_seconds, started_at, ended_at')
        .order('started_at', { ascending: false })
        .limit(10);
      if (error) throw error;
      return data || [];
    },
    refetchInterval: isVisible ? 15000 : false,
  });
}

 export function useCallVolumeData() {
   const isVisible = usePageVisibility();
   return useQuery<HourlyVolume[]>({
     queryKey: ['call-volume'],
     queryFn: async () => {
       const { data, error } = await supabase.rpc('get_call_volume_stats');
       if (error) throw error;
       return data as unknown as HourlyVolume[];
     },
     refetchInterval: isVisible ? 60000 : false,
   });
 }

export function useQueueStatsData() {
  const isVisible = usePageVisibility();
  return useQuery<QueueStats>({
    queryKey: ['queue-stats'],
     queryFn: async () => {
       const { data, error } = await supabase.rpc('get_queue_stats');
       if (error) throw error;
       return data as unknown as QueueStats;
     },
    refetchInterval: isVisible ? 15000 : false,
  });
}

export type ReportPeriod = 'today' | 'week' | 'month' | 'quarter';

export const REPORT_PERIOD_LABELS: Record<ReportPeriod, string> = {
  today: 'Hoje',
  week: 'Esta semana',
  month: 'Este mês',
  quarter: 'Trimestre',
};

interface PeriodBounds {
  start: Date;
  end: Date;
}

function startOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

/**
 * Mesma janela que as RPCs de dashboard usam (CURRENT_DATE em diante), mas para
 * semana/mes/trimestre abertos ate agora, com o periodo anterior de igual duracao
 * para a variacao percentual dos cards.
 */
export function reportPeriodBounds(
  period: Exclude<ReportPeriod, 'today'>,
  now: Date = new Date(),
): { current: PeriodBounds; previous: PeriodBounds } {
  let start: Date;
  if (period === 'week') {
    start = startOfDay(now);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  } else if (period === 'month') {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
  } else {
    start = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
  }
  const span = now.getTime() - start.getTime();
  return {
    current: { start, end: now },
    previous: { start: new Date(start.getTime() - span), end: start },
  };
}

function buildDailyVolume(
  rows: { started_at: string; direction: string | null }[],
  range: PeriodBounds,
): HourlyVolume[] {
  const days: HourlyVolume[] = [];
  const indexByKey = new Map<string, number>();
  const cursor = startOfDay(range.start);
  while (cursor.getTime() < range.end.getTime()) {
    const key = `${cursor.getFullYear()}-${cursor.getMonth() + 1}-${cursor.getDate()}`;
    indexByKey.set(key, days.length);
    days.push({
      hour: `${String(cursor.getDate()).padStart(2, '0')}/${String(cursor.getMonth() + 1).padStart(2, '0')}`,
      incoming: 0,
      outgoing: 0,
    });
    cursor.setDate(cursor.getDate() + 1);
  }
  for (const row of rows) {
    const date = new Date(row.started_at);
    const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
    const index = indexByKey.get(key);
    if (index === undefined) continue;
    if (row.direction === 'outbound') days[index].outgoing += 1;
    else days[index].incoming += 1;
  }
  return days;
}

function percentChange(current: number, previous: number): number {
  if (previous > 0) return Math.round(((current - previous) / previous) * 100);
  return current > 0 ? 100 : 0;
}

/**
 * KPIs e volume de chamadas para uma janela fechada (semana, mes, trimestre).
 *
 * Replica a semantica de `get_dashboard_stats` (started_at no intervalo, atendida =
 * status 'completed', media so das atendidas), mas filtrada por periodo: as RPCs so
 * conhecem "hoje" e nao aceitam parametro de data.
 */
export function useReportStats(period: Exclude<ReportPeriod, 'today'>) {
  return useQuery<{ stats: DashboardStats; volume: HourlyVolume[] }>({
    queryKey: ['report-period-stats', period],
    queryFn: async () => {
      const { current, previous } = reportPeriodBounds(period);
      const { data, error } = await supabase
        .from('call_sessions')
        .select('status, duration_seconds, direction, started_at')
        .gte('started_at', current.start.toISOString())
        .lt('started_at', current.end.toISOString());
      if (error) {
        dashboardLog.error('fetch report period rows failed', error);
        throw error;
      }
      const rows = (data ?? []) as { status: string | null; duration_seconds: number | null; direction: string | null; started_at: string }[];
      const { count: previousCount, error: previousError } = await supabase
        .from('call_sessions')
        .select('id', { count: 'exact', head: true })
        .gte('started_at', previous.start.toISOString())
        .lt('started_at', previous.end.toISOString());
      if (previousError) {
        dashboardLog.error('fetch previous period count failed', previousError);
        throw previousError;
      }
      const total = rows.length;
      const completed = rows.filter((row) => row.status === 'completed');
      const avgDuration = completed.length
        ? Math.round(completed.reduce((sum, row) => sum + (row.duration_seconds ?? 0), 0) / completed.length)
        : 0;
      return {
        stats: {
          totalCallsToday: total,
          totalCallsChange: percentChange(total, previousCount ?? 0),
          avgCallDuration: avgDuration,
          durationChange: 0,
          answeredRate: total > 0 ? Math.round((completed.length / total) * 100) : 0,
          rateChange: 0,
          activeAgents: 0,
          totalAgents: 0,
        },
        volume: buildDailyVolume(rows, current),
      };
    },
    staleTime: 60000,
  });
}
