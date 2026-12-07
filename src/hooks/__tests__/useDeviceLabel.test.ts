import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useDeviceLabel } from '../useDeviceLabel';

const mocks = vi.hoisted(() => ({
  getCurrentDeviceLabel: vi.fn(() => 'Chrome no Windows'),
  setCurrentDeviceLabel: vi.fn((v: unknown) => String(v ?? '').trim() || 'Chrome no Windows'),
  isCustomDeviceLabel: vi.fn(() => false),
  sanitizeDeviceLabel: vi.fn((v: unknown) => (v == null ? null : String(v))),
  pushSyncEvent: vi.fn(),
  update: vi.fn(),
  eq: vi.fn(),
  profile: { preferred_device_label: null as string | null },
  warn: vi.fn(),
  getUser: vi.fn(),
}));

vi.mock('@/lib/device-identity', () => ({
  getCurrentDeviceLabel: mocks.getCurrentDeviceLabel,
  setCurrentDeviceLabel: mocks.setCurrentDeviceLabel,
  isCustomDeviceLabel: mocks.isCustomDeviceLabel,
  sanitizeDeviceLabel: mocks.sanitizeDeviceLabel,
}));

vi.mock('@/hooks/useSyncHistory', () => ({ pushSyncEvent: mocks.pushSyncEvent }));

vi.mock('@/lib/logger', () => ({
  logger: { create: () => ({ warn: mocks.warn, info: vi.fn(), error: vi.fn() }) },
}));

vi.mock('@/integrations/supabase/client', () => {
  const builder: Record<string, unknown> = {};
  builder.update = (payload: unknown) => {
    mocks.update(payload);
    return builder;
  };
  builder.select = () => builder;
  builder.eq = () => builder;
  builder.maybeSingle = () => Promise.resolve({ data: mocks.profile, error: null });
  builder.then = (resolve: (v: unknown) => unknown) =>
    Promise.resolve({ data: null, error: null }).then(resolve);
  return {
    supabase: {
      from: () => builder,
      auth: { getUser: mocks.getUser },
    },
  };
});

describe('useDeviceLabel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.profile.preferred_device_label = null;
    mocks.getCurrentDeviceLabel.mockReturnValue('Chrome no Windows');
    mocks.isCustomDeviceLabel.mockReturnValue(false);
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
  });

  it('hidrata com o valor local antes de qualquer rede', async () => {
    const { result } = renderHook(() => useDeviceLabel());
    expect(result.current.label).toBe('Chrome no Windows');
    await waitFor(() => expect(result.current.isSyncing).toBe(false));
  });

  it('adota o apelido do perfil quando este dispositivo ainda usa o rotulo padrao', async () => {
    mocks.profile.preferred_device_label = 'Recepcao 2';
    mocks.setCurrentDeviceLabel.mockReturnValue('Recepcao 2');

    const { result } = renderHook(() => useDeviceLabel());

    await waitFor(() => expect(result.current.label).toBe('Recepcao 2'));
    expect(mocks.setCurrentDeviceLabel).toHaveBeenCalledWith('Recepcao 2');
    expect(mocks.pushSyncEvent).toHaveBeenCalledWith('u1', expect.objectContaining({ subject: 'Apelido' }));
  });

  it('apelido local manual vence o perfil e e promovido para o perfil quando este esta vazio', async () => {
    mocks.getCurrentDeviceLabel.mockReturnValue('Sala do chefe');
    mocks.isCustomDeviceLabel.mockReturnValue(true);

    renderHook(() => useDeviceLabel());

    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith(
        expect.objectContaining({ preferred_device_label: 'Sala do chefe' }),
      ),
    );
    expect(mocks.setCurrentDeviceLabel).not.toHaveBeenCalled();
  });

  it('updateLabel aplica na hora e replica no perfil', async () => {
    mocks.setCurrentDeviceLabel.mockReturnValue('Estacao 7');

    const { result } = renderHook(() => useDeviceLabel());
    await waitFor(() => expect(result.current.isSyncing).toBe(false));

    act(() => {
      result.current.updateLabel('Estacao 7');
    });

    expect(result.current.label).toBe('Estacao 7');
    expect(mocks.setCurrentDeviceLabel).toHaveBeenCalledWith('Estacao 7');
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ preferred_device_label: 'Estacao 7' }),
    );
  });

  it('sem usuario logado nao escreve no perfil e nao fica preso em isSyncing', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null } });

    const { result } = renderHook(() => useDeviceLabel());

    await waitFor(() => expect(result.current.isSyncing).toBe(false));
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it('falha de rede no perfil nao quebra a UI', async () => {
    mocks.getUser.mockRejectedValue(new Error('offline'));

    const { result } = renderHook(() => useDeviceLabel());

    await waitFor(() => expect(result.current.isSyncing).toBe(false));
    expect(result.current.label).toBe('Chrome no Windows');
    expect(mocks.warn).toHaveBeenCalled();
  });
});