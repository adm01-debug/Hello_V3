import { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useHoldSoundAlert } from '@/hooks/useHoldSoundAlert';
import { logger } from '@/lib/logger';

// Teto explicito: sem .limit() o PostgREST devolve no maximo 1000 linhas e o painel
// passaria a esconder chamadas ativas sem avisar ninguem.
const ACTIVE_ROWS_LIMIT = 200;

interface ActiveCall {
  id: string;
  caller_name: string | null;
  caller_phone: string | null;
  agent_name: string | null;
  started_at: string;
  status: string | null;
  hold_time_seconds: number | null;
  hold_count: number | null;
}

interface ActiveHoldEvent {
  id: string;
  call_session_id: string | null;
  started_at: string;
  ended_at: string | null;
  duration_seconds: number | null;
}

export function useActiveCallsRealtime() {
  const [activeCalls, setActiveCalls] = useState<ActiveCall[]>([]);
  const [activeHolds, setActiveHolds] = useState<ActiveHoldEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [erroChamadas, setErroChamadas] = useState<string | null>(null);
  const [erroEsperas, setErroEsperas] = useState<string | null>(null);
  const [selectedAgent, setSelectedAgent] = useState('all');
  const [selectedHoldStatus, setSelectedHoldStatus] = useState('all');
  const [, setTick] = useState(0);

  const { soundEnabled, toggleSound, settings } = useHoldSoundAlert(activeHolds);
  // Achado 2/3/4: canal nomeado por instancia evita colidir quando o hook monta duas vezes.
  const idInstancia = useRef(Math.random().toString(36).slice(2));

  // A-218: engolir o erro fazia banco fora do ar virar "nenhuma chamada ativa"
  // na tela. O painel precisa saber que a leitura falhou para nao mentir.
  const fetchActiveCalls = async () => {
    const { data, error } = await supabase.from('call_sessions').select('*').eq('status', 'active').order('started_at', { ascending: false }).limit(ACTIVE_ROWS_LIMIT);
    if (error) { logger.warn('[useActiveCallsRealtime] falha ao listar chamadas ativas', error); setErroChamadas(error.message || 'falha ao ler call_sessions'); return; }
    setErroChamadas(null);
    if (data) {
      if (data.length === ACTIVE_ROWS_LIMIT) logger.warn(`[useActiveCallsRealtime] call_sessions atingiu o teto de ${ACTIVE_ROWS_LIMIT} linhas; parte das chamadas ativas fica fora do painel`);
      setActiveCalls(data);
    }
  };

  const fetchActiveHolds = async () => {
    const { data, error } = await supabase.from('hold_events').select('*').is('ended_at', null).order('started_at', { ascending: false }).limit(ACTIVE_ROWS_LIMIT);
    if (error) { logger.warn('[useActiveCallsRealtime] falha ao listar esperas ativas', error); setErroEsperas(error.message || 'falha ao ler hold_events'); return; }
    setErroEsperas(null);
    if (data) {
      if (data.length === ACTIVE_ROWS_LIMIT) logger.warn(`[useActiveCallsRealtime] hold_events atingiu o teto de ${ACTIVE_ROWS_LIMIT} linhas; parte das esperas fica fora do painel`);
      setActiveHolds(data);
    }
  };

  useEffect(() => {
    const loadData = async () => { setLoading(true); await Promise.all([fetchActiveCalls(), fetchActiveHolds()]); setLoading(false); };
    loadData();
    const channel = supabase.channel(`active-calls-realtime-${idInstancia.current}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'call_sessions' }, () => fetchActiveCalls())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hold_events' }, () => fetchActiveHolds())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  useEffect(() => { 
    if (activeCalls.length === 0 && activeHolds.length === 0) return;
    
    const interval = setInterval(() => {
      setTick(t => t + 1);
    }, 1000); 
    
    return () => clearInterval(interval); 
  }, [activeCalls.length, activeHolds.length]);

  const isCallOnHold = (callId: string) => activeHolds.some(h => h.call_session_id === callId);

  const getHoldDuration = (callId: string) => {
    const hold = activeHolds.find(h => h.call_session_id === callId);
    if (!hold) return 0;
    return Math.floor((Date.now() - new Date(hold.started_at).getTime()) / 1000);
  };

  const getHoldSeverity = (holdDuration: number): 'normal' | 'warning' | 'critical' => {
    if (holdDuration >= settings.critical_threshold_seconds) return 'critical';
    if (holdDuration >= settings.warning_threshold_seconds) return 'warning';
    return 'normal';
  };

  const agents = useMemo(() => {
    const names = activeCalls.map(c => c.agent_name).filter((n): n is string => !!n);
    return [...new Set(names)].sort();
  }, [activeCalls]);

  const statusCounts = useMemo(() => {
    const callsOnHold = activeCalls.filter(c => isCallOnHold(c.id));
    let hasCritical = false, hasWarning = false;
    callsOnHold.forEach(c => { const s = getHoldSeverity(getHoldDuration(c.id)); if (s === 'critical') hasCritical = true; if (s === 'warning') hasWarning = true; });
    return { onHold: callsOnHold.length, inCall: activeCalls.length - callsOnHold.length, total: activeCalls.length, maxSeverity: hasCritical ? 'critical' : hasWarning ? 'warning' : 'normal' };
    // Motivo: os helpers derivam de `activeHolds`, que ja esta no array; com identidade nova a cada render o memo recalcularia sem parar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCalls, activeHolds]);

  const filteredCalls = useMemo(() => {
    let filtered = activeCalls;
    if (selectedAgent !== 'all') filtered = filtered.filter(c => c.agent_name === selectedAgent);
    if (selectedHoldStatus === 'on_hold') filtered = filtered.filter(c => isCallOnHold(c.id));
    else if (selectedHoldStatus === 'in_call') filtered = filtered.filter(c => !isCallOnHold(c.id));
    // Motivo: idem: `isCallOnHold` deriva de `activeHolds`, que ja esta no array.
    return filtered;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCalls, selectedAgent, selectedHoldStatus, activeHolds]);

  return {
    loading, filteredCalls, agents, statusCounts,
    error: erroChamadas ?? erroEsperas,
    selectedAgent, setSelectedAgent, selectedHoldStatus, setSelectedHoldStatus,
    soundEnabled, toggleSound,
    isCallOnHold, getHoldDuration, getHoldSeverity,
  };
}
