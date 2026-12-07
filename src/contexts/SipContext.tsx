import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { useSipCall } from '@/hooks/useSipCall';
import { useCallContext } from '@/contexts/CallContext';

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
  const { activeCalls, activeCallId } = useCallContext();

  const call = activeCalls.find(c => c.id === activeCallId) ?? null;
  const isSip = call?.channel === 'sip';
  const muted = Boolean(call?.isMuted);
  const onHold = Boolean(call?.isOnHold);
  const { toggleMute, toggleHold } = sip;

  // Ponte estado da chamada -> audio: quem clica mute/espera em qualquer tela
  // altera `activeCalls` e o SIP aplica no `RTCSession` de verdade.
  useEffect(() => { if (isSip) toggleMute(muted); }, [isSip, muted, toggleMute]);
  useEffect(() => { if (isSip) toggleHold(onHold); }, [isSip, onHold, toggleHold]);

  return <SipContext.Provider value={sip}>{children}</SipContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components -- standard context hook pattern
export function useSipContext(): SipEngine {
  const ctx = useContext(SipContext);
  if (!ctx) throw new Error('useSipContext must be used within SipProvider');
  return ctx;
}
