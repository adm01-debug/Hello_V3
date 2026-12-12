import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';
import { useAuth } from '@/hooks/useAuth';

export interface TodayCallStats {
  /** Chamadas registradas hoje para o agente logado. */
  today: number;
  /** Atendidas: status 'completed'. */
  answered: number;
  /** Perdidas: status 'missed' ou 'abandoned'. */
  missed: number;
  /** Media de duracao das atendidas, em segundos. null quando nao ha base. */
  avgDurationSeconds: number | null;
  loading: boolean;
  error: string | null;
  /** false quando o usuario logado nao esta ligado a um agente. */
  hasAgent: boolean;
  refresh: () => void;
}

const VAZIO: Omit<TodayCallStats, 'loading' | 'hasAgent' | 'refresh'> = {
  today: 0,
  answered: 0,
  missed: 0,
  avgDurationSeconds: null,
  error: null,
};

const STATUS_PERDIDA = ['missed', 'abandoned'];

/** 'm:ss' (ou 'h:mm:ss' acima de uma hora) a partir de segundos. */
export function formatarDuracao(segundos: number | null): string {
  if (segundos === null || !Number.isFinite(segundos) || segundos < 0) return '--';
  const total = Math.round(segundos);
  const horas = Math.floor(total / 3600);
  const minutos = Math.floor((total % 3600) / 60);
  const resto = total % 60;
  const seg = String(resto).padStart(2, '0');
  return horas > 0 ? `${horas}:${String(minutos).padStart(2, '0')}:${seg}` : `${minutos}:${seg}`;
}

interface LinhaSessao {
  status: string | null;
  duration_seconds: number | null;
}

export function useTodayCallStats(): TodayCallStats {
  const { profile, loading: authLoading } = useAuth();
  const agentId = profile?.agent_id ?? null;

  const [estado, setEstado] = useState({
    ...VAZIO,
    loading: true,
    hasAgent: false,
  });
  const [gatilho, setGatilho] = useState(0);

  const refresh = useCallback(() => setGatilho((n) => n + 1), []);

  useEffect(() => {
    if (authLoading) return;
    let cancelado = false;

    if (!agentId) {
      setEstado({ ...VAZIO, loading: false, hasAgent: false });
      return;
    }

    void (async () => {
      setEstado((anterior) => ({ ...anterior, loading: true, hasAgent: true }));

      const { data: agente, error: erroAgente } = await supabase
        .from('agents')
        .select('name')
        .eq('id', agentId)
        .maybeSingle();

      if (cancelado) return;

      const nomeAgente = (agente as { name?: string | null } | null)?.name ?? null;
      if (erroAgente || !nomeAgente) {
        if (erroAgente) logger.error('useTodayCallStats: falha ao ler o agente', erroAgente);
        setEstado({ ...VAZIO, loading: false, hasAgent: false });
        return;
      }

      const inicioDoDia = new Date();
      inicioDoDia.setHours(0, 0, 0, 0);

      const { data, error } = await supabase
        .from('call_sessions')
        .select('status, duration_seconds')
        .eq('agent_name', nomeAgente)
        .gte('created_at', inicioDoDia.toISOString());

      if (cancelado) return;

      if (error) {
        logger.error('useTodayCallStats: falha ao ler call_sessions', error);
        setEstado({ ...VAZIO, loading: false, hasAgent: true, error: 'Não foi possível carregar as estatísticas de hoje.' });
        return;
      }

      const linhas = (data ?? []) as LinhaSessao[];
      const atendidas = linhas.filter((l) => l.status === 'completed');
      const perdidas = linhas.filter((l) => l.status !== null && STATUS_PERDIDA.includes(l.status));
      const duracoes = atendidas
        .map((l) => l.duration_seconds)
        .filter((d): d is number => typeof d === 'number' && d >= 0);
      const media = duracoes.length > 0 ? duracoes.reduce((a, b) => a + b, 0) / duracoes.length : null;

      setEstado({
        today: linhas.length,
        answered: atendidas.length,
        missed: perdidas.length,
        avgDurationSeconds: media,
        loading: false,
        hasAgent: true,
        error: null,
      });
    })();

    return () => {
      cancelado = true;
    };
  }, [agentId, authLoading, gatilho]);

  return { ...estado, refresh };
}
