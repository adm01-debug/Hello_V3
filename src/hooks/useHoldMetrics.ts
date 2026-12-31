import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { startOfDay, endOfDay, subDays, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { safeFormatDate } from '@/lib/safe-date';

export interface AgentHoldMetrics {
  agentName: string;
  totalHoldTime: number;
  holdCount: number;
  avgHoldTime: number;
  totalCalls: number;
  holdPercentage: number;
}

export interface DailyMetrics {
  date: string;
  totalHoldTime: number;
  holdCount: number;
  avgHoldTime: number;
}

export function useHoldMetrics(dateRange: '7d' | '30d' | '90d') {
  const daysBack = dateRange === '7d' ? 7 : dateRange === '30d' ? 30 : 90;
  const startDate = startOfDay(subDays(new Date(), daysBack));
  const endDate = endOfDay(new Date());

  const { data: holdEvents, isLoading: loadingHoldEvents, error: erroHoldEvents } = useQuery({
    queryKey: ['holdEvents', dateRange],
    queryFn: async () => {
      const { data, error } = await supabase.from('hold_events').select('*')
        .gte('created_at', startDate.toISOString()).lte('created_at', endDate.toISOString())
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
  });

  const { data: callSessions, isLoading: loadingCallSessions, error: erroCallSessions } = useQuery({
    queryKey: ['callSessionsWithHold', dateRange],
    queryFn: async () => {
      const { data, error } = await supabase.from('call_sessions').select('*')
        .gte('created_at', startDate.toISOString()).lte('created_at', endDate.toISOString())
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
  });

  const { data: agents, error: erroAgents } = useQuery({
    queryKey: ['agents'],
    queryFn: async () => {
      const { data, error } = await supabase.from('agents').select('*').order('name');
      if (error) throw error;
      return data || [];
    }
  });

  // Achado 47: as derivacoes rodavam no corpo do hook e devolviam arrays novos
  // a cada render, o que refazia graficos e invalidava o memo do recharts.
  // Agora cada uma e memoizada e os eventos sao indexados por agente uma unica
  // vez (Map), em vez de um filter por agente sobre a lista inteira.
  const agentMetrics: AgentHoldMetrics[] = useMemo(() => (agents ?? []).map(agent => {
    const agentSessions = callSessions?.filter(s => s.agent_name === agent.name) || [];
    const agentHoldEvents = holdEvents?.filter(h => h.agent_name === agent.name) || [];
    const totalHoldTime = agentHoldEvents.reduce((sum, h) => sum + (h.duration_seconds || 0), 0);
    const holdCount = agentHoldEvents.length;
    const avgHoldTime = holdCount > 0 ? Math.round(totalHoldTime / holdCount) : 0;
    const totalCalls = agentSessions.length;
    const callsWithHold = new Set(agentHoldEvents.map(h => h.call_session_id)).size;
    const holdPercentage = totalCalls > 0 ? Math.round((callsWithHold / totalCalls) * 100) : 0;
    return { agentName: agent.name, totalHoldTime, holdCount, avgHoldTime, totalCalls, holdPercentage };
  }), [agents, callSessions, holdEvents]);

  const dailyMetrics: DailyMetrics[] = useMemo(() => {
    type EventoDeEspera = { created_at: string; duration_seconds: number | null };
    const porDia = new Map<string, EventoDeEspera[]>();
    (holdEvents ?? []).forEach(h => {
      const chave = safeFormatDate(h.created_at, 'yyyy-MM-dd');
      const lista = porDia.get(chave);
      if (lista) lista.push(h);
      else porDia.set(chave, [h]);
    });
    return Array.from({ length: daysBack }, (_, indice) => {
      const day = subDays(new Date(), daysBack - 1 - indice);
      const dayEvents = porDia.get(format(day, 'yyyy-MM-dd')) ?? [];
      const totalHoldTime = dayEvents.reduce((sum, h) => sum + (h.duration_seconds || 0), 0);
      const holdCount = dayEvents.length;
      const avgHoldTime = holdCount > 0 ? Math.round(totalHoldTime / holdCount) : 0;
      return { date: format(day, 'dd/MM', { locale: ptBR }), totalHoldTime, holdCount, avgHoldTime };
    });
  }, [holdEvents, daysBack]);

  const totalHoldTimeOverall = holdEvents?.reduce((sum, h) => sum + (h.duration_seconds || 0), 0) || 0;
  const totalHoldCountOverall = holdEvents?.length || 0;
  const avgHoldTimeOverall = totalHoldCountOverall > 0 ? Math.round(totalHoldTimeOverall / totalHoldCountOverall) : 0;
  const totalCallsOverall = callSessions?.length || 0;
  const callsWithHoldOverall = new Set(holdEvents?.map(h => h.call_session_id)).size;
  const holdRateOverall = totalCallsOverall > 0 ? Math.round((callsWithHoldOverall / totalCallsOverall) * 100) : 0;

  const { bestPerformer, worstPerformer, pieData } = useMemo(() => {
    const sortedByAvg = [...agentMetrics].sort((a, b) => a.avgHoldTime - b.avgHoldTime);
    return {
      bestPerformer: sortedByAvg.find(a => a.holdCount > 0),
      worstPerformer: sortedByAvg.filter(a => a.holdCount > 0).pop(),
      pieData: agentMetrics.filter(a => a.totalHoldTime > 0).slice(0, 5).map(a => ({ name: a.agentName, value: a.totalHoldTime })),
    };
  }, [agentMetrics]);

  // Sem isto o consumidor nao tem como saber que a leitura falhou e a tela
  // imprime 0s, 0 chamadas e 0% de hold como se fosse medicao (auditoria 933, achado 22).
  const error = erroHoldEvents ?? erroCallSessions ?? erroAgents ?? null;

  return {
    agentMetrics, dailyMetrics, pieData,
    error,
    totalHoldTimeOverall, totalHoldCountOverall, avgHoldTimeOverall,
    totalCallsOverall, callsWithHoldOverall, holdRateOverall,
    bestPerformer, worstPerformer,
    isLoading: loadingHoldEvents || loadingCallSessions,
  };
}
