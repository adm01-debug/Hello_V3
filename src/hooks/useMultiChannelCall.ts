import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';
import { useCallTimers } from './useCallTimers';
import { useCallTransfer } from './useCallTransfer';
import { useCallSession } from './useCallSession';
import { useAuthContext } from '@/contexts/AuthContext';
import type { EndedCallStatus } from '@/lib/pendingCallWrites';

const log = logger.create('MultiChannelCall');
export type CallChannel = 'webrtc' | 'wavoip' | 'sip';
export type CallStatus = 'idle' | 'connecting' | 'ringing' | 'active' | 'on-hold' | 'ended' | 'conference' | 'transferring';
export type CallDirection = 'inbound' | 'outbound';
export type TransferType = 'blind' | 'attended';

export interface TransferTarget {
  type: 'agent' | 'external';
  name?: string;
  phoneNumber: string;
}

export interface CallSession {
  id: string;
  channel: CallChannel;
  status: CallStatus;
  direction: CallDirection;
  phoneNumber?: string;
  contactName?: string;
  startedAt?: Date;
  duration: number;
  totalHoldTime: number;
  holdStartedAt?: Date;
  holdCount: number;
  isMuted: boolean;
  isOnHold: boolean;
  isRecording: boolean;
  isInConference: boolean;
  conferenceId?: string;
  isTransferring?: boolean;
  transferTarget?: TransferTarget;
  transcripts: Array<{ role: 'user' | 'agent' | 'system'; text: string; timestamp: Date }>;
  dbSessionId?: string;
  agentName?: string;
  /**
   * Fase A4: sistema que pediu a ligacao pelo deep link (/calls?tel=&origem=&ref=).
   * Vai para call_sessions.origem_sistema/origem_ref; nulo em discagem direta.
   */
  origemSistema?: string;
  origemRef?: string;
}

export interface ConferenceCall {
  id: string;
  participantIds: string[];
  startedAt: Date;
  duration: number;
  isActive: boolean;
  isRecording: boolean;
  recordingStartedAt?: Date;
}

export interface ChannelConfig {
  id: CallChannel;
  name: string;
  enabled: boolean;
  configured: boolean;
  icon: string;
  description: string;
}

const MAX_SIMULTANEOUS_CALLS = 3;

/**
 * Etapa 118 (A-035): o limite real vem do agente (`agents.max_concurrent_calls`,
 * default 1). A constante acima fica como teto absoluto — defesa em profundidade,
 * nao a regra. Sem agente configurado, vale o teto.
 */
function limiteDoAgente(maxDoAgente: number | null | undefined): number {
  if (typeof maxDoAgente !== 'number' || !Number.isFinite(maxDoAgente)) return MAX_SIMULTANEOUS_CALLS;
  return Math.min(Math.max(1, Math.trunc(maxDoAgente)), MAX_SIMULTANEOUS_CALLS);
}

/** Coluna so existe depois da migration 20261129200000: erro de coluna ausente nao derruba a chamada. */
async function lerLimiteDoAgente(agentId: string | null | undefined): Promise<number> {
  if (!agentId) return MAX_SIMULTANEOUS_CALLS;
  const { data, error } = await supabase
    .from('agents')
    .select('max_concurrent_calls')
    .eq('id', agentId)
    .maybeSingle();
  if (error) return MAX_SIMULTANEOUS_CALLS;
  const bruto = (data as { max_concurrent_calls?: number } | null)?.max_concurrent_calls;
  return limiteDoAgente(bruto);
}

/** Checagem de compliance (DNC + horario legal) antes de discar. */
export type PreDialCheck = (
  phone: string,
  regionCode?: string,
) => Promise<{ canDial: boolean; reasons: string[] }>;

