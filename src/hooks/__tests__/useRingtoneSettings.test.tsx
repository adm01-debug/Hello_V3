import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useRingtoneSettings } from '../useRingtoneSettings';

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  from: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  maybeSingle: vi.fn(),
  update: vi.fn(),
  updateEq: vi.fn(),
  channel: vi.fn(),
  removeChannel: vi.fn(),
  onChange: vi.fn(),
  on: vi.fn(),
  subscribe: vi.fn(),
  previewRingtone: vi.fn(),
  loadRingtoneSettings: vi.fn(),
  saveRingtoneSettings: vi.fn(),
  getCurrentDeviceLabel: vi.fn(() => 'Notebook'),
  sanitizeDeviceLabel: vi.fn((v: unknown) => (typeof v === 'string' && v.length > 0 ? v : null)),
  pushSyncEvent: vi.fn(),
  clearSyncHistory: vi.fn(),
  warn: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: { getUser: mocks.getUser },
    from: mocks.from,
    channel: mocks.channel,
    removeChannel: mocks.removeChannel,
  },
}));
vi.mock('@/lib/ringtone-presets', async (orig) => {
  const actual = await orig<any>();
  return {
    ...actual,
    loadRingtoneSettings: mocks.loadRingtoneSettings,
    saveRingtoneSettings: mocks.saveRingtoneSettings,
  };
});
vi.mock('@/lib/incoming-call-alert', () => ({ previewRingtone: mocks.previewRingtone }));
vi.mock('@/lib/device-identity', () => ({
  getCurrentDeviceLabel: mocks.getCurrentDeviceLabel,
  sanitizeDeviceLabel: mocks.sanitizeDeviceLabel,
}));
vi.mock('@/hooks/useSyncHistory', () => ({
  pushSyncEvent: mocks.pushSyncEvent,
  useSyncHistory: () => ({ entries: [], clear: mocks.clearSyncHistory }),
}));
vi.mock('@/lib/logger', () => ({
  logger: { create: () => ({ warn: mocks.warn, error: vi.fn(), info: vi.fn() }), warn: mocks.warn },
}));

const ready = async () => {
  await waitFor(() => expect(mocks.getUser).toHaveBeenCalled());
  await Promise.resolve();
  await Promise.resolve();
};

