import { describe, expect, it, vi } from 'vitest';
import {
  CallAudioError,
  findAudioSender,
  playAudioIntoCall,
  type AudioSenderLike,
  type PeerConnectionLike,
} from '../call-audio';

function makeTrack(kind = 'audio') {
  return { kind, stop: vi.fn() } as unknown as MediaStreamTrack;
}

function makeSender(trackKind: string | null) {
  const sender = {
    track: trackKind ? makeTrack(trackKind) : null,
    replaceTrack: vi.fn(async () => undefined),
  };
  return sender as AudioSenderLike & { replaceTrack: ReturnType<typeof vi.fn> };
}

function makePc(senders: AudioSenderLike[]) {
  return { getSenders: () => senders } as PeerConnectionLike;
}

function makeContext() {
  const injectedTrack = makeTrack('audio');
  const source = {
    buffer: null as unknown,
    loop: false,
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
  };
  const context = {
    state: 'running',
    decodeAudioData: vi.fn(async () => ({ duration: 1 })),
    createMediaStreamDestination: () => ({ stream: { getAudioTracks: () => [injectedTrack] } }),
    createBufferSource: () => source,
    resume: vi.fn(async () => undefined),
    close: vi.fn(async () => undefined),
  };
  return {
    context: context as unknown as AudioContext,
    raw: context,
    source,
    injectedTrack,
  };
}

const bytes = new ArrayBuffer(8);
const loadAudio = vi.fn(async () => bytes);

describe('findAudioSender', () => {
  it('prefere o sender com trilha de audio', () => {
    const video = makeSender('video');
    const audio = makeSender('audio');
    expect(findAudioSender(makePc([video, audio]))).toBe(audio);
  });

  it('cai para o primeiro sender quando nao ha trilha de audio', () => {
    const video = makeSender('video');
    expect(findAudioSender(makePc([video]))).toBe(video);
  });

  it('devolve null sem senders', () => {
    expect(findAudioSender(makePc([]))).toBeNull();
  });
});

describe('playAudioIntoCall', () => {
  it('recusa chamada inexistente', async () => {
    await expect(playAudioIntoCall(null, 'https://x/a.mp3')).rejects.toBeInstanceOf(CallAudioError);
  });

  it('recusa URL vazia', async () => {
    await expect(playAudioIntoCall(makePc([makeSender('audio')]), '')).rejects.toBeInstanceOf(
      CallAudioError,
    );
  });

  it('recusa chamada sem trilha para substituir', async () => {
    const pc = { getSenders: () => [] } as PeerConnectionLike;
    await expect(playAudioIntoCall(pc, 'https://x/a.mp3')).rejects.toBeInstanceOf(CallAudioError);
  });

  it('troca a trilha enviada e devolve o microfone no stop', async () => {
    const sender = makeSender('audio');
    const { context, source, injectedTrack } = makeContext();

    const handle = await playAudioIntoCall(makePc([sender]), 'https://x/a.mp3', {
      deps: { loadAudio, createContext: () => context },
    });

    expect(loadAudio).toHaveBeenCalledWith('https://x/a.mp3');
    expect(sender.replaceTrack).toHaveBeenCalledWith(injectedTrack);
    expect(source.start).toHaveBeenCalledTimes(1);
    expect(source.loop).toBe(true);

    await handle.stop();

    expect(source.stop).toHaveBeenCalledTimes(1);
    expect(sender.replaceTrack).toHaveBeenLastCalledWith(sender.track);
    expect(sender.track).not.toBe(injectedTrack);
  });

  it('stop e idempotente', async () => {
    const sender = makeSender('audio');
    const { context, source } = makeContext();
    const handle = await playAudioIntoCall(makePc([sender]), 'https://x/a.mp3', {
      deps: { loadAudio, createContext: () => context },
    });

    await handle.stop();
    await handle.stop();

    expect(source.stop).toHaveBeenCalledTimes(1);
    expect(sender.replaceTrack).toHaveBeenCalledTimes(2);
  });

  it('respeita loop desligado', async () => {
    const sender = makeSender('audio');
    const { context, source } = makeContext();
    await playAudioIntoCall(makePc([sender]), 'https://x/a.mp3', {
      loop: false,
      deps: { loadAudio, createContext: () => context },
    });
    expect(source.loop).toBe(false);
  });

  it('fecha o contexto quando a decodificacao falha', async () => {
    const sender = makeSender('audio');
    const { context, raw } = makeContext();
    raw.decodeAudioData = vi.fn(async () => {
      throw new Error('codec invalido');
    });

    await expect(
      playAudioIntoCall(makePc([sender]), 'https://x/a.mp3', {
        deps: { loadAudio, createContext: () => context },
      }),
    ).rejects.toThrow('codec invalido');

    expect(raw.close).toHaveBeenCalledTimes(1);
    expect(sender.replaceTrack).not.toHaveBeenCalled();
  });
});
