import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Headphones, 
  X, 
  Volume2,
  ChevronDown,
  ChevronUp,
  Check
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

import { safeToLocaleTimeString } from "@/lib/safe-date";
import { activateOnKey } from "../../lib/a11y-clickable";
import { logger } from '@/lib/logger';

const log = logger.create('WhisperNotification');
interface WhisperMessage {
  id: string;
  supervisor_name: string;
  message: string;
  created_at: string;
  is_read: boolean;
  call_session_id: string;
}

interface WhisperNotificationProps {
  agentName: string;
}

export const WhisperNotification = ({ agentName }: WhisperNotificationProps) => {
  const [whispers, setWhispers] = useState<WhisperMessage[]>([]);
  const [latestWhisper, setLatestWhisper] = useState<WhisperMessage | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showNotification, setShowNotification] = useState(false);

  const playNotificationSound = () => {
    // Create a simple notification sound using Web Audio API
    const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = 880; // A5 note
    oscillator.type = 'sine';
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.3);
  };

  const fetchUnreadWhispers = async () => {
    const { data, error } = await supabase
      .from('whisper_messages')
      .select('*')
      .eq('agent_name', agentName)
      .eq('is_read', false)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setWhispers(data as WhisperMessage[]);
      if (data.length > 0) {
        setShowNotification(true);
        setLatestWhisper(data[0] as WhisperMessage);
      }
    }
  };

  useEffect(() => {
    fetchUnreadWhispers();

    // Canal inerte pela publicação vazia (A-393/A-394): relê os sussurros não lidos
    // e avisa o que for novo. A primeira leitura só memoriza os ids, para não
    // tocar o som de algo que já estava na tela.
    const known = new Set<string>();
    let primed = false;
    const poll = setInterval(() => {
      void (async () => {
        const { data } = await supabase
          .from('whisper_messages')
          .select('*')
          .eq('agent_name', agentName)
          .eq('is_read', false)
          .order('created_at', { ascending: false });
        if (!data) return;
        const rows = data as WhisperMessage[];
        setWhispers(rows);
        const fresh = rows.filter((row) => !known.has(row.id));
        rows.forEach((row) => known.add(row.id));
        if (!primed) {
          primed = true;
          return;
        }
        if (fresh.length === 0) return;
        setLatestWhisper(fresh[0]);
        setShowNotification(true);
        playNotificationSound();
      })();
    }, 15_000);

    // Subscribe to new whispers
    const channel = supabase
      .channel(`agent-whispers-${agentName}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'whisper_messages',
          filter: `agent_name=eq.${agentName}`
        },
        (payload) => {
          const newWhisper = payload.new as WhisperMessage;
          setWhispers(prev => [newWhisper, ...prev]);
          setLatestWhisper(newWhisper);
          setShowNotification(true);
          playNotificationSound();
        }
      )
      .subscribe();

    return () => {
      clearInterval(poll);
      supabase.removeChannel(channel);
    };
    // Motivo: assinatura de canal realtime; refazer o efeito a cada render derrubaria e reassinaria o canal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agentName]);

  const markAsRead = async (whisperId: string) => {
    const { error } = await supabase
      .from('whisper_messages')
      .update({ is_read: true })
      .eq('id', whisperId);

    if (error) {
      // Mantem o aviso na tela: se nao foi gravado, ele volta no proximo carregamento.
      log.error('Falha ao marcar sussurro como lido', error);
      return;
    }

    setWhispers(prev => prev.filter(w => w.id !== whisperId));
    
    if (whispers.length <= 1) {
      setShowNotification(false);
      setLatestWhisper(null);
    } else {
      setLatestWhisper(whispers[1] || null);
    }
  };

  const markAllAsRead = async () => {
    const ids = whispers.map(w => w.id);
    const { error } = await supabase
      .from('whisper_messages')
      .update({ is_read: true })
      .in('id', ids);

    if (error) {
      log.error('Falha ao marcar todos os sussurros como lidos', error);
      return;
    }

    setWhispers([]);
    setShowNotification(false);
    setLatestWhisper(null);
    setIsExpanded(false);
  };

  const formatTime = (dateStr: string) => {
    return safeToLocaleTimeString(dateStr, 'pt-BR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  if (!showNotification || whispers.length === 0) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 animate-fade-in">
      <Card className="w-80 shadow-lg border-primary/20 bg-card/95 backdrop-blur-sm">
<div
      role="button"
      tabIndex={0}
      onKeyDown={activateOnKey}
          className="flex items-center justify-between p-3 bg-primary/10 rounded-t-lg cursor-pointer"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-full bg-primary/20 animate-pulse">
              <Headphones className="h-4 w-4 text-primary-text" />
            </div>
            <div>
              <span className="font-medium text-sm">Whisper do Supervisor</span>
              <Badge variant="destructive" className="ml-2 text-xs">
                {whispers.length}
              </Badge>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {isExpanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronUp className="h-4 w-4" />
            )}
            <Button aria-label="Marcar todos os sussurros como lidos"
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={(e) => {
                e.stopPropagation();
                markAllAsRead();
              }}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <CardContent className="p-3">
          {/* Latest Whisper - Always Visible */}
          {latestWhisper && (
            <div className="p-3 bg-primary/5 rounded-lg border border-primary/20 mb-2">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Volume2 className="h-4 w-4 text-primary-text" />
                  <span className="text-xs text-muted-foreground">
                    {latestWhisper.supervisor_name} • {formatTime(latestWhisper.created_at)}
                  </span>
                </div>
                <Button aria-label="Marcar o sussurro como lido"
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => markAsRead(latestWhisper.id)}
                >
                  <Check className="h-4 w-4 text-success-text" />
                </Button>
              </div>
              <p className="text-sm font-medium">{latestWhisper.message}</p>
            </div>
          )}

          {/* Expanded History */}
          {isExpanded && whispers.length > 1 && (
            <ScrollArea className="h-[150px]">
              <div className="space-y-2">
                {whispers.slice(1).map(whisper => (
                  <div
                    key={whisper.id}
                    className="p-2 rounded border border-border bg-muted/30"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-muted-foreground">
                        {whisper.supervisor_name} • {formatTime(whisper.created_at)}
                      </span>
                      <Button aria-label="Marcar o sussurro como lido"
                        variant="ghost"
                        size="icon"
                        className="h-5 w-5"
                        onClick={() => markAsRead(whisper.id)}
                      >
                        <Check className="h-3 w-3 text-success-text" />
                      </Button>
                    </div>
                    <p className="text-xs">{whisper.message}</p>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}

          {whispers.length > 1 && (
            <Button
              variant="ghost"
              size="sm"
              className="w-full mt-2 text-xs"
              onClick={markAllAsRead}
            >
              Marcar todas como lidas
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
