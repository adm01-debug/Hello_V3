import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useVoicePreferences } from '../useVoicePreferences';

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  from: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  maybeSingle: vi.fn(),
  update: vi.fn(),
  updateEq: vi.fn(),
  isSpeechSupported: vi.fn(() => true),
  listVoices: vi.fn(() => [
    { uri: 'v1', label: 'Ana', lang: 'pt-BR' },
    { uri: 'v2', label: 'Bruno', lang: 'pt-BR' },
  ]),
  onVoicesChanged: vi.fn(() => () => {}),
  loadCommandHistory: vi.fn((): any[] => []),
  pushCommandHistory: vi.fn((): any[] => []),
  clearCommandHistory: vi.fn((): any[] => []),
  getCurrentDeviceLabel: vi.fn(() => 'Notebook'),
  pushSyncEvent: vi.fn(),
  warn: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { auth: { getUser: mocks.getUser }, from: mocks.from },
}));
vi.mock('@/lib/voice-speech', () => ({
  isSpeechSupported: mocks.isSpeechSupported,
  listVoices: mocks.listVoices,
  onVoicesChanged: mocks.onVoicesChanged,
}));
vi.mock('@/lib/voice-command-history', () => ({
  loadCommandHistory: mocks.loadCommandHistory,
  pushCommandHistory: mocks.pushCommandHistory,
  clearCommandHistory: mocks.clearCommandHistory,
}));
vi.mock('@/lib/device-identity', () => ({ getCurrentDeviceLabel: mocks.getCurrentDeviceLabel }));
vi.mock('@/hooks/useSyncHistory', () => ({ pushSyncEvent: mocks.pushSyncEvent }));
vi.mock('@/lib/logger', () => ({
  logger: { warn: mocks.warn, create: () => ({ warn: mocks.warn, info: vi.fn(), error: vi.fn() }) },
}));

const ready = async () => {
  await waitFor(() => expect(mocks.getUser).toHaveBeenCalled());
  await Promise.resolve();
  await Promise.resolve();
};

describe('useVoicePreferences', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const sel: Record<string, unknown> = {};
    sel.eq = vi.fn(() => sel);
    sel.maybeSingle = mocks.maybeSingle;
    mocks.select.mockReturnValue(sel);
    const upd: Record<string, unknown> = {};
    upd.eq = mocks.updateEq;
    mocks.update.mockReturnValue(upd);
    mocks.from.mockReturnValue({ select: mocks.select, update: mocks.update });
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    mocks.maybeSingle.mockResolvedValue({ data: null, error: null });
    mocks.updateEq.mockResolvedValue({ error: null });
    mocks.isSpeechSupported.mockReturnValue(true);
    mocks.loadCommandHistory.mockReturnValue([]);
    mocks.pushCommandHistory.mockReturnValue([]);
    mocks.clearCommandHistory.mockReturnValue([]);
  });

  it('nasce com a fala ligada quando o navegador suporta', () => {
    const { result } = renderHook(() => useVoicePreferences());
    expect(result.current.ttsEnabled).toBe(true);
  });

  it('nasce com a fala desligada quando nao ha suporte', () => {
    mocks.isSpeechSupported.mockReturnValue(false);
    const { result } = renderHook(() => useVoicePreferences());
    expect(result.current.ttsEnabled).toBe(false);
  });

  it('assina voiceschanged so quando ha suporte', () => {
    mocks.isSpeechSupported.mockReturnValue(false);
    renderHook(() => useVoicePreferences());
    expect(mocks.onVoicesChanged).not.toHaveBeenCalled();
  });

  it('hidrata velocidade, voz e fala a partir do perfil', async () => {
    mocks.maybeSingle.mockResolvedValue({
      data: { voice_tts_enabled: false, voice_tts_rate: 1.5, voice_tts_voice: 'v2', voice_command_history: [] },
      error: null,
    });
    const { result } = renderHook(() => useVoicePreferences());

    await waitFor(() => expect(result.current.userId).toBe('u1'));
    await waitFor(() => expect(result.current.ttsRate).toBe(1.5));
    expect(result.current.ttsVoice).toBe('v2');
    expect(result.current.ttsEnabled).toBe(false);
  });

  it('velocidade fora da faixa e presa entre 0,5 e 2', async () => {
    mocks.maybeSingle.mockResolvedValue({ data: { voice_tts_rate: 99 }, error: null });
    const { result } = renderHook(() => useVoicePreferences());
    await waitFor(() => expect(result.current.ttsRate).toBe(2));
  });

  it('falha ao ler o perfil mantem os padroes e loga', async () => {
    mocks.maybeSingle.mockResolvedValue({ data: null, error: new Error('timeout') });
    const { result } = renderHook(() => useVoicePreferences());
    await waitFor(() => expect(mocks.warn).toHaveBeenCalledWith(
      'Falha ao carregar preferências de voz',
      expect.anything(),
    ));
    expect(result.current.ttsRate).toBe(1);
  });

  it('toggle desliga, registra a mudanca e replica no perfil', async () => {
    const { result } = renderHook(() => useVoicePreferences());
    await ready();

    act(() => {
      const next = result.current.toggleTts();
      expect(next).toBe(false);
    });

    expect(result.current.ttsEnabled).toBe(false);
    expect(mocks.pushSyncEvent).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ subject: 'Resposta falada', detail: 'Desativada' }),
    );
    await waitFor(() => expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ voice_tts_enabled: false }),
    ));
  });

  it('ciclar velocidade avanca para o proximo degrau e persiste', async () => {
    const { result } = renderHook(() => useVoicePreferences());
    await ready();

    act(() => {
      result.current.cycleRate();
    });

    expect(result.current.ttsRate).toBe(1.25);
    expect(mocks.pushSyncEvent).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ subject: 'Velocidade da fala' }),
    );
    await waitFor(() => expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ voice_tts_rate: 1.25 }),
    ));
  });

  it('ciclar voz alterna entre as vozes disponiveis', async () => {
    const { result } = renderHook(() => useVoicePreferences());
    await ready();

    act(() => {
      result.current.cycleVoice();
    });

    expect(result.current.ttsVoice).toBeTruthy();
    await waitFor(() => expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ voice_tts_voice: expect.any(String) }),
    ));
  });

  it('registrar comando grava local e no perfil', async () => {
    mocks.pushCommandHistory.mockReturnValue([{ command: 'ligar', at: 1 }]);
    const { result } = renderHook(() => useVoicePreferences());
    await ready();

    act(() => result.current.recordCommand('ligar'));

    expect(result.current.history).toEqual([{ command: 'ligar', at: 1 }]);
    await waitFor(() => expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ voice_command_history: [{ command: 'ligar', at: 1 }] }),
    ));
  });

  it('limpar historico zera local e no perfil', async () => {
    const { result } = renderHook(() => useVoicePreferences());
    await ready();

    act(() => result.current.clearHistory());

    expect(result.current.history).toEqual([]);
    expect(mocks.clearCommandHistory).toHaveBeenCalledWith('u1');
    await waitFor(() => expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ voice_command_history: [] }),
    ));
  });

  it('falha ao gravar no perfil nao derruba a preferencia local', async () => {
    mocks.updateEq.mockResolvedValue({ error: new Error('rede') });
    const { result } = renderHook(() => useVoicePreferences());
    await ready();

    act(() => {
      result.current.toggleTts();
    });

    expect(result.current.ttsEnabled).toBe(false);
    await waitFor(() => expect(mocks.warn).toHaveBeenCalledWith(
      'Falha ao sincronizar preferências de voz',
      expect.anything(),
    ));
  });
});