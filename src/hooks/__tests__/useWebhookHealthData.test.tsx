import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useWebhookHealthData } from '../useWebhookHealthData';

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  select: vi.fn(),
  gte: vi.fn(),
  order: vi.fn(),
  range: vi.fn(),
  logError: vi.fn(),
  logWarn: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: mocks.from } }));
vi.mock('@/lib/webhook-health-utils', () => ({ AUTO_REFRESH_MS: 60_000 }));
vi.mock('@/lib/logger', () => ({
  logger: {
    error: mocks.logError,
    warn: mocks.logWarn,
    create: () => ({ warn: vi.fn(), info: vi.fn(), error: vi.fn() }),
  },
}));

/** Cada chamada a `.range()` devolve o proximo lote programado. */
function setupPages(pages: unknown[][], errorAt = -1) {
  let call = 0;
  const range = vi.fn(() => {
    const idx = call++;
    if (idx === errorAt) return Promise.resolve({ data: null, error: { message: 'db fora' } });
    return Promise.resolve({ data: pages[idx] ?? [], error: null });
  });
  const builder: Record<string, unknown> = {};
  builder.select = vi.fn(() => builder);
  builder.gte = vi.fn(() => builder);
  builder.order = vi.fn(() => builder);
  builder.range = range;
  mocks.from.mockReturnValue(builder);
  return { builder, range };
}

const row = (i: number) => ({
  created_at: `2026-01-01T00:00:${String(i).padStart(2, '0')}Z`,
  sent: 1,
  failed: 0,
  oldest_age_ms: 0,
  duration_ms: 5,
  endpoint_hash: 'h',
});

describe('useWebhookHealthData', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  afterEach(() => vi.useRealTimers());

  it('carrega a janela de 72h com paginas de 1000', async () => {
    setupPages([[row(1)]], -1);
    const { result } = renderHook(() => useWebhookHealthData());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(mocks.from).toHaveBeenCalledWith('webhook_flush_metrics');
    expect(result.current.rows).toHaveLength(1);
    expect(result.current.lastRefresh).toBeInstanceOf(Date);
    expect(result.current.fetching).toBe(false);
  });

  it('pede a proxima pagina somente quando o lote veio cheio', async () => {
    const cheia = Array.from({ length: 1000 }, (_, i) => row(i % 60));
    const { range } = setupPages([cheia, [row(1)]], -1);
    const { result } = renderHook(() => useWebhookHealthData());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(range).toHaveBeenCalledTimes(2);
    expect(range).toHaveBeenNthCalledWith(1, 0, 999);
    expect(range).toHaveBeenNthCalledWith(2, 1000, 1999);
    expect(result.current.rows).toHaveLength(1001);
  });

  it('lote incompleto encerra a paginacao', async () => {
    const { range } = setupPages([[row(1), row(2)]], -1);
    const { result } = renderHook(() => useWebhookHealthData());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(range).toHaveBeenCalledTimes(1);
  });

  it('erro de pagina mantem as linhas e loga sem derrubar a tela', async () => {
    setupPages([[row(1)]], 0);
    const { result } = renderHook(() => useWebhookHealthData());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(mocks.logError).toHaveBeenCalledWith('webhook_health_load_failed', { error: 'db fora' });
    expect(result.current.rows).toEqual([]);
    expect(result.current.lastRefresh).toBeNull();
  });

  it('auto-refresh desligado por padrao e persistido ao ligar', async () => {
    setupPages([[row(1)]], -1);
    const { result } = renderHook(() => useWebhookHealthData());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.autoRefresh).toBe(false);

    act(() => result.current.setAutoRefresh(true));

    expect(window.localStorage.getItem('webhook-health:auto-refresh')).toBe('1');
    expect(result.current.autoRefresh).toBe(true);
  });

  it('recarrega sozinho no intervalo quando o auto-refresh esta ligado', async () => {
    setupPages([[row(1)]], -1);
    vi.useFakeTimers();
    const { result } = renderHook(() => useWebhookHealthData());
    await act(async () => {
      await Promise.resolve();
    });
    const inicial = mocks.from.mock.calls.length;

    act(() => result.current.setAutoRefresh(true));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });

    expect(mocks.from.mock.calls.length).toBeGreaterThan(inicial);
  });

  it('loadRows exposto recarrega sob demanda', async () => {
    setupPages([[row(1)]], -1);
    const { result } = renderHook(() => useWebhookHealthData());
    await waitFor(() => expect(result.current.loading).toBe(false));
    const inicial = mocks.from.mock.calls.length;

    await act(async () => {
      await result.current.loadRows();
    });

    expect(mocks.from.mock.calls.length).toBeGreaterThan(inicial);
  });
});