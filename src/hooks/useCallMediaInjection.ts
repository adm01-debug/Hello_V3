import { useCallback, useEffect, useRef, useState } from 'react';
import type { PeerConnectionLike } from '@/lib/call-audio';
import { logger } from '@/lib/logger';

const log = logger.create('CallAudioInjection');

export interface InjectedAudioHandle {
  stop: () => Promise<void>;
}

export type InjectAudio = (
  pc: PeerConnectionLike,
  url: string,
) => Promise<InjectedAudioHandle>;

export interface UseCallMediaInjectionResult {
  /** Id do audio tocando no cliente agora (null quando nada toca). */
  playingId: string | null;
  isPlaying: boolean;
  /** Mensagem legivel da ultima falha. */
  error: string | null;
  play: (id: string, url: string) => Promise<boolean>;
  stop: () => void;
  clearError: () => void;
}

/**
 * Toca audios da biblioteca de filas na chamada ativa (musica em espera e
 * anuncios). Clicar no audio que ja esta tocando para a reproducao.
 *
 * A implementacao e injetada: `src/lib/call-audio` e carregado sob demanda para
 * nao pesar o bundle inicial (guard de orcamento por rota).
 */
export function useCallMediaInjection(
  pc: PeerConnectionLike | null | undefined,
  injectAudio?: InjectAudio,
): UseCallMediaInjectionResult {
  const handleRef = useRef<InjectedAudioHandle | null>(null);
  const injectRef = useRef<InjectAudio | undefined>(injectAudio);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    injectRef.current = injectAudio;
  }, [injectAudio]);

  const stop = useCallback(() => {
    const handle = handleRef.current;
    handleRef.current = null;
    setPlayingId(null);
    if (!handle) return;
    void handle.stop().catch((stopError: unknown) => {
      log.warn('Falha ao encerrar o audio injetado', { stopError });
    });
  }, []);

  const play = useCallback(
    async (id: string, url: string) => {
      if (handleRef.current && playingId === id) {
        stop();
        return false;
      }
      stop();
      setError(null);
      try {
        const inject = injectRef.current ?? (await import('@/lib/call-audio')).playAudioIntoCall;
        handleRef.current = await inject(pc as PeerConnectionLike, url);
        setPlayingId(id);
        return true;
      } catch (playError) {
        const message =
          playError instanceof Error ? playError.message : 'Nao foi possivel tocar o audio na chamada';
        log.warn('Falha ao injetar audio na chamada', { playError, url: Boolean(url) });
        setError(message);
        return false;
      }
    },
    [pc, playingId, stop],
  );

  useEffect(() => {
    return () => {
      const handle = handleRef.current;
      handleRef.current = null;
      if (handle) void handle.stop().catch(() => undefined);
    };
  }, []);

  // Chamada encerrada: devolve o microfone e limpa o estado.
  useEffect(() => {
    if (!pc) stop();
  }, [pc, stop]);

  return {
    playingId,
    isPlaying: playingId !== null,
    error,
    play,
    stop,
    clearError: () => setError(null),
  };
}