export interface InitiateCallOptions {
  /**
   * Chamada recebida: DNC e horario legal governam a discagem, nao o
   * atendimento. Sem isto, um telefone da DNC nao conseguiria nem atender.
   */
  skipComplianceCheck?: boolean;
  /** Sentido gravado em call_sessions. Sem isto, 'outbound': quem chama a funcao esta discando. */
  direction?: CallDirection;
  /**
   * Fase A4: de qual sistema veio o numero discado. Quem chama so manda isto
   * quando o telefone na tela ainda e o que chegou pelo deep link -- se o
   * operador trocou o numero, a ligacao nao e mais daquele registro.
   */
  origemExterna?: { sistema: string | null; ref: string | null };
}

const AVAILABLE_CHANNELS: ChannelConfig[] = [
  { id: 'webrtc', name: 'WebRTC', enabled: false, configured: false, icon: 'Radio', description: 'Chamadas via navegador com IA (requer configuração)' },
  { id: 'wavoip', name: 'Wavoip', enabled: false, configured: false, icon: 'MessageCircle', description: 'Chamadas via WhatsApp (requer configuração)' },
  { id: 'sip', name: 'SIP Genérico', enabled: true, configured: true, icon: 'Headphones', description: 'Servidor SIP próprio' },
];

export function useMultiChannelCall(preDialCheck?: PreDialCheck) {
  const [activeChannel, setActiveChannel] = useState<CallChannel>('sip');
  const [activeCalls, setActiveCalls] = useState<CallSession[]>([]);
  const [activeCallId, setActiveCallId] = useState<string | null>(null);
  const [callHistory, setCallHistory] = useState<CallSession[]>([]);
  const [channels, setChannels] = useState<ChannelConfig[]>(AVAILABLE_CHANNELS);
  const [conference, setConference] = useState<ConferenceCall | null>(null);
  const conferenceDurationRef = useRef<number | null>(null);

  const { currentSession, endSession, startSession, addAnalysis: addCallAnalysis, addTranscript: addDbTranscript } = useCallSession();
  const { profile } = useAuthContext();

  // Etapa 118: limite do agente logado, recarregado quando ele troca.
  const agentId = profile?.agent_id ?? null;
  const [limiteDeChamadas, setLimiteDeChamadas] = useState(MAX_SIMULTANEOUS_CALLS);
  useEffect(() => {
    let vivo = true;
    lerLimiteDoAgente(agentId).then((limite) => {
      if (vivo) setLimiteDeChamadas(limite);
    });
    return () => { vivo = false; };
  }, [agentId]);

  const { startDurationTimer, stopDurationTimer, startHoldTimer, stopHoldTimer, stopAllTimers } = useCallTimers(setActiveCalls);

  // E059/E-transfer: fecha a sessão de uma chamada encerrada no banco e no CRM,
  // qualquer que seja o motivo do fim (desligou, abandonou ou foi transferida).
  // Definido antes de useCallTransfer para que completeTransfer use o mesmo
  // caminho de fechamento que endCall — antes, uma transferência completada
  // removia a chamada de activeCalls sem nunca chamar endSession, deixando o
  // call_sessions aberto para sempre.
  const closeCallSessionInDbRef = useRef<(ended: CallSession) => void>(() => {});

  const { transferCall, completeTransfer, cancelTransfer } = useCallTransfer(
    activeCalls, activeCallId, setActiveCalls, setActiveCallId, setActiveChannel, stopDurationTimer, setCallHistory,
    (ended) => closeCallSessionInDbRef.current(ended)
  );

  const currentCall = activeCalls.find(c => c.id === activeCallId) || null;

  const initiateCall = useCallback(async (
    channel: CallChannel,
    phoneNumber?: string,
    contactName?: string,
    options?: InitiateCallOptions,
  ): Promise<CallSession | null> => {
    if (activeCalls.length >= limiteDeChamadas) return null;

    // Barreira de compliance no ponto unico por onde a discagem passa. Antes
    // o bloqueio existia so em PhoneDialer, e /calls discava para numero da
    // DNC e fora do horario legal sem nenhuma checagem.
    if (phoneNumber && !options?.skipComplianceCheck && preDialCheck) {
      try {
        const { canDial, reasons } = await preDialCheck(phoneNumber);
        if (!canDial) {
          log.warn(`Discagem bloqueada por compliance: ${reasons.join(' · ')}`);
          toast.error('Chamada bloqueada por compliance', { description: reasons.join(' · ') });
          return null;
        }
      } catch (error) {
        // Etapa 035: fail-closed. Antes este catch liberava a discagem --
        // bastava a checagem falhar para ligar para qualquer numero.
        log.error('preDialCheck falhou; discagem bloqueada', error);
        toast.error('Chamada bloqueada por compliance', {
          description: 'Não foi possível verificar a lista DNC e o horário legal. Tente novamente.',
        });
        return null;
      }
    }

    const newCall: CallSession = {
      id: `call-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, channel, status: 'connecting', direction: options?.direction ?? 'outbound',
      phoneNumber, contactName, startedAt: new Date(), duration: 0, totalHoldTime: 0,
      holdCount: 0, isMuted: false, isOnHold: false, isRecording: false, isInConference: false, transcripts: [],
      origemSistema: options?.origemExterna?.sistema ?? undefined,
      origemRef: options?.origemExterna?.ref ?? undefined,
    };
    setActiveCalls(prev => [...prev, newCall]);
    setActiveCallId(newCall.id);
    setActiveChannel(channel);
    return newCall;
  }, [activeCalls.length, preDialCheck, limiteDeChamadas]);

  const switchToCall = useCallback((callId: string) => {
    const call = activeCalls.find(c => c.id === callId);
    if (call) { setActiveCallId(callId); setActiveChannel(call.channel); }
  }, [activeCalls]);

  const updateCallStatus = useCallback((status: CallStatus, callId?: string) => {
    const targetId = callId || activeCallId;
    if (!targetId) return;

    // E058: grava call_sessions quando a chamada é atendida (transição qualquer → active)
    if (status === 'active') {
      setActiveCalls(prev => {
        const call = prev.find(c => c.id === targetId);
        if (call && call.status !== 'active' && !call.dbSessionId) {
          void (async () => {
            const session = await startSession(
              call.contactName ?? 'Cliente',
              call.phoneNumber ?? '',
              profile?.full_name ?? undefined,
              call.direction,
              { sistema: call.origemSistema ?? null, ref: call.origemRef ?? null },
            );
            if (session) {
              // O CRM proprio nao precisa de registro previo: call_sessions grava
              // a chamada e o gatilho z_ligacao_registrada_publica publica
              // ligacao.registrada no barramento.
              setActiveCalls(p => p.map(c => c.id === targetId ? { ...c, dbSessionId: session.id, agentName: profile?.full_name ?? undefined } : c));
            } else {
              log.error('startSession returned null — call_sessions não gravado');
            }
          })();
        }
        return prev;
      });
    }

    setActiveCalls(prev => prev.map(call => {
      if (call.id !== targetId) return call;
      if (status === 'active' && call.status !== 'active') startDurationTimer(targetId);
      return { ...call, status };
    }));
  }, [activeCallId, startDurationTimer, startSession, profile]);

  // E059/E-transfer: fecha a sessão de uma chamada encerrada no banco e no CRM,
  // qualquer que seja o motivo do fim (desligou, abandonou ou foi transferida).
  // Extraído de endCall para que completeTransfer use o mesmo caminho — antes,
  // uma transferência completada removia a chamada de activeCalls sem nunca
  // chamar endSession, deixando o call_sessions aberto para sempre.
  const closeCallSessionInDb = useCallback((ended: CallSession) => {
    // E059: fecha a chamada no banco — só se a sessão ainda não foi encerrada
    // (currentSession === null indica que ActiveCallBar já chamou endSession com resumo)
    if (ended.dbSessionId && currentSession) {
      const wasAnswered = ended.status === 'active' || ended.status === 'on-hold' ||
        ended.status === 'conference' || ended.status === 'transferring';
      const wasRinging = ended.status === 'ringing';
      const finalStatus = wasAnswered ? 'completed' : wasRinging ? 'missed' : 'abandoned';
      // E059: o desfecho vai para o banco, nao so para o log — a taxa de
      // abandono e o nivel de servico (etapas 103/104) dependem dele.
      void endSession(ended.duration, undefined, finalStatus).catch(err => {
        log.error(`endSession falhou (${finalStatus}):`, err);
      });
    } else if (!ended.dbSessionId) {
      // Sem sessão no banco (nunca chegou a "active") a chamada perdida não
      // deixava rastro: a taxa de abandono e o nível de serviço (etapas 103/104)
      // ignoravam justamente as chamadas que ninguém atendeu. Grava agora, já
      // no desfecho final, como o doc 08 §5 (Lado B) recomenda.
      const wasAnswered = ended.status === 'active' || ended.status === 'on-hold' ||
        ended.status === 'conference' || ended.status === 'transferring';
      const finalStatus: EndedCallStatus = wasAnswered
        ? 'completed'
        : ended.status === 'ringing' ? 'missed' : 'abandoned';
      void (async () => {
        const { error } = await supabase.from('call_sessions').insert({
          caller_name: ended.contactName ?? 'Cliente',
          caller_phone: ended.phoneNumber ?? '',
          agent_name: profile?.full_name ?? undefined,
          direction: ended.direction ?? 'inbound',
          status: finalStatus,
          ended_at: new Date().toISOString(),
          duration_seconds: Math.max(0, Math.round(ended.duration)),
          origem_sistema: ended.origemSistema ?? null,
          origem_ref: ended.origemRef ?? null,
        });
        if (error) log.error(`call_sessions não gravado (${finalStatus}):`, error);
      })();
    }
  }, [currentSession, endSession, profile]);
  closeCallSessionInDbRef.current = closeCallSessionInDb;

  const endCall = useCallback((callId?: string) => {
    const targetId = callId || activeCallId;
    if (!targetId) return;
    stopDurationTimer(targetId);
    const ended = activeCalls.find(c => c.id === targetId);
    if (ended) {
      setCallHistory(prev => [{ ...ended, status: 'ended' as CallStatus }, ...prev].slice(0, 50));
      closeCallSessionInDb(ended);
    }
    setActiveCalls(prev => {
      const remaining = prev.filter(c => c.id !== targetId);
      if (remaining.length > 0 && activeCallId === targetId) { setActiveCallId(remaining[0].id); setActiveChannel(remaining[0].channel); }
      else if (remaining.length === 0) setActiveCallId(null);
      return remaining;
    });
  }, [activeCallId, activeCalls, stopDurationTimer, closeCallSessionInDb]);

  const endAllCalls = useCallback(() => {
    stopAllTimers();
    activeCalls.forEach(call => setCallHistory(prev => [{ ...call, status: 'ended' as CallStatus }, ...prev].slice(0, 50)));
    setActiveCalls([]); setActiveCallId(null);
  }, [activeCalls, stopAllTimers]);

  const toggleMute = useCallback((callId?: string) => {
    const id = callId || activeCallId; if (!id) return;
    setActiveCalls(prev => prev.map(c => c.id === id ? { ...c, isMuted: !c.isMuted } : c));
  }, [activeCallId]);

  // Persist hold event to database
  const persistHoldEvent = useCallback(async (_callId: string, callSessionId: string | undefined, agentName: string | undefined, action: 'start' | 'end', durationSeconds?: number) => {
    // E066: sem dbSessionId a chamada ainda não foi gravada — não persiste hold_event órfão
    if (!callSessionId) {
      log.error('persistHoldEvent: callSessionId ausente, hold_event não gravado');
      return;
    }
    try {
      if (action === 'start') {
        const { error: holdError } = await supabase.from('hold_events').insert({ call_session_id: callSessionId, agent_name: agentName || null, started_at: new Date().toISOString() });
        // Sem o hold gravado a duração de espera do relatório perde este trecho.
        if (holdError) log.error('persistHoldEvent: falha ao gravar o hold', holdError);
      } else {
        const { data: ev, error: evError } = await supabase.from('hold_events').select('id').eq('call_session_id', callSessionId).is('ended_at', null).order('started_at', { ascending: false }).limit(1).maybeSingle();
        if (evError) {
          // Sem a leitura do hold aberto ele fica sem ended_at e a duração de espera
          // do relatório vira lixo: registrar em vez de descartar.
          log.error('persistHoldEvent: falha ao localizar o hold aberto', evError);
        } else if (ev) {
          const { error: closeError } = await supabase.from('hold_events').update({ ended_at: new Date().toISOString(), duration_seconds: durationSeconds || 0 }).eq('id', ev.id);
          if (closeError) log.error('persistHoldEvent: falha ao fechar o hold', closeError);
        }
      }
    } catch (error) {
      // Rede caindo no meio: o hold pode ficar sem ended_at e o calculo de espera
      // do relatorio tolera isso (ver comentarios acima). Nao interrompe a chamada.
      log.error('Error persisting hold event:', error);
    }
  }, []);

  const toggleHold = useCallback((callId?: string) => {
    const id = callId || activeCallId; if (!id) return;
    setActiveCalls(prev => prev.map(call => {
      if (call.id !== id) return call;
      const newHold = !call.isOnHold;
      if (newHold) {
        startHoldTimer(id);
        persistHoldEvent(id, call.dbSessionId, call.agentName, 'start');
        return { ...call, isOnHold: true, holdStartedAt: new Date(), holdCount: call.holdCount + 1, status: 'on-hold' as CallStatus };
      } else {
        stopHoldTimer(id);
        const dur = call.holdStartedAt ? Math.floor((Date.now() - call.holdStartedAt.getTime()) / 1000) : 0;
        persistHoldEvent(id, call.dbSessionId, call.agentName, 'end', dur);
        return { ...call, isOnHold: false, holdStartedAt: undefined, status: 'active' as CallStatus };
      }
    }));
  }, [activeCallId, startHoldTimer, stopHoldTimer, persistHoldEvent]);

  const setCallDbSession = useCallback((callId: string, dbSessionId: string, agentName?: string) => {
    setActiveCalls(prev => prev.map(c => c.id === callId ? { ...c, dbSessionId, agentName } : c));
  }, []);

  const toggleRecording = useCallback((callId?: string) => {
    const id = callId || activeCallId; if (!id) return;
    setActiveCalls(prev => prev.map(c => c.id === id ? { ...c, isRecording: !c.isRecording } : c));
  }, [activeCallId]);

  const addTranscript = useCallback((role: 'user' | 'agent' | 'system', text: string, callId?: string) => {
    const id = callId || activeCallId; if (!id) return;
    setActiveCalls(prev => prev.map(c => c.id === id ? { ...c, transcripts: [...c.transcripts, { role, text, timestamp: new Date() }] } : c));
  }, [activeCallId]);

  const configureChannel = useCallback((channelId: CallChannel, config: Partial<ChannelConfig>) => {
    setChannels(prev => prev.map(ch => ch.id === channelId ? { ...ch, ...config } : ch));
  }, []);

  const getCallById = useCallback((callId: string) => activeCalls.find(c => c.id === callId) || null, [activeCalls]);

  // Conference operations
  const startConference = useCallback((callIds: string[]) => {
    if (callIds.length < 2) return null;
    const conferenceId = `conf-${Date.now()}`;
    const now = new Date();
    setActiveCalls(prev => prev.map(call => callIds.includes(call.id) ? { ...call, isInConference: true, isOnHold: false, isRecording: true, status: 'conference' as CallStatus, conferenceId } : call));
    const nc: ConferenceCall = { id: conferenceId, participantIds: callIds, startedAt: now, duration: 0, isActive: true, isRecording: true, recordingStartedAt: now };
    setConference(nc);
    conferenceDurationRef.current = window.setInterval(() => { setConference(p => p ? { ...p, duration: p.duration + 1 } : null); }, 1000);
    return nc;
  }, []);

  const addToConference = useCallback((callId: string) => {
    if (!conference) return;
    setActiveCalls(prev => prev.map(c => c.id === callId ? { ...c, isInConference: true, isOnHold: false, isRecording: conference.isRecording, status: 'conference' as CallStatus, conferenceId: conference.id } : c));
    setConference(p => p ? { ...p, participantIds: [...p.participantIds, callId] } : null);
  }, [conference]);

  const endConference = useCallback(() => {
    if (!conference) return;
    if (conferenceDurationRef.current) { clearInterval(conferenceDurationRef.current); conferenceDurationRef.current = null; }
    setActiveCalls(prev => prev.map(c => c.conferenceId === conference.id ? { ...c, isInConference: false, isRecording: false, status: 'active' as CallStatus, conferenceId: undefined } : c));
    setConference(null);
  }, [conference]);

  const removeFromConference = useCallback((callId: string) => {
    if (!conference) return;
    setActiveCalls(prev => prev.map(c => c.id === callId ? { ...c, isInConference: false, status: 'active' as CallStatus, conferenceId: undefined } : c));
    const newIds = conference.participantIds.filter(id => id !== callId);
    if (newIds.length < 2) endConference();
    else setConference(p => p ? { ...p, participantIds: newIds } : null);
  }, [conference, endConference]);

  const toggleConferenceRecording = useCallback(() => {
    if (!conference) return;
    const nr = !conference.isRecording;
    setActiveCalls(prev => prev.map(c => c.conferenceId === conference.id ? { ...c, isRecording: nr } : c));
    setConference(p => p ? { ...p, isRecording: nr, recordingStartedAt: nr ? new Date() : undefined } : null);
  }, [conference]);

  const getCallsAvailableForConference = useCallback(() => activeCalls.filter(c => !c.isInConference && (c.status === 'active' || c.status === 'on-hold')), [activeCalls]);

  useEffect(() => {
    return () => { stopAllTimers(); if (conferenceDurationRef.current) clearInterval(conferenceDurationRef.current); };
  }, [stopAllTimers]);

  // Achado 50: o relogio de 1 s reescrevia `activeCalls` inteiro e o objeto do
  // contexto era literal novo a cada render, entao todo consumidor (barra de
  // chamada, discador, softphone, SIP, preditivo) redesenhava 1x por segundo
  // so para trocar o mostrador de segundos durante a chamada inteira.
  // A lista entregue ao contexto troca somente quando um campo que nao seja o
  // contador muda; quem mostra a duracao usa `useDuracaoDaChamada`.
  const chamadasSemRelogio = useMemo(
    () => activeCalls.map(({ duration: _duration, ...resto }) => resto as CallSession),
    [activeCalls],
  );
  const chaveConferencia = conference ? { ...conference, duration: 0 } : null;
  const conferenciaSemRelogio = useMemo(
    () => chaveConferencia,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a chave ja vem sem o contador
    [chaveConferencia],
  );

  return useMemo(() => ({
    activeChannel, currentCall, activeCalls: chamadasSemRelogio, activeCallId, callHistory, channels,
    conference: conferenciaSemRelogio,
    isInCall: activeCalls.length > 0, canAddCall: activeCalls.length < limiteDeChamadas, maxCalls: limiteDeChamadas,
    setActiveChannel, initiateCall, switchToCall, updateCallStatus, endCall, endAllCalls,
    toggleMute, toggleHold, toggleRecording, addTranscript, configureChannel, getCallById,
    startConference, addToConference, removeFromConference, endConference, getCallsAvailableForConference, toggleConferenceRecording,
    transferCall, completeTransfer, cancelTransfer, setCallDbSession,
    // Passthrough de useCallSession para consumo via CallContext (evita multiplas instancias)
    currentSession, endDbSession: endSession, addCallAnalysis, addDbTranscript,
  }), [activeChannel, currentCall, chamadasSemRelogio, activeCallId, callHistory, channels, conferenciaSemRelogio, activeCalls, limiteDeChamadas, setActiveChannel, initiateCall, switchToCall, updateCallStatus, endCall, endAllCalls, toggleMute, toggleHold, toggleRecording, addTranscript, configureChannel, getCallById, startConference, addToConference, removeFromConference, endConference, getCallsAvailableForConference, toggleConferenceRecording, transferCall, completeTransfer, cancelTransfer, setCallDbSession, currentSession, endSession, addCallAnalysis, addDbTranscript]);
}
