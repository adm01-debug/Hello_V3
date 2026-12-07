import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useWebhookQueue } from '../useWebhookQueue';
import type { QueuedWebhook } from '@/lib/security-alerts-webhook-queue';

const mocks = vi.hoisted(() => {
  let listener: ((q: QueuedWebhook[]) => void) | null = null;
  return {
    load: vi.fn((): any[] => []),
    install: vi.fn(),
    subscribe: vi.fn((fn: (q: QueuedWebhook[]) => void) => {
      listener = fn;
      return () => {
        listener = null;
      };
    }),
    flush: vi.fn(),
    clearStore: vi.fn(),
    emit: (q: QueuedWebhook[]) => listener?.(q),
    hasListener: () => listener !== null,
    loading: vi.fn(),
    dismiss: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  };
});

vi.mock('@/lib/security-alerts-webhook-queue', () => ({
  loadWebhookQueue: mocks.load,
  installWebhookQueueAutoFlush: mocks.install,
  subscribeWebhookQueue: mocks.subscribe,
  flushWebhookQueue: mocks.flush,
  clearWebhookQueue: mocks.clearStore,
}));

vi.mock('sonner', () => ({
  toast: {
    loading: mocks.loading,
    dismiss: mocks.dismiss,
    success: mocks.success,
    info: mocks.info,
    warning: mocks.warning,
  },
}));

const item = (id: string, ageMs = 0): QueuedWebhook =>
  ({ id, enqueuedAt: new Date(Date.now() - ageMs).toISOString() }) as QueuedWebhook;

describe('useWebhookQueue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.load.mockReturnValue([]);
    mocks.loading.mockReturnValue('t1');
    mocks.flush.mockResolvedValue({ sent: 0, failed: 0, remaining: 0 });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('carrega a fila persistida e instala o auto-flush', () => {
    mocks.load.mockReturnValue([item('a')]);
    const { result } = renderHook(() => useWebhookQueue());

    expect(result.current.pendingCount).toBe(1);
    expect(mocks.install).toHaveBeenCalledTimes(1);
  });

  it('fila vazia tem idade zero', () => {
    const { result } = renderHook(() => useWebhookQueue());
    expect(result.current.oldestAgeMs).toBe(0);
  });

  it('idade e do item mais antigo, nao do mais novo', () => {
    mocks.load.mockReturnValue([item('novo', 1_000), item('velho', 60_000)]);
    const { result } = renderHook(() => useWebhookQueue());
    expect(result.current.oldestAgeMs).toBeGreaterThanOrEqual(59_000);
  });

  it('reflete a fila publicada pela lib sem refetch', () => {
    const { result } = renderHook(() => useWebhookQueue());
    expect(result.current.pendingCount).toBe(0);

    act(() => mocks.emit([item('a'), item('b')]));

    expect(result.current.pendingCount).toBe(2);
  });

  it('desmontar cancela a inscricao', () => {
    const { unmount } = renderHook(() => useWebhookQueue());
    expect(mocks.hasListener()).toBe(true);
    unmount();
    expect(mocks.hasListener()).toBe(false);
  });

  it('flush com envios ok avisa sucesso e marca flushedAt', async () => {
    mocks.flush.mockResolvedValue({ sent: 3, failed: 0, remaining: 0 });
    const { result } = renderHook(() => useWebhookQueue());

    await act(async () => {
      await result.current.flush();
    });

    expect(mocks.success).toHaveBeenCalledWith('Fila esvaziada — 3 envio(s) OK');
    expect(result.current.flushedAt).toBeGreaterThan(0);
    expect(result.current.isFlushing).toBe(false);
  });

  it('flush de fila vazia informa "nada na fila"', async () => {
    const { result } = renderHook(() => useWebhookQueue());

    await act(async () => {
      await result.current.flush();
    });

    expect(mocks.info).toHaveBeenCalledWith('Nada na fila para reenviar');
  });

  it('flush parcial avisa sucesso e falha', async () => {
    mocks.flush.mockResolvedValue({ sent: 2, failed: 1, remaining: 1 });
    const { result } = renderHook(() => useWebhookQueue());

    await act(async () => {
      await result.current.flush();
    });

    expect(mocks.warning).toHaveBeenCalledWith(
      'Reenviados: 2 · Falharam: 1 · Restantes: 1',
    );
  });

  it('limpca a fila avisa o usuario', () => {
    const { result } = renderHook(() => useWebhookQueue());

    act(() => result.current.clear());

    expect(mocks.clearStore).toHaveBeenCalled();
    expect(mocks.success).toHaveBeenCalledWith('Fila de webhooks limpa');
  });

  it('libera isFlushing mesmo se o flush lancar', async () => {
    mocks.flush.mockRejectedValue(new Error('rede'));
    const { result } = renderHook(() => useWebhookQueue());

    await act(async () => {
      await expect(result.current.flush()).rejects.toThrow('rede');
    });

    await waitFor(() => expect(result.current.isFlushing).toBe(false));
  });
});