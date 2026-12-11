import { useCallback } from 'react';
import type { CallSession, CallStatus, TransferTarget, TransferType } from './useMultiChannelCall';

/**
 * Manages call transfer operations (blind and attended).
 *
 * Nenhum canal de telefonia do produto (WaVoIP, SIP, WebRTC) expõe um evento de
 * confirmação de transferência: o PBX não avisa quando o destino atende. Por isso
 * a chamada permanece em `isTransferring` até o agente confirmar (completeTransfer)
 * ou desistir (cancelTransfer) — concluir por timer esconderia do painel uma
 * chamada que ainda está com o cliente na linha.
 */
export function useCallTransfer(
  activeCalls: CallSession[],
  activeCallId: string | null,
  setActiveCalls: React.Dispatch<React.SetStateAction<CallSession[]>>,
  setActiveCallId: React.Dispatch<React.SetStateAction<string | null>>,
  setActiveChannel: React.Dispatch<React.SetStateAction<import('./useMultiChannelCall').CallChannel>>,
  stopDurationTimer: (callId: string) => void,
  setCallHistory: React.Dispatch<React.SetStateAction<CallSession[]>>,
  /**
   * Fecha a sessão da chamada no banco (call_sessions/call_summaries) e no CRM
   * (Bitrix), igual ao que endCall já faz. Antes, completeTransfer só mexia em
   * estado local do React: o call_sessions de uma chamada transferida nunca
   * ganhava ended_at/status final, e o CALL_ID do Bitrix nunca era fechado —
   * a chamada ficava "aberta" para sempre nos relatórios (103/104).
   */
  closeCallSessionInDb?: (ended: CallSession) => void,
) {
  const completeTransfer = useCallback((callId: string) => {
    const call = activeCalls.find(c => c.id === callId);
    if (!call) return;

    stopDurationTimer(callId);

    const transferredCall: CallSession = { ...call, status: 'ended' };
    setCallHistory(prev => [transferredCall, ...prev].slice(0, 50));
    // Passa `call` (status pré-mutação, ex.: 'active'/'transferring'), não
    // `transferredCall` (já 'ended') — closeCallSessionInDb usa o status
    // original para decidir completed/missed/abandoned, igual a endCall.
    closeCallSessionInDb?.(call);

    setActiveCalls(prev => prev.filter(c => c.id !== callId));

    const remaining = activeCalls.filter(c => c.id !== callId);
    if (remaining.length > 0 && activeCallId === callId) {
      setActiveCallId(remaining[0].id);
      setActiveChannel(remaining[0].channel);
    } else if (remaining.length === 0) {
      setActiveCallId(null);
    }
  }, [activeCalls, activeCallId, stopDurationTimer, setActiveCalls, setActiveCallId, setActiveChannel, setCallHistory, closeCallSessionInDb]);

  const transferCall = useCallback((
    callId: string,
    target: TransferTarget,
    transferType: TransferType
  ) => {
    setActiveCalls(prev => prev.map(call => {
      if (call.id !== callId) return call;

      if (transferType === 'blind') {
        return {
          ...call,
          status: 'transferring' as CallStatus,
          isTransferring: true,
          transferTarget: target,
        };
      } else {
        return {
          ...call,
          isOnHold: true,
          status: 'on-hold' as CallStatus,
          isTransferring: true,
          transferTarget: target,
        };
      }
    }));
  }, [setActiveCalls]);

  const cancelTransfer = useCallback((callId: string) => {
    setActiveCalls(prev => prev.map(call => {
      if (call.id !== callId) return call;
      return {
        ...call,
        isOnHold: false,
        status: 'active' as CallStatus,
        isTransferring: false,
        transferTarget: undefined,
      };
    }));
  }, [setActiveCalls]);

  return { transferCall, completeTransfer, cancelTransfer };
}
