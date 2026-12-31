import { useMemo } from 'react';
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { format, subDays, startOfDay, endOfDay, eachDayOfInterval } from 'date-fns';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';
import { safeParseInt } from '@/lib/safe-number';

import { safeFormatDate, safeFormatDatePtBR } from "@/lib/safe-date";
/** Achado 46: teto de linhas lidas de uma vez (a tela pagina em 50). */
const TETO_DE_LINHAS = 500;

export interface BlockedLog {
  id: string;
  ip_address: string;
  reason: string;
  user_email: string | null;
  user_agent: string | null;
  country: string | null;
  city: string | null;
  country_code: string | null;
  created_at: string;
}

export interface DailyStats {
  date: string;
  count: number;
}

export interface ReasonStats {
  reason: string;
  count: number;
}

export interface CountryStats {
  country: string;
  count: number;
}

export function useBlockedAccessLogs() {
  const [logs, setLogs] = useState<BlockedLog[]>([]);
  const [loading, setLoading] = useState(true);
  // Erro exposto: a tela de seguranca nao pode dizer "0 bloqueios" quando a
  // leitura falhou (auditoria 933, achado 8).
  const [erro, setErro] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateRange, setDateRange] = useState('7');
  const [countryFilter, setCountryFilter] = useState<string>('all');
  const [reasonFilter, setReasonFilter] = useState<string>('all');
  const [dailyStats, setDailyStats] = useState<DailyStats[]>([]);
  const [reasonStats, setReasonStats] = useState<ReasonStats[]>([]);
  const [countryStats, setCountryStats] = useState<CountryStats[]>([]);

  const uniqueCountriesList = useMemo(
    () => Array.from(new Set(logs.map(l => l.country).filter(Boolean))) as string[],
    [logs],
  );
  const uniqueReasonsList = useMemo(
    () => Array.from(new Set(logs.map(l => l.reason).filter(Boolean))) as string[],
    [logs],
  );

  const processStats = useCallback((data: BlockedLog[], startDate: Date) => {
    const days = eachDayOfInterval({ start: startDate, end: new Date() });
    const dailyMap = new Map<string, number>();
    days.forEach(day => dailyMap.set(format(day, 'yyyy-MM-dd'), 0));
    data.forEach(log => {
      const dateKey = safeFormatDate(log.created_at, 'yyyy-MM-dd');
      if (dailyMap.has(dateKey)) dailyMap.set(dateKey, (dailyMap.get(dateKey) || 0) + 1);
    });
    setDailyStats(Array.from(dailyMap.entries()).map(([date, count]) => ({
      date: safeFormatDatePtBR(date, 'dd/MM'), count
    })));

    const reasonMap = new Map<string, number>();
    data.forEach(log => {
      const reason = log.reason || 'Desconhecido';
      reasonMap.set(reason, (reasonMap.get(reason) || 0) + 1);
    });
    setReasonStats(Array.from(reasonMap.entries()).map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count));

    const countryMap = new Map<string, number>();
    data.forEach(log => {
      const country = log.country || 'Desconhecido';
      countryMap.set(country, (countryMap.get(country) || 0) + 1);
    });
    setCountryStats(Array.from(countryMap.entries()).map(([country, count]) => ({ country, count })).sort((a, b) => b.count - a.count).slice(0, 5));
  }, []);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const dias = safeParseInt(dateRange, { min: 1, max: 365, fallback: 7 });
      const startDate = subDays(new Date(), dias);
      const { data, error } = await supabase
        .from('blocked_access_logs')
        // Achado 46: um ano de log nao cabe numa pagina de 50 linhas. A tela
        // mostra no maximo isso; os contadores por pais vem das mesmas linhas.
        .select('*')
        .limit(TETO_DE_LINHAS)
        .gte('created_at', startOfDay(startDate).toISOString())
        .lte('created_at', endOfDay(new Date()).toISOString())
        .order('created_at', { ascending: false });
      if (error) throw error;
      setLogs(data || []);
      processStats(data || [], startDate);
      setErro(null);
    } catch (error) {
      logger.error('Error fetching blocked logs:', error);
      toast.error('Erro ao carregar histórico de bloqueios');
      setErro(error instanceof Error ? error.message : String(error));
    } finally {
      setLoading(false);
    }
  }, [dateRange, processStats]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  // Achado 46: o filtro e os contadores percorriam o array inteiro a cada
  // render (inclusive a cada letra digitada na busca). Agora so recalculam
  // quando o dado ou o filtro muda.
  const filteredLogs = useMemo(() => logs.filter(log => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = !searchTerm || (
      log.ip_address?.toLowerCase().includes(searchLower) ||
      log.user_email?.toLowerCase().includes(searchLower) ||
      log.reason?.toLowerCase().includes(searchLower) ||
      log.country?.toLowerCase().includes(searchLower) ||
      log.city?.toLowerCase().includes(searchLower)
    );
    const matchesCountry = countryFilter === 'all' || log.country === countryFilter;
    const matchesReason = reasonFilter === 'all' || log.reason === reasonFilter;
    return matchesSearch && matchesCountry && matchesReason;
  }), [logs, searchTerm, countryFilter, reasonFilter]);

  const clearFilters = () => { setSearchTerm(''); setCountryFilter('all'); setReasonFilter('all'); };
  const hasActiveFilters = searchTerm || countryFilter !== 'all' || reasonFilter !== 'all';
  const { totalBlocks, uniqueIPs, uniqueCountries } = useMemo(() => ({
    totalBlocks: logs.length,
    uniqueIPs: new Set(logs.map(l => l.ip_address)).size,
    uniqueCountries: new Set(logs.map(l => l.country).filter(Boolean)).size,
  }), [logs]);

  return {
    logs, loading, erro, searchTerm, setSearchTerm, dateRange, setDateRange,
    countryFilter, setCountryFilter, reasonFilter, setReasonFilter,
    dailyStats, reasonStats, countryStats, uniqueCountriesList, uniqueReasonsList,
    filteredLogs, clearFilters, hasActiveFilters, totalBlocks, uniqueIPs, uniqueCountries,
    fetchLogs,
  };
}
