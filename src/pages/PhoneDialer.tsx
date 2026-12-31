import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Sparkles, Radio, Headphones, MessageCircle, Keyboard } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { usePageTitle } from '@/hooks/usePageTitle';
import { type CallChannel } from '@/hooks/useMultiChannelCall';
import { useCallContext } from '@/contexts/CallContext';
import { useCallHistory } from '@/hooks/useCallHistory';
import { useSipContext } from '@/contexts/SipContext';
import { useDialerFavorites } from '@/hooks/useDialerFavorites';
import { useDNCCompliance } from '@/hooks/useDNCCompliance';
import { PhoneFrame } from '@/components/dialer/phone/PhoneFrame';
import { PhoneDialpad } from '@/components/dialer/phone/PhoneDialpad';
import { PhoneCallScreen } from '@/components/dialer/phone/PhoneCallScreen';
import { PhoneQuickAccess, type QuickAccessEntry } from '@/components/dialer/phone/PhoneQuickAccess';
import { sanitizeDialInput, isDialable } from '@/components/dialer/phone/phone-utils';
// Achado 49: o dialogo de voz (631 linhas, com particulas, orbe e espectro)
// so aparece sob clique. Carregado de forma estatica, ele entrava no pacote da
// rota "/" - a mais usada do dia - e atrasava a primeira discagem.
const VoiceAssistantDialog = lazy(() =>
  import('@/components/voice/VoiceAssistantDialog').then((m) => ({ default: m.VoiceAssistantDialog })),
);
import { VoiceAssistantOrb } from '@/components/voice/VoiceAssistantOrb';
import type { VoiceIntent } from '@/components/voice/voice-intent';
import {
  ensureNotificationPermission,
  startIncomingCallAlert,
} from '@/lib/incoming-call-alert';
import { formatPhoneDisplay } from '@/components/dialer/phone/phone-utils';
import { useAtalhosChamada } from '@/hooks/useAtalhosChamada';
import { AtalhosChamadaDialog } from '@/components/calls/AtalhosChamadaDialog';

import { useDuracaoDaChamada } from '@/hooks/useDuracaoDaChamada';
const CHANNELS: Array<{ id: CallChannel; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'sip', label: 'SIP', icon: Headphones },
  { id: 'webrtc', label: 'WebRTC', icon: Radio },
  { id: 'wavoip', label: 'WhatsApp', icon: MessageCircle },
];

const STATUS_LABEL: Record<string, string> = {
  connecting: 'Conectando',
  ringing: 'Chamando',
  active: 'Em chamada',
  'on-hold': 'Em espera',
  conference: 'Conferência',
  transferring: 'Transferindo',
};

