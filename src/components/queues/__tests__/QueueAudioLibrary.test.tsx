import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const sipState: { pc: unknown; isInCall: boolean } = { pc: null, isInCall: false };
const play = vi.fn();
const getPreviewUrl = vi.fn();

vi.mock('@/contexts/SipContext', () => ({
  useSipContext: () => sipState,
}));

vi.mock('@/hooks/useCallMediaInjection', () => ({
  useCallMediaInjection: () => ({
    playingId: null,
    isPlaying: false,
    error: null,
    play,
    stop: vi.fn(),
    clearError: vi.fn(),
  }),
}));

vi.mock('@/hooks/useQueueAudioPrompts', () => ({
  useQueueAudioPrompts: () => ({
    prompts: [
      {
        id: 'a1',
        name: 'Jazz suave',
        kind: 'moh',
        description: null,
        duration_seconds: 120,
        file_size_bytes: 2048,
        storage_path: 'moh/jazz.mp3',
        is_active: true,
      },
    ],
    isLoading: false,
    uploadPrompt: { mutateAsync: vi.fn(), isPending: false },
    updatePrompt: { mutate: vi.fn() },
    deletePrompt: { mutate: vi.fn() },
    getPreviewUrl,
  }),
}));

import { QueueAudioLibrary } from '../QueueAudioLibrary';

describe('QueueAudioLibrary — audio na chamada', () => {
  beforeEach(() => {
    play.mockReset();
    getPreviewUrl.mockReset();
    getPreviewUrl.mockResolvedValue('blob:assinado');
  });

  it('sem chamada ativa o botao de tocar na chamada fica desligado', () => {
    sipState.pc = null;
    sipState.isInCall = false;
    render(<QueueAudioLibrary canManage={false} />);

    expect(screen.getByRole('button', { name: /Tocar Jazz suave na chamada/ })).toBeDisabled();
  });

  it('com chamada ativa toca o audio assinado na chamada', async () => {
    sipState.pc = {};
    sipState.isInCall = true;
    render(<QueueAudioLibrary canManage={false} />);

    const button = screen.getByRole('button', { name: /Tocar Jazz suave na chamada/ });
    expect(button).not.toBeDisabled();
    fireEvent.click(button);

    await waitFor(() => expect(play).toHaveBeenCalledWith('a1', 'blob:assinado'));
  });
});
