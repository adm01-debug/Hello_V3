import { logger } from '@/lib/logger';

const log = logger.create('CallAudio');

/**
 * Injeta audio no sentido agente -> cliente durante uma chamada SIP ativa.
 *
 * O softphone envia apenas o microfone. Para o cliente ouvir musica em espera
 * ou um anuncio da fila, a trilha de saida do RTCPeerConnection precisa ser
 * trocada por uma trilha gerada no proprio navegador. O arquivo e decodificado
 * (decodeAudioData) em vez de usar <audio> + createMediaElementSource para nao
 * depender de CORS do bucket: o fetch falha cedo quando o acesso e negado.
 */

export class CallAudioError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CallAudioError';
  }
}

export interface AudioSenderLike {
  track: MediaStreamTrack | null;
  replaceTrack: (track: MediaStreamTrack | null) => Promise<void>;
}

export interface PeerConnectionLike {
  getSenders: () => AudioSenderLike[];
}

export interface CallAudioDeps {
  loadAudio: (url: string) => Promise<ArrayBuffer>;
  createContext: () => AudioContext;
}

export interface CallAudioHandle {
  stop: () => Promise<void>;
}

const defaultDeps: CallAudioDeps = {
  loadAudio: async (url) => {
    const response = await fetch(url);
    if (!response.ok) {
      throw new CallAudioError(`Nao foi possivel baixar o audio (HTTP ${response.status})`);
    }
    return response.arrayBuffer();
  },
  createContext: () => new AudioContext(),
};

export function findAudioSender(pc: PeerConnectionLike): AudioSenderLike | null {
  const senders = pc.getSenders?.() ?? [];
  return senders.find((sender) => sender.track?.kind === 'audio') ?? senders[0] ?? null;
}

export async function playAudioIntoCall(
  pc: PeerConnectionLike | null | undefined,
  audioUrl: string,
  options: { loop?: boolean; deps?: Partial<CallAudioDeps> } = {},
): Promise<CallAudioHandle> {
  if (!pc) throw new CallAudioError('Nenhuma chamada ativa para tocar o audio');
  if (!audioUrl) throw new CallAudioError('Audio sem URL de acesso');

  const sender = findAudioSender(pc);
  if (!sender || typeof sender.replaceTrack !== 'function') {
    throw new CallAudioError('A chamada atual nao tem trilha de audio para substituir');
  }

  const deps: CallAudioDeps = { ...defaultDeps, ...options.deps };
  const bytes = await deps.loadAudio(audioUrl);
  const context = deps.createContext();

  try {
    const buffer = await context.decodeAudioData(bytes);
    const destination = context.createMediaStreamDestination();
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = options.loop ?? true;
    source.connect(destination);

    const injected = destination.stream.getAudioTracks()[0];
    if (!injected) throw new CallAudioError('O navegador nao gerou a trilha de audio');

    const previous = sender.track;
    await sender.replaceTrack(injected);
    if (context.state === 'suspended') {
      try { await context.resume(); } catch { /* seguir com o audio pausado */ }
    }
    source.start();

    let stopped = false;
    return {
      stop: async () => {
        if (stopped) return;
        stopped = true;
        try { source.stop(); } catch { /* fonte ja encerrada */ }
        try { injected.stop(); } catch { /* trilha ja encerrada */ }
        try {
          await sender.replaceTrack(previous);
        } catch (error) {
          log.warn('Falha ao devolver o microfone apos o audio injetado', { error });
        }
        try { await context.close(); } catch { /* contexto ja fechado */ }
      },
    };
  } catch (error) {
    try { await context.close(); } catch { /* contexto ja fechado */ }
    throw error;
  }
}
