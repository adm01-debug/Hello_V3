import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { useSipCall } from '@/hooks/useSipCall';
import { useCallContext } from '@/contexts/CallContext';
import { toast } from 'sonner';

export type SipEngine = ReturnType<typeof useSipCall>;

const SipContext = createContext<SipEngine | null>(null);

/**
 * Um unico motor SIP para toda a area autenticada.
 *
 * Antes o `useSipCall()` era instanciado dentro de cada tela: cada instancia abria
 * seu proprio UA/registro e, ao trocar de rota, a sessao era descartada junto com
 * o componente. Consequencia pratica: mute/espera clicados na barra de chamada
 * (que fica no layout, fora da pagina) mudavam so o estado da UI e o cliente
 * continuava ouvindo; a chamada tambem caia se o usuario saisse de /calls.
 *
 * Aqui o motor sobe uma vez no layout protegido e e compartilhado por contexto.
 */
export function SipProvider({ children }: { children: ReactNode }) {
  const sip = useSipCall();
  const { activeCalls, activeCallId, cancelTransfer } = useCallContext();
  const transferredRef = useRef<string | null>(null);

  const call = activeCalls.find(c => c.id === activeCallId) ?? null;
  const isSip = call?.channel === 'sip';
  const muted = Boolean(call?.isMuted);
  const onHold = Boolean(call?.isOnHold);
  const { toggleMute, toggleHold } = sip;

  // Ponte estado da chamada -> audio: quem clica mute/espera em qualquer tela
  // altera `activeCalls` e o SIP aplica no `RTCSession` de verdade.
  useEffect(() => { if (isSip) toggleMute(muted); }, [isSip, muted, toggleMute]);
  useEffect(() => { if (isSip) toggleHold(onHold); }, [isSip, onHold, toggleHold]);

  // Item 073: antes a transferencia so trocava o estado do painel. O destino que
  // o agente escolheu agora vai para o PBX por REFER; se a operadora recusar, o
  // painel nao pode mostrar a chamada como transferida.
  const { transferCall } = sip;
  const transferPhone = call?.transferTarget?.phoneNumber ?? null;
  const isTransferring = Boolean(call?.isTransferring);
  const callId = call?.id ?? null;
  useEffect(() => {
    // Desistir (cancelar) libera a proxima tentativa na mesma chamada.
    if (!isTransferring) { transferredRef.current = null; return; }
    if (!isSip || !transferPhone || !callId) return;
    if (transferredRef.current === callId) return;
    transferredRef.current = callId;
    try {
      transferCall(transferPhone);
    } catch (e) {
      transferredRef.current = null;
      toast.error(e instanceof Error ? e.message : 'Nao foi possivel transferir a chamada');
      cancelTransfer(callId);
    }
  }, [isSip, isTransferring, transferPhone, callId, transferCall, cancelTransfer]);

  return <SipContext.Provider value={sip}>{children}</SipContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components -- standard context hook pattern
export function useSipContext(): SipEngine {
  const ctx = useContext(SipContext);
  if (!ctx) throw new Error('useSipContext must be used within SipProvider');
  return ctx;
}