const PhoneDialer = () => {
  usePageTitle('Discador');
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const call = useCallContext();
  // Achado 50: o relogio do mostrador vive aqui, nao no estado global de chamadas.
  const duracaoDaChamada = useDuracaoDaChamada(call.activeCalls.find((c) => c.id === call.activeCallId)?.startedAt);
  const { sessions, isLoading, error: historyError } = useCallHistory();
  const sip = useSipContext();
  const { preDialCheck } = useDNCCompliance();
  const { favorites: savedFavorites, isFavorite, toggleFavorite, moveFavorite, setFavoriteTag } =
    useDialerFavorites();


  const [input, setInput] = useState('');
  const [isSpeaker, setIsSpeaker] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [atalhosOpen, setAtalhosOpen] = useState(false);
  const [lastDialed, setLastDialed] = useState<string | null>(null);

  const current = call.currentCall;
  const incomingSessionIdRef = useRef<string | null>(null);
  const dialingRef = useRef(false);

  /**
   * Espelha convites SIP entrantes no estado multicanal para que a tela de
   * chamada exiba "Atender/Recusar" com dados reais do chamador.
   */
  useEffect(() => {
    const incoming = sip.incomingCall;
    if (incoming && !incomingSessionIdRef.current) {
      // Marca a linha antes do await: sem isso um re-render durante a criacao
      // da sessao abriria uma segunda sessao para o mesmo convite.
      incomingSessionIdRef.current = 'pendente';
      void (async () => {
        const session = await call.initiateCall(
          'sip',
          incoming.from || 'desconhecido',
          incoming.displayName ?? undefined,
          // Chamada recebida: DNC e horario legal valem para discar, nao para atender.
          { skipComplianceCheck: true, direction: 'inbound' },
        );
        if (!session) {
          // Sem linha livre: rejeita para não deixar o chamador em espera indefinida.
          incomingSessionIdRef.current = null;
          sip.rejectCall();
          toast.warning('Chamada recebida recusada', { description: 'Limite de linhas simultâneas atingido.' });
          return;
        }
        incomingSessionIdRef.current = session.id;
        call.updateCallStatus('ringing', session.id);
      })();
    }
    if (!incoming && incomingSessionIdRef.current) {
      const pendingId = incomingSessionIdRef.current;
      incomingSessionIdRef.current = null;
      // Só encerra se ainda estiver tocando (não atendida)
      const pending = call.getCallById(pendingId);
      if (pending && pending.status === 'ringing') call.endCall(pendingId);
    }
  }, [sip, call]);

  /**
   * Toque + notificação nativa enquanto houver convite não atendido.
   * O alerta é encerrado ao atender, recusar ou quando o chamador desiste.
   */
  const incomingKey = sip.incomingCall
    ? `${sip.incomingCall.from ?? ''}|${sip.incomingCall.displayName ?? ''}`
    : null;
  useEffect(() => {
    if (!incomingKey) return;
    const [from, displayName] = incomingKey.split('|');
    const caller = displayName || formatPhoneDisplay(from) || from || 'Número desconhecido';
    const alert = startIncomingCallAlert('Chamada recebida', caller);
    return () => alert.stop();
  }, [incomingKey]);



  const recents: QuickAccessEntry[] = useMemo(
    () =>
      (sessions ?? [])
        .filter((session) => Boolean(session.caller_phone))
        .slice(0, 12)
        .map((session) => ({
          id: session.id,
          name: session.caller_name || session.caller_phone || 'Desconhecido',
          phone: session.caller_phone as string,
          hint: session.direction === 'inbound' ? 'Recebida' : 'Feita',
        })),
    [sessions],
  );

  const favorites: QuickAccessEntry[] = useMemo(
    () =>
      savedFavorites.map((favorite) => ({
        id: favorite.id,
        name: favorite.label || favorite.phone,
        phone: favorite.phone,
        tag: favorite.tag,
        favorite: true,
      })),
    [savedFavorites],
  );


  const startCall = useCallback(
    async (rawNumber: string, contactName?: string) => {
      // Reentrância: dois toques rápidos no "ligar" passariam pelo pre-dial check antes do estado
      // de chamada mudar e abririam duas sessões. O ref bloqueia a segunda chamada na hora.
      if (dialingRef.current) return;
      const number = sanitizeDialInput(rawNumber);
      if (!isDialable(number)) {
        toast.error('Número inválido', { description: 'Informe pelo menos 3 dígitos.' });
        return;
      }

      dialingRef.current = true;
      try {
        // Bloqueia discagem violando DNC ou fora da janela de horário permitida.
        const { canDial, reasons } = await preDialCheck(number);
        if (!canDial) {
          toast.error('Chamada bloqueada por compliance', { description: reasons.join(' · ') });
          return;
        }

        const session = await call.initiateCall(call.activeChannel, number, contactName);
        if (!session) {
          toast.error('Limite de chamadas simultâneas atingido');
          return;
        }
        setLastDialed(number);
        // Gesto do usuário: momento válido para pedir permissão de notificação.
        void ensureNotificationPermission();
        call.updateCallStatus('ringing', session.id);
        if (call.activeChannel === 'sip') {
          void sip.startCall(number).then((ok) => {
            if (!ok) call.endCall(session.id);
          });
        }
        toast.success('Chamada iniciada', { description: `Canal ${call.activeChannel.toUpperCase()}` });
      } finally {
        dialingRef.current = false;
      }
    },
    [call, sip, preDialCheck],
  );

  // Sem isto a chamada SIP de saida daqui nunca virava 'active': o fluxo so
  // marcava 'ringing' e nenhuma sessao entrava no historico nem no cronometro.
  useEffect(() => {
    if (current?.channel !== 'sip') return;
    if (sip.status !== 'active') return;
    if (current.status === 'active') return;
    call.updateCallStatus('active', current.id);
  }, [sip.status, current?.id, current?.status, current?.channel, call]);

  // Discagem pedida por outra tela (contato, retorno de ligacao): a URL leva so
  // numero e nome; quem manda discar de verdade e `state.autoDial`, que so a
  // navegacao do proprio app consegue criar (achado 52 - link externo nao disca).
  const autoDialPedido = Boolean((location.state as { autoDial?: boolean } | null)?.autoDial);
  const prefillConsumidoRef = useRef(false);
  useEffect(() => {
    if (prefillConsumidoRef.current) return;
    const number = searchParams.get('number');
    if (!number) return;
    prefillConsumidoRef.current = true;
    const nome = searchParams.get('nome') ?? undefined;
    setInput(sanitizeDialInput(number));
    if (autoDialPedido) void startCall(number, nome);
    // Tira os parametros da URL: F5 ou re-render nao rediscam.
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams, startCall, autoDialPedido]);

  const handleVoiceIntent = useCallback(
    (intent: VoiceIntent) => {
      switch (intent.action) {
        case 'dial':
          if (intent.target) startCall(intent.target);
          break;
        case 'hangup':
          sip.endCall();
          call.endCall();
          break;
        case 'mute':
        case 'unmute': {
          const next = !(current?.isMuted ?? false);
          sip.toggleMute(next);
          call.toggleMute();
          break;
        }
        case 'redial':
          if (lastDialed) startCall(lastDialed);
          else toast.info('Nenhuma chamada recente para repetir');
          break;
        case 'history':
          navigate('/history');
          break;
        default:
          break;
      }
    },
    [call, current, lastDialed, navigate, sip, startCall],
  );

  // Suporte a teclado físico no dialpad
  useEffect(() => {
    if (current || assistantOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA'].includes(target.tagName)) return;
      if (/^[0-9*#+]$/.test(event.key)) setInput((prev) => sanitizeDialInput(prev + event.key));
      else if (event.key === 'Backspace') setInput((prev) => prev.slice(0, -1));
      else if (event.key === 'Enter') setInput((prev) => { if (isDialable(prev)) startCall(prev); return prev; });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [current, assistantOpen, startCall]);

  const handleToggleMute = useCallback(() => {
    if (!current) return;
    sip.toggleMute(!current.isMuted);
    call.toggleMute();
  }, [call, current, sip]);

  const handleHangup = useCallback(() => {
    if (!current) return;
    if (sip.incomingCall) sip.rejectCall();
    else if (current.direction === 'inbound' || call.activeChannel === 'sip') sip.endCall();
    call.endCall();
  }, [call, current, sip]);

  const handleAccept = useCallback(() => {
    void sip.answerCall().then((ok) => {
      if (ok) call.updateCallStatus('active');
    });
  }, [call, sip]);

  const tocando = current?.direction === 'inbound' && current.status === 'ringing';
  useAtalhosChamada(
    {
      atender: tocando ? handleAccept : undefined,
      desligar: current ? handleHangup : undefined,
      mudo: current && !tocando ? handleToggleMute : undefined,
      ajuda: () => setAtalhosOpen(true),
    },
    !assistantOpen,
  );

  const handlePaste = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      setInput(sanitizeDialInput(text));
    } catch {
      toast.error('Não foi possível ler a área de transferência');
    }
  }, []);

  return (
    <div className="animate-fade-in space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Discador</h1>
          <p className="text-sm text-muted-foreground">Faça chamadas por teclado ou por voz</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="ghost" className="max-md:h-11" onClick={() => setAtalhosOpen(true)}>
            <Keyboard className="mr-2 h-4 w-4" />
            Atalhos
          </Button>
          <Button type="button" variant="outline" className="max-md:h-11" onClick={() => setAssistantOpen(true)}>
            <Sparkles className="mr-2 h-4 w-4" />
            Assistente de voz
          </Button>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <PhoneFrame className="min-w-0">
          {current ? (
            <PhoneCallScreen
              phoneNumber={current.phoneNumber ?? ''}
              contactName={current.contactName}
              statusLabel={STATUS_LABEL[current.status] ?? 'Chamada'}
              duration={duracaoDaChamada}
              isMuted={current.isMuted}
              isSpeaker={isSpeaker}
              isIncoming={current.direction === 'inbound' && current.status === 'ringing'}
              onToggleMute={handleToggleMute}
              onToggleSpeaker={() => setIsSpeaker((prev) => !prev)}
              onToggleKeypad={() => navigate('/calls')}
              onAddCall={() => navigate('/calls')}
              onVideo={() => navigate('/video-conference')}
              onContacts={() => navigate('/contacts')}
              onHangup={handleHangup}
              onAccept={handleAccept}
            />
          ) : (
            <>
              <div className="flex justify-center gap-2 pb-2" role="group" aria-label="Canal de chamada">
                {CHANNELS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => call.setActiveChannel(id)}
                    aria-pressed={call.activeChannel === id}
                    className={cn(
                      'flex items-center gap-1.5 rounded-full border border-border/50 px-3 py-1.5 text-xs transition-colors max-md:h-11',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      call.activeChannel === id
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-card/60 text-muted-foreground hover:bg-accent',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>
              <PhoneDialpad
                value={input}
                onDigit={(digit) => setInput((prev) => sanitizeDialInput(prev + digit))}
                onBackspace={() => setInput((prev) => prev.slice(0, -1))}
                onClear={() => setInput('')}
                onCall={() => startCall(input)}
              />
            </>
          )}
        </PhoneFrame>

        <div className="min-h-[400px] min-w-0">
          <PhoneQuickAccess
            recents={recents}
            favorites={favorites}
            isLoading={isLoading}
            error={historyError}
            onSelect={(phone, name) => {
              setInput(sanitizeDialInput(phone));
              if (name) toast.info(name, { description: 'Número carregado no discador' });
            }}
            isFavorite={isFavorite}
            onToggleFavorite={toggleFavorite}
            onReorderFavorite={moveFavorite}
            onSetFavoriteTag={setFavoriteTag}

            onPaste={handlePaste}
            onOpenContacts={() => navigate('/contacts')}
          />
        </div>
      </div>

      <button
        type="button"
        onClick={() => setAssistantOpen(true)}
        aria-label="Abrir assistente de voz"
        className="fixed bottom-6 right-6 z-40 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <VoiceAssistantOrb size={64} active={assistantOpen} />
      </button>

      {assistantOpen && (
        <Suspense fallback={null}>
          <VoiceAssistantDialog open onOpenChange={setAssistantOpen} onIntent={handleVoiceIntent} />
        </Suspense>
      )}
      <AtalhosChamadaDialog open={atalhosOpen} onOpenChange={setAtalhosOpen} disponiveis={['atender', 'desligar', 'mudo']} />

      <Badge variant="outline" className="sr-only">
        {call.activeCalls.length} chamadas ativas
      </Badge>
    </div>
  );
};

export default PhoneDialer;
