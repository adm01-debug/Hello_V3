import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { logger } from '@/lib/logger';
import { toast } from 'sonner';

const log = logger.create('LiveAssist');

export interface LiveAssistSignal {
  id: string;
  call_session_id: string;
  agent_name: string | null;
  intent: string;
  confidence: number;
  suggestion: string | null;
  trigger_text: string | null;
  speaker: string | null;
  source: string;
  metadata: Record<string, unknown>;
  was_used: boolean;
  used_at: string | null;
  timestamp_seconds: number;
  created_at: string;
}

const ANALYSIS_THROTTLE_MS = 5000;
const MIN_NEW_WORDS = 30;

interface AnalyzeArgs {
  latestUtterance: string;
  recentContext?: string;
  speaker?: 'agent' | 'customer';
  agentName?: string;
  timestampSeconds?: number;
}

/** Hook do agente: analisa em tempo real e expõe sinais ao vivo. */
export function useLiveAssist(callSessionId?: string) {
  // Achado 2/3/4: canal nomeado por instancia evita colidir quando o hook monta duas vezes.
  const idInstancia = useRef(Math.random().toString(36).slice(2));
  const queryClient = useQueryClient();
  const lastAnalysisAt = useRef<number>(0);
  const lastWordCount = useRef<number>(0);
  const avisoMostrado = useRef<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const query = useQuery({
    queryKey: ['live-assist-signals', callSessionId],
    enabled: !!callSessionId,
    queryFn: async () => {
      if (!callSessionId) return [] as LiveAssistSignal[];
      const { data, error } = await supabase
        .from('live_assist_signals')
        .select('*')
        .eq('call_session_id', callSessionId)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as LiveAssistSignal[];
    },
    // Motivo: `supabase_realtime` está sem tabelas (migrations 20260403173838..20260418123303 removem todas), então o
    // canal `live_assist_signals` abaixo nunca dispara. Sinais ao vivo precisam de leitura curta.
    refetchInterval: 10_000,
  });

  // Realtime: novos sinais aparecem instantaneamente
  useEffect(() => {
    if (!callSessionId) return;
    const channel = supabase
      .channel(`live-assist-${callSessionId}-${idInstancia.current}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'live_assist_signals',
          filter: `call_session_id=eq.${callSessionId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['live-assist-signals', callSessionId] });
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [callSessionId, queryClient]);

  /** Decide se vale a pena chamar a IA agora (throttle). */
  const shouldAnalyze = useCallback((utterance: string) => {
    const now = Date.now();
    const wordCount = utterance.trim().split(/\s+/).length;
    const elapsed = now - lastAnalysisAt.current;
    const newWords = wordCount - lastWordCount.current;
    return elapsed >= ANALYSIS_THROTTLE_MS || newWords >= MIN_NEW_WORDS;
  }, []);

  const analyze = useCallback(
    async (args: AnalyzeArgs) => {
      if (!callSessionId) return;
      if (!shouldAnalyze(args.latestUtterance)) return;
      lastAnalysisAt.current = Date.now();
      lastWordCount.current = args.latestUtterance.trim().split(/\s+/).length;
      setIsAnalyzing(true);
      try {
        const { data, error } = await supabase.functions.invoke('analyze-live-utterance', {
          body: { callSessionId, ...args },
        });
        if (error) log.error('analyze failed', error);
        // Sem IA a edge ainda devolve os sinais da biblioteca. Avisa uma vez, nao a cada fala.
        const aviso = (data as { aviso?: string } | null)?.aviso;
        if (aviso && avisoMostrado.current !== aviso) {
          avisoMostrado.current = aviso;
          toast.warning('Assistência ao vivo sem inteligência artificial', { description: aviso });
        }
      } catch (e) {
        log.error('analyze failed', e);
      } finally {
        setIsAnalyzing(false);
      }
    },
    [callSessionId, shouldAnalyze]
  );

  const markUsed = useCallback(
    async (signalId: string) => {
      try {
        const { error } = await supabase
          .from('live_assist_signals')
          .update({ was_used: true, used_at: new Date().toISOString() })
          .eq('id', signalId);
        if (error) {
          log.error('markUsed failed', error);
          return;
        }
        queryClient.invalidateQueries({ queryKey: ['live-assist-signals', callSessionId] });
      } catch (e) {
        log.error('markUsed failed', e);
      }
    },
    [callSessionId, queryClient]
  );

  return {
    signals: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
    isAnalyzing,
    analyze,
    markUsed,
  };
}

/** Histórico cross-call para a página /agent-assist. */
export function useAgentAssistHistory(filters?: {
  agentName?: string;
  intent?: string;
  limit?: number;
}) {
  return useQuery({
    queryKey: ['agent-assist-history', filters],
    queryFn: async () => {
      let q = supabase
        .from('live_assist_signals')
        .select('*, call_sessions!inner(caller_name, started_at, agent_name)')
        .order('created_at', { ascending: false })
        .limit(filters?.limit ?? 100);
      if (filters?.agentName) q = q.eq('agent_name', filters.agentName);
      if (filters?.intent) q = q.eq('intent', filters.intent);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as LiveAssistSignal[];
    },
  });
}
