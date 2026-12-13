import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';

import { safeToLocaleTimeString } from "@/lib/safe-date";
export interface RateLimitLog {
  id: string;
  user_id: string | null;
  ip_address: string;
  endpoint: string;
  request_count: number | null;
  is_blocked: boolean | null;
  block_reason: string | null;
  created_at: string | null;
}

export interface RateLimitAlert {
  id: string;
  user_id: string | null;
  ip_address: string;
  endpoint: string;
  request_count: number;
  threshold: number;
  severity: string | null;
  is_resolved: boolean | null;
  created_at: string | null;
}

export interface RateLimitSetting {
  id: string;
  endpoint_pattern: string;
  max_requests: number | null;
  window_seconds: number | null;
  block_duration_seconds: number | null;
  is_enabled: boolean | null;
}

export function useRateLimitData() {
  const [isLoading, setIsLoading] = useState(true);
  const [logs, setLogs] = useState<RateLimitLog[]>([]);
  const [alerts, setAlerts] = useState<RateLimitAlert[]>([]);
  const [settings, setSettings] = useState<RateLimitSetting[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [logsRes, alertsRes, settingsRes] = await Promise.all([
        supabase.from('rate_limit_logs').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('rate_limit_alerts').select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from('rate_limit_settings').select('*').order('endpoint_pattern'),
      ]);
      if (logsRes.error) throw logsRes.error;
      if (alertsRes.error) throw alertsRes.error;
      if (settingsRes.error) throw settingsRes.error;
      setLogs(logsRes.data || []);
      setAlerts(alertsRes.data || []);
      setSettings(settingsRes.data || []);
    } catch (error) {
      logger.error('Error loading rate limit data:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    // Canal inerte pela publicação vazia (A-393/A-394): relê logs e alertas a cada 30 s.
    const poll = setInterval(() => { void loadData(); }, 30_000);
    const channel = supabase
      .channel('rate-limit-alerts')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'rate_limit_alerts' }, (payload) => {
        toast.warning('Novo alerta de rate limit!', {
          description: `IP ${(payload.new as RateLimitAlert).ip_address} excedeu o limite`,
        });
        setAlerts(prev => [payload.new as RateLimitAlert, ...prev]);
      })
      .subscribe();
    return () => { clearInterval(poll); supabase.removeChannel(channel); };
  }, [loadData]);

  const refresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
    toast.success('Dados atualizados');
  };

  const resolveAlert = async (alertId: string) => {
    try {
      const { error } = await supabase.from('rate_limit_alerts').update({ is_resolved: true }).eq('id', alertId);
      if (error) throw error;
      toast.success('Alerta resolvido');
      await loadData();
    } catch { toast.error('Erro ao resolver alerta'); }
  };

  const unblockIP = async (ipAddress: string) => {
    try {
      const { error, count } = await supabase
        .from('rate_limit_logs')
        .update({ is_blocked: false }, { count: 'exact' })
        .eq('ip_address', ipAddress)
        .eq('is_blocked', true);
      if (error) throw error;
      // RLS sem policy nao devolve erro: devolve 0 linhas. Sem conferir o count a
      // tela anunciava "desbloqueado" e o IP continuava bloqueado (A-065).
      if (count === 0) {
        toast.error(`Nada foi alterado para ${ipAddress}`, { description: 'Confira se o IP está bloqueado.' });
        await loadData();
        return;
      }
      toast.success(`IP ${ipAddress} desbloqueado`);
      await loadData();
    } catch { toast.error('Erro ao desbloquear IP'); }
  };

  const cleanOldLogs = async () => {
    try {
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
      const { error, count } = await supabase
        .from('rate_limit_logs')
        .delete({ count: 'exact' })
        .lt('created_at', oneWeekAgo.toISOString());
      if (error) throw error;
      if (count === 0) {
        toast.info('Nenhum log com mais de 7 dias para remover');
        await loadData();
        return;
      }
      toast.success(`${count ?? ''} log(s) antigo(s) removidos`.trim());
      await loadData();
    } catch { toast.error('Erro ao limpar logs'); }
  };

  const stats = {
    totalRequests: logs.reduce((acc, log) => acc + (log.request_count ?? 0), 0),
    blockedIPs: new Set(logs.filter(l => l.is_blocked).map(l => l.ip_address)).size,
    activeAlerts: alerts.filter(a => !a.is_resolved).length,
    requestsLast24h: logs.filter(l => new Date(l.created_at ?? 0) > new Date(Date.now() - 86400000)).reduce((acc, log) => acc + (log.request_count ?? 0), 0),
  };

  const chartData = logs.slice(0, 24).reverse().map(log => ({
    time: safeToLocaleTimeString(log.created_at ?? 0, 'pt-BR', { hour: '2-digit', minute: '2-digit' }),
    requests: log.request_count ?? 0,
    blocked: log.is_blocked ? 1 : 0,
  }));

  const filteredLogs = logs.filter(log => log.ip_address.includes(searchTerm) || log.endpoint.includes(searchTerm));

  return {
    isLoading, logs, alerts, settings, searchTerm, setSearchTerm, refreshing,
    stats, chartData, filteredLogs,
    refresh, resolveAlert, unblockIP, cleanOldLogs,
  };
}