describe('useRingtoneSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.loadRingtoneSettings.mockReturnValue({ presetId: 'classic', volume: 0.12 });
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
    const ch: Record<string, unknown> = {};
    ch.on = mocks.on;
    ch.subscribe = mocks.subscribe;
    mocks.on.mockImplementation((_evt: string, _cfg: unknown, handler: (...args: any[]) => void) => {
      mocks.onChange(handler);
      return ch;
    });
    mocks.subscribe.mockReturnValue(ch);
    mocks.channel.mockReturnValue(ch);
    mocks.removeChannel.mockResolvedValue('ok');
  });

  it('aplica o valor local na montagem', async () => {
    mocks.loadRingtoneSettings.mockReturnValue({ presetId: 'digital', volume: 0.5 });
    const { result } = renderHook(() => useRingtoneSettings());
    await waitFor(() => expect(result.current.presetId).toBe('digital'));
    expect(result.current.volume).toBe(0.5);
  });

  it('perfil remoto vence o local e devolve ao storage', async () => {
    mocks.maybeSingle.mockResolvedValue({
      data: { ringtone_preset: 'digital', ringtone_volume: '0.8' },
      error: null,
    });
    const { result } = renderHook(() => useRingtoneSettings());
    await waitFor(() => expect(result.current.presetId).toBe('digital'));
    expect(result.current.volume).toBe(0.8);
    expect(mocks.saveRingtoneSettings).toHaveBeenCalledWith({ volume: 0.8 });
  });

  it('volume acima da faixa vindo do banco e limitado a 1', async () => {
    mocks.maybeSingle.mockResolvedValue({ data: { ringtone_volume: 42 }, error: null });
    const { result } = renderHook(() => useRingtoneSettings());
    await waitFor(() => expect(result.current.volume).toBe(1));
  });

  it('preset desconhecido no banco degrada para o classico', async () => {
    mocks.maybeSingle.mockResolvedValue({ data: { ringtone_preset: 'nao-existe' }, error: null });
    const { result } = renderHook(() => useRingtoneSettings());
    await waitFor(() => expect(result.current.presetId).toBe('classic'));
  });

  it('falha ao ler o perfil mantem o local e loga', async () => {
    mocks.maybeSingle.mockResolvedValue({ data: null, error: new Error('offline') });
    const { result } = renderHook(() => useRingtoneSettings());
    await waitFor(() => expect(mocks.warn).toHaveBeenCalledWith(
      'Falha ao carregar preferência de toque do perfil',
      expect.anything(),
    ));
    expect(result.current.presetId).toBe('classic');
  });

  it('sem login nao assina canal nem consulta perfil', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null } });
    renderHook(() => useRingtoneSettings());
    await ready();
    expect(mocks.select).not.toHaveBeenCalled();
    expect(mocks.channel).not.toHaveBeenCalled();
  });

  it('assinatura escuta apenas o proprio perfil', async () => {
    renderHook(() => useRingtoneSettings());
    await ready();
    expect(mocks.channel).toHaveBeenCalledWith(expect.stringMatching(/^ringtone-profile-u1-/));
    expect(mocks.on).toHaveBeenCalledWith(
      'postgres_changes',
      expect.objectContaining({ table: 'user_profiles', filter: 'id=eq.u1', event: 'UPDATE' }),
      expect.any(Function),
    );
  });

  it('desmontar remove o canal', async () => {
    const { unmount } = renderHook(() => useRingtoneSettings());
    await ready();
    unmount();
    await waitFor(() => expect(mocks.removeChannel).toHaveBeenCalled());
  });

  it('escolher preset grava local, replica no perfil e audita', async () => {
    const { result } = renderHook(() => useRingtoneSettings());
    await ready();

    act(() => result.current.selectPreset('digital'));

    expect(result.current.presetId).toBe('digital');
    expect(mocks.saveRingtoneSettings).toHaveBeenCalledWith({ presetId: 'digital' });
    await waitFor(() => expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ ringtone_preset: 'digital', ringtone_updated_by_device: 'Notebook' }),
    ));
    expect(mocks.pushSyncEvent).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ subject: 'Toque', device: null }),
    );
  });

  it('volume e limitado na escrita', async () => {
    const { result } = renderHook(() => useRingtoneSettings());
    await ready();

    act(() => result.current.changeVolume(3));
    expect(result.current.volume).toBe(1);

    act(() => result.current.changeVolume(-1));
    expect(result.current.volume).toBe(0);
  });

  it('volume registra percentual arredondado no historico', async () => {
    const { result } = renderHook(() => useRingtoneSettings());
    await ready();

    act(() => result.current.changeVolume(0.456));

    expect(mocks.pushSyncEvent).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ subject: 'Volume', detail: '46%' }),
    );
  });

  it('alteracao em outro dispositivo atualiza e aponta a origem', async () => {
    const { result } = renderHook(() => useRingtoneSettings());
    await ready();

    act(() => {
      mocks.onChange.mock.calls.at(-1)![0]({
        new: { ringtone_preset: 'digital', ringtone_volume: 0.4, ringtone_updated_by_device: 'Celular' },
      });
    });

    expect(result.current.presetId).toBe('digital');
    expect(result.current.volume).toBe(0.4);
    expect(result.current.remoteDevice).toBe('Celular');
    expect(result.current.remoteUpdatedAt).toBeTypeOf('number');
  });

  it('eco da propria escrita nao atribui outro aparelho', async () => {
    const { result } = renderHook(() => useRingtoneSettings());
    await ready();

    act(() => result.current.selectPreset('digital'));
    act(() => {
      mocks.onChange.mock.calls.at(-1)![0]({
        new: { ringtone_preset: 'digital', ringtone_updated_by_device: 'Notebook' },
      });
    });

    expect(result.current.remoteDevice).toBeNull();
    expect(result.current.remoteUpdatedAt).toBeNull();
  });

  it('evento sem valores reconheciveis nao altera nada', async () => {
    const { result } = renderHook(() => useRingtoneSettings());
    await ready();

    act(() => {
      mocks.onChange.mock.calls.at(-1)![0]({ new: null });
    });

    expect(result.current.presetId).toBe('classic');
    expect(result.current.remoteUpdatedAt).toBeNull();
  });

  it('acknowledgeRemoteUpdate dispensa o aviso', async () => {
    const { result } = renderHook(() => useRingtoneSettings());
    await ready();

    act(() => {
      mocks.onChange.mock.calls.at(-1)![0]({ new: { ringtone_preset: 'digital' } });
    });
    expect(result.current.remoteUpdatedAt).not.toBeNull();

    act(() => result.current.acknowledgeRemoteUpdate());
    expect(result.current.remoteUpdatedAt).toBeNull();
    expect(result.current.remoteDevice).toBeNull();
  });

  it('resetar restaura preset e volume padrao local e remoto', async () => {
    const { result } = renderHook(() => useRingtoneSettings());
    await ready();
    act(() => result.current.selectPreset('digital'));

    act(() => result.current.resetToDefaults());

    expect(result.current.presetId).toBe('classic');
    expect(result.current.volume).toBe(0.12);
    expect(result.current.isDefault).toBe(true);
    await waitFor(() => expect(mocks.update).toHaveBeenLastCalledWith(
      expect.objectContaining({ ringtone_preset: 'classic', ringtone_volume: 0.12 }),
    ));
  });

  it('isDefault so com preset e volume de fabrica', async () => {
    const { result } = renderHook(() => useRingtoneSettings());
    await waitFor(() => expect(result.current.presetId).toBe('classic'));
    expect(result.current.isDefault).toBe(true);

    act(() => result.current.changeVolume(0.5));
    expect(result.current.isDefault).toBe(false);
  });

  it('preview usa o preset e volume atuais', async () => {
    mocks.loadRingtoneSettings.mockReturnValue({ presetId: 'digital', volume: 0.3 });
    const { result } = renderHook(() => useRingtoneSettings());
    await waitFor(() => expect(result.current.presetId).toBe('digital'));

    act(() => result.current.preview());
    expect(mocks.previewRingtone).toHaveBeenCalledWith('digital', 0.3);
  });

  it('falha ao gravar no perfil nao desfaz a escolha local', async () => {
    mocks.updateEq.mockResolvedValue({ error: new Error('rede') });
    const { result } = renderHook(() => useRingtoneSettings());
    await ready();

    act(() => result.current.selectPreset('digital'));

    expect(result.current.presetId).toBe('digital');
    await waitFor(() => expect(mocks.warn).toHaveBeenCalledWith(
      'Falha ao sincronizar preferência de toque',
      expect.anything(),
    ));
  });

  it('expoe os presets disponiveis e o rotulo do aparelho', async () => {
    const { result } = renderHook(() => useRingtoneSettings());
    expect(result.current.presets.length).toBeGreaterThan(0);
    expect(result.current.deviceLabel).toBe('Notebook');
  });

  it('falha ao desmontar o canal nao lanca', async () => {
    mocks.removeChannel.mockResolvedValue(undefined);
    const { unmount } = renderHook(() => useRingtoneSettings());
    await ready();
    expect(() => unmount()).not.toThrow();
  });
});