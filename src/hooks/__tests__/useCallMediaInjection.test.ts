import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';

import { useCallMediaInjection, type InjectedAudioHandle, type InjectAudio } from '../useCallMediaInjection';

const pc = { getSenders: () => [] };

function fakeHandle(): InjectedAudioHandle {
  return { stop: vi.fn(async () => undefined) };
}

describe('useCallMediaInjection', () => {
  let playAudioIntoCall: Mock<InjectAudio>;

  beforeEach(() => {
    playAudioIntoCall = vi.fn<InjectAudio>();
  });

  it('marca o audio como tocando quando a injecao funciona', async () => {
    const handle = fakeHandle();
    playAudioIntoCall.mockResolvedValue(handle);
    const { result } = renderHook(() => useCallMediaInjection(pc, playAudioIntoCall));

    let ok = false;
    await act(async () => {
      ok = await result.current.play('a1', 'https://x/a.mp3');
    });

    expect(ok).toBe(true);
    expect(result.current.playingId).toBe('a1');
    expect(result.current.isPlaying).toBe(true);
    expect(playAudioIntoCall).toHaveBeenCalledWith(pc, 'https://x/a.mp3');
  });

  it('tocar o mesmo audio de novo para a reproducao', async () => {
    const handle = fakeHandle();
    playAudioIntoCall.mockResolvedValue(handle);
    const { result } = renderHook(() => useCallMediaInjection(pc, playAudioIntoCall));

    await act(async () => {
      await result.current.play('a1', 'https://x/a.mp3');
    });
    await act(async () => {
      await result.current.play('a1', 'https://x/a.mp3');
    });

    expect(result.current.playingId).toBeNull();
    expect(handle.stop).toHaveBeenCalledTimes(1);
    expect(playAudioIntoCall).toHaveBeenCalledTimes(1);
  });

  it('troca de audio encerrando o anterior', async () => {
    const first = fakeHandle();
    const second = fakeHandle();
    playAudioIntoCall.mockResolvedValueOnce(first).mockResolvedValueOnce(second);
    const { result } = renderHook(() => useCallMediaInjection(pc, playAudioIntoCall));

    await act(async () => {
      await result.current.play('a1', 'https://x/a.mp3');
    });
    await act(async () => {
      await result.current.play('a2', 'https://x/b.mp3');
    });

    expect(first.stop).toHaveBeenCalledTimes(1);
    expect(result.current.playingId).toBe('a2');
  });

  it('devolve false e a mensagem de erro quando a injecao falha', async () => {
    playAudioIntoCall.mockRejectedValue(new Error('Nenhuma chamada ativa para tocar o audio'));
    const { result } = renderHook(() => useCallMediaInjection(pc, playAudioIntoCall));

    let ok = true;
    await act(async () => {
      ok = await result.current.play('a1', 'https://x/a.mp3');
    });

    expect(ok).toBe(false);
    expect(result.current.playingId).toBeNull();
    expect(result.current.error).toBe('Nenhuma chamada ativa para tocar o audio');
  });

  it('limpa o audio quando a chamada termina', async () => {
    const handle = fakeHandle();
    playAudioIntoCall.mockResolvedValue(handle);
    const { result, rerender } = renderHook(
      ({ connection }: { connection: typeof pc | null }) => useCallMediaInjection(connection, playAudioIntoCall),
      { initialProps: { connection: pc as typeof pc | null } },
    );

    await act(async () => {
      await result.current.play('a1', 'https://x/a.mp3');
    });

    rerender({ connection: null });

    await waitFor(() => expect(result.current.playingId).toBeNull());
    expect(handle.stop).toHaveBeenCalledTimes(1);
  });

  it('para o audio ao desmontar', async () => {
    const handle = fakeHandle();
    playAudioIntoCall.mockResolvedValue(handle);
    const { result, unmount } = renderHook(() => useCallMediaInjection(pc, playAudioIntoCall));

    await act(async () => {
      await result.current.play('a1', 'https://x/a.mp3');
    });
    unmount();

    expect(handle.stop).toHaveBeenCalledTimes(1);
  });
});
