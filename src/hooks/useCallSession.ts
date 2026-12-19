import { useState, useCallback, useRef, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';
import * as pendingCallWrites from '@/lib/pendingCallWrites';
import type { EndedCallStatus } from '@/lib/pendingCallWrites';

const log = logger.create('CallSession');

interface TranscriptEntry {
  id: string;
  text: string;
  speaker: 'agent' | 'customer';
  speakerLabel: string;
  timestamp: Date;
  startTime?: number;
  endTime?: number;
}

interface AnalysisEntry {
  sentiment: string;
  urgency: string;
  emotion: string;
  suggestion: string;
  riskAlert: boolean;
  riskReason: string;
  messageAnalyzed: string;
  speakerRole: string;
}

interface CallSession {
  id: string;
  callerName: string;
  callerPhone: string;
  agentName?: string;
  startedAt: Date;
}

export function useCallSession() {
  const [currentSession, setCurrentSession] = useState<CallSession | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const pendingTranscriptsRef = useRef<TranscriptEntry[]>([]);
  const pendingAnalysesRef = useRef<AnalysisEntry[]>([]);
  const allTranscriptsRef = useRef<TranscriptEntry[]>([]);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startSession = useCallback(async (
    callerName: string,
    callerPhone: string,
    agentName?: string,
    direction: 'inbound' | 'outbound' = 'inbound',
    /** Fase A4: sistema e registro que pediram a ligacao pelo deep link. */
    origemExterna?: { sistema: string | null; ref: string | null },
  ) => {
    try {
      const { data, error } = await supabase
        .from('call_sessions')
        // Etapa 121: sem `direction` o default da coluna ('inbound') carimbava toda
        // chamada. O limite de tentativas do dia conta outbound em call_sessions
        // (useDNCCompliance), entao discagem ativa nunca somava e a regra
        // `max_attempts_per_day` nunca barrava ninguem.
        // Fase A4: origem_sistema/origem_ref carimbam de onde veio o numero
        // (deep link de outro sistema); ficam nulos na discagem direta.
        .insert({
          caller_name: callerName, caller_phone: callerPhone, agent_name: agentName, status: 'active', direction,
          origem_sistema: origemExterna?.sistema ?? null,
          origem_ref: origemExterna?.ref ?? null,
        })
        .select().single();
      if (error) throw error;

      const session: CallSession = {
        id: data.id, callerName: data.caller_name ?? '', callerPhone: data.caller_phone ?? '',
        agentName: data.agent_name ?? undefined, startedAt: new Date(data.started_at),
      };
      setCurrentSession(session);
      allTranscriptsRef.current = [];
      log.info('Call session started', { sessionId: session.id });
      return session;
    } catch (error) {
      log.error('Error starting call session', error);
      return null;
    }
  }, []);

  const saveTranscripts = useCallback(async () => {
    if (!currentSession || pendingTranscriptsRef.current.length === 0) return;
    const transcriptsToSave = [...pendingTranscriptsRef.current];
    pendingTranscriptsRef.current = [];
    // Empilha em allTranscriptsRef ANTES do insert para que runPostCallIntelligence
    // sempre tenha acesso a todos os dados mesmo se o flush falhar (E063)
    allTranscriptsRef.current.push(...transcriptsToSave);
    try {
      const { error } = await supabase.from('call_transcriptions').insert(
        transcriptsToSave.map((t) => ({
          call_session_id: currentSession.id, speaker: t.speaker, text: t.text,
          start_time: t.startTime, end_time: t.endTime,
        }))
      );
      if (error) throw error;
      log.info(`Saved ${transcriptsToSave.length} transcripts`);
    } catch (error) {
      // Nada e perdido: os trechos voltam para a fila e sao reenviados (E072).
      log.error('Error saving transcripts', error);
      pendingTranscriptsRef.current = [...transcriptsToSave, ...pendingTranscriptsRef.current];
    }
  }, [currentSession]);

  const saveAnalyses = useCallback(async () => {
    if (!currentSession || pendingAnalysesRef.current.length === 0) return;
    const analysesToSave = [...pendingAnalysesRef.current];
    pendingAnalysesRef.current = [];
    try {
      const { error } = await supabase.from('call_analyses').insert(
        analysesToSave.map((a) => ({
          call_session_id: currentSession.id, sentiment: a.sentiment, urgency: a.urgency,
          emotion: a.emotion, suggestion: a.suggestion, risk_alert: a.riskAlert ? a.riskReason : null,
          message_analyzed: a.messageAnalyzed, speaker_role: a.speakerRole,
        }))
      );
      if (error) throw error;
      log.info(`Saved ${analysesToSave.length} analyses`);
    } catch (error) {
      log.error('Error saving analyses', error);
      pendingAnalysesRef.current = [...analysesToSave, ...pendingAnalysesRef.current];
    }
  }, [currentSession]);

  const scheduleSave = useCallback(() => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(async () => {
      await Promise.all([saveTranscripts(), saveAnalyses()]);
    }, 2000);
  }, [saveTranscripts, saveAnalyses]);

  const addTranscript = useCallback((transcript: TranscriptEntry) => {
    if (!currentSession) return;
    pendingTranscriptsRef.current.push(transcript);
    scheduleSave();
  }, [currentSession, scheduleSave]);

  const addAnalysis = useCallback((analysis: AnalysisEntry) => {
    if (!currentSession) return;
    pendingAnalysesRef.current.push(analysis);
    scheduleSave();
  }, [currentSession, scheduleSave]);

  const runPostCallIntelligence = useCallback(async (sessionId: string, agentName: string | undefined, durationSeconds: number) => {
    const transcripts = allTranscriptsRef.current;
    if (transcripts.length === 0) return;

    const fullText = transcripts.map((t) => `[${t.speaker}] ${t.text}`).join('\n');

    // Populate searchable transcripts (trigger keeps tsvector updated).
    try {
      // O builder do Postgrest resolve com `{ error }` — await sozinho não lança em
      // erro de banco, então o catch abaixo só pegaria falha de rede.
      const { error } = await supabase.from('call_transcripts_searchable').upsert({
        call_session_id: sessionId,
        full_text: fullText,
        agent_name: agentName ?? null,
        duration_seconds: durationSeconds,
      }, { onConflict: 'call_session_id' });
      // Índice de busca pode degradar sem interromper a chamada.
      if (error) log.error('Failed to populate searchable transcripts', error);
    } catch (e) {
      log.error('Failed to populate searchable transcripts', e);
    }

    // Build segments for talk ratio (uses startTime/endTime when available, falls back to sequential window).
    const segments = transcripts.map((t, idx) => ({
      speaker: t.speaker,
      start: typeof t.startTime === 'number' ? t.startTime : idx * 5,
      end: typeof t.endTime === 'number' ? t.endTime : idx * 5 + 5,
    }));

    // Fire-and-forget background analyses.
    void supabase.functions.invoke('analyze-talk-ratio', {
      body: { callSessionId: sessionId, segments, totalDuration: durationSeconds },
    }).catch((e) => log.error('analyze-talk-ratio failed', e));

    void supabase.functions.invoke('detect-key-moments', {
      body: { callSessionId: sessionId, transcript: fullText },
    }).catch((e) => log.error('detect-key-moments failed', e));

    // Auto-gera resumo IA pós-call (≥60s + transcrição disponível)
    if (durationSeconds >= 60 && transcripts.length > 0) {
      void supabase.functions.invoke('generate-meeting-summary', {
        body: { callSessionId: sessionId },
      }).catch((e) => log.error('generate-meeting-summary failed', e));
    }
  }, []);

  const endSession = useCallback(async (durationSeconds: number, summary?: {
    summary: string; mainTopics: string[]; overallSentiment: string;
    customerSatisfaction: number; agentPerformance: number; nextSteps: string[];
  }, finalStatus: EndedCallStatus = 'completed'): Promise<{ ok: boolean; reason?: string }> => {
    if (!currentSession) return { ok: false, reason: 'sem sessão ativa' };
    setIsSaving(true);
    let result: { ok: boolean; reason?: string } = { ok: false };
    try {
      await Promise.all([saveTranscripts(), saveAnalyses()]);
      const { error: sessionError } = await supabase.from('call_sessions')
        .update({ ended_at: new Date().toISOString(), duration_seconds: durationSeconds, status: finalStatus })
        .eq('id', currentSession.id);
      if (sessionError) throw sessionError;

      if (summary) {
        const { error: summaryError } = await supabase.from('call_summaries').insert({
          call_session_id: currentSession.id, summary: summary.summary, main_topics: summary.mainTopics,
          overall_sentiment: summary.overallSentiment, customer_satisfaction: summary.customerSatisfaction,
          agent_performance_score: summary.agentPerformance, next_steps: summary.nextSteps,
        });
        if (summaryError) throw summaryError;
      }

      // Trigger background intelligence (talk ratio, key moments, searchable index).
      await runPostCallIntelligence(currentSession.id, currentSession.agentName, durationSeconds);

      log.info('Call session ended', { sessionId: currentSession.id });
      result = { ok: true };
    } catch (error) {
      log.error('Error ending call session', error);
      // E072: enfileira para retentativa na próxima carga ou quando a conexão voltar
      pendingCallWrites.enqueue({ sessionId: currentSession.id, durationSeconds, status: finalStatus });
      result = { ok: false, reason: (error as Error).message };
    } finally {
      // Limpeza do estado sempre acontece — independente de sucesso ou falha (E071)
      setIsSaving(false);
      setCurrentSession(null);
      allTranscriptsRef.current = [];
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    }
    return result;
  }, [currentSession, saveTranscripts, saveAnalyses, runPostCallIntelligence]);

  // E072: retenta gravações que falharam (ao montar e quando a conexão voltar)
  const retryPending = useCallback(async () => {
    if (pendingCallWrites.count() === 0) return;
    if (!navigator.onLine) return;
    let item = pendingCallWrites.dequeue();
    while (item) {
      log.info('Retentando encerramento pendente', { sessionId: item.sessionId });
      try {
        const { error } = await supabase.from('call_sessions')
          .update({ status: item.status ?? 'completed', duration_seconds: item.durationSeconds })
          .eq('id', item.sessionId)
          .is('ended_at', null);
        if (error) throw error;
        log.info('Encerramento pendente salvo', { sessionId: item.sessionId });
      } catch (e) {
        log.error('Falha ao retentar encerramento pendente', e);
        pendingCallWrites.enqueue({ sessionId: item.sessionId, durationSeconds: item.durationSeconds });
        break;
      }
      item = pendingCallWrites.dequeue();
    }
  }, []);

  useEffect(() => {
    void retryPending();
    window.addEventListener('online', retryPending);
    return () => window.removeEventListener('online', retryPending);
  }, [retryPending]);

  return { currentSession, isSaving, startSession, endSession, addTranscript, addAnalysis };
}
