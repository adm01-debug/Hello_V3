import { useState, useCallback, useRef, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { checkDialingGate } from '@/lib/dialer/dialing-gate';
import { parseEdgeErrorFromContext } from '@/lib/edgeError';
import { logger } from '@/lib/logger';

export type WavoipStatus = 'disconnected' | 'connecting' | 'connected' | 'calling' | 'active' | 'error';

/** Mensagem que a edge escreveu no corpo do erro HTTP; vazio quando não há corpo. */
async function mensagemDoCorpo(error: unknown): Promise<string> {
  const contexto = (error as { context?: unknown } | null)?.context;
  if (!(contexto instanceof Response)) return '';
  const parsed = await parseEdgeErrorFromContext(error);
  return parsed.message ?? '';
}


export interface WavoipCallState {
  status: WavoipStatus;
  callId: string | null;
  phoneNumber: string | null;
  duration: number;
  isConfigured: boolean;
  error: string | null;
}

export function useWavoipCall() {
  const [state, setState] = useState<WavoipCallState>({
    status: 'disconnected',
    callId: null,
    phoneNumber: null,
    duration: 0,
    isConfigured: false,
    error: null
  });

  const durationIntervalRef = useRef<number | null>(null);

  // Stop duration timer
  const stopDurationTimer = useCallback(() => {
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
      durationIntervalRef.current = null;
    }
  }, []);

  // Check if Wavoip is configured
  const checkConfiguration = useCallback(async (): Promise<boolean> => {
    try {
      const { data, error } = await supabase.functions.invoke('wavoip-call', {
        body: { action: 'connect' }
      });

      if (error || !data?.success) {
        if (error) logger.error('Wavoip config check error:', error);
        const detalhe = error ? await mensagemDoCorpo(error) : '';
        setState(prev => ({ 
          ...prev, 
          isConfigured: false, 
          status: 'disconnected',
          error: detalhe || 'Erro ao verificar configuração' 
        }));
        return false;
      }

      const isConfigured = data?.success && data?.connected;
      setState(prev => ({ 
        ...prev, 
        isConfigured, 
        status: isConfigured ? 'connected' : 'disconnected',
        error: isConfigured ? null : 'Token Wavoip não configurado'
      }));
      
      return isConfigured;
    } catch (error) {
      logger.error('Wavoip check error:', error);
      setState(prev => ({ 
        ...prev, 
        isConfigured: false, 
        error: 'Falha na conexão' 
      }));
      return false;
    }
  }, []);

  // Start a Wavoip call
  const startCall = useCallback(async (phoneNumber: string): Promise<boolean> => {
    if (!phoneNumber) {
      toast.error('Número de telefone é obrigatório');
      return false;
    }

    // Etapa 297: mesma porta de conformidade do softphone SIP — lista de
    // nao-perturbe e horario legal valem para o canal WhatsApp-Voz tambem.
    const gate = await checkDialingGate(phoneNumber);
    if (!gate.allowed) {
      for (const reason of gate.reasons) toast.error(reason);
      return false;
    }

    setState(prev => ({ 
      ...prev, 
      status: 'connecting', 
      phoneNumber, 
      duration: 0,
      error: null 
    }));

    try {
      const { data, error } = await supabase.functions.invoke('wavoip-call', {
        body: { 
          action: 'start', 
          whatsappId: phoneNumber 
        }
      });

      if (error || !data?.success) {
        const detalhe = error ? await mensagemDoCorpo(error) : '';
        const errorMsg = data?.error || detalhe || 'Falha ao iniciar chamada';
        setState(prev => ({ 
          ...prev, 
          status: 'error', 
          error: errorMsg 
        }));
        toast.error(errorMsg);
        return false;
      }

      setState(prev => ({ 
        ...prev, 
        status: 'calling', 
        callId: data.callId 
      }));

      // E100: o canal wavoip nao esta implementado (a edge responde 501), portanto este
      // caminho so roda se a edge voltar a inventar `success`. Nao anuncia "chamada
      // iniciada" — a interface nao deve afirmar chamada inexistente.
      return true;
    } catch (error) {
      logger.error('Wavoip start call error:', error);
      const detalhe = await mensagemDoCorpo(error);
      const errorMsg = detalhe || (error instanceof Error ? error.message : 'Erro desconhecido');
      setState(prev => ({ 
        ...prev, 
        status: 'error', 
        error: errorMsg 
      }));
      toast.error(errorMsg);
      return false;
    }
  }, []);

  // End the current call
  const endCall = useCallback(async (): Promise<boolean> => {
    if (!state.callId) {
      stopDurationTimer();
      setState(prev => ({ 
        ...prev, 
        status: 'connected', 
        callId: null, 
        phoneNumber: null 
      }));
      return true;
    }

    try {
      const { data, error } = await supabase.functions.invoke('wavoip-call', {
        body: { 
          action: 'end', 
          callId: state.callId 
        }
      });

      stopDurationTimer();

      if (error || !data?.success) {
        logger.warn('Wavoip end call warning:', data?.error);
      }

      setState(prev => ({ 
        ...prev, 
        status: 'connected', 
        callId: null, 
        phoneNumber: null,
        duration: 0
      }));

      toast.info('Chamada WhatsApp encerrada');
      return true;
    } catch (error) {
      logger.error('Wavoip end call error:', error);
      stopDurationTimer();
      setState(prev => ({ 
        ...prev, 
        status: 'connected', 
        callId: null, 
        phoneNumber: null,
        duration: 0
      }));
      return true; // Still consider it ended
    }
  }, [state.callId, stopDurationTimer]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopDurationTimer();
    };
  }, [stopDurationTimer]);

  // Check configuration on mount
  useEffect(() => {
    checkConfiguration();
  }, [checkConfiguration]);

  return {
    ...state,
    isInCall: state.status === 'calling' || state.status === 'active',
    checkConfiguration,
    startCall,
    endCall
  };
}
