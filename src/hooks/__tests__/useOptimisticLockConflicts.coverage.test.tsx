import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useOptimisticLockConflicts } from '../useOptimisticLockConflicts';

const recentRows = [
  { id: '1', table_name: 'deals', record_id: 'r1', user_id: 'u1', client_version: 1, current_version: 2, attempted_at: '2026-06-13T10:00:00Z' },
  { id: '2', table_name: 'deals', record_id: 'r2', user_id: 'u1', client_version: 1, current_version: 2, attempted_at: '2026-06-13T11:00:00Z' },
];

// Etapa 238: os numeros vem da RPC `get_optimistic_lock_stats` (GROUP BY no
// banco) e a consulta de linhas so traz as 50 ocorrencias recentes.
const statsRow = {
  total: 3,
  top_tables: [{ table_name: 'deals', count: 2 }, { table_name: 'contacts', count: 1 }],
  top_users: [{ user_id: 'u1', count: 2 }],
  timeline: [{ date: '2026-06-12', count: 1 }, { date: '2026-06-13', count: 2 }],
};

const state = { error: null as unknown, statsError: null as unknown, statsRow };
const eqSpy = vi.fn();
const rpcSpy = vi.fn((_fn: string, args: Record<string, unknown>) => {
  rpcSpy.mock.calls.push([_fn, args] as never);
  return Promise.resolve({ data: state.statsRow, error: state.statsError });
});

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: (fn: string, args: Record<string, unknown>) => rpcSpy(fn, args),
    from: vi.fn(() => {
      const builder: Record<string, unknown> = {};
      builder.select = vi.fn().mockReturnValue(builder);
      builder.gte = vi.fn().mockReturnValue(builder);
      builder.order = vi.fn().mockReturnValue(builder);
      builder.range = vi.fn().mockReturnValue(builder);
      builder.eq = vi.fn((...args: unknown[]) => {
        eqSpy(...args);
        return builder;
      });
      builder.then = (r: (v: unknown) => unknown) =>
        Promise.resolve({ data: recentRows, error: state.error }).then(r);
      return builder;
    }),
  },
}));

vi.mock('@/lib/logger', () => {
  const mk = () => ({ debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() });
  return { logger: { create: vi.fn(mk), ...mk() } };
});

function wrapper({ children }: { children: React.ReactNode }) {
  const c = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={c}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  state.error = null;
  state.statsError = null;
  state.statsRow = statsRow;
  eqSpy.mockClear();
  rpcSpy.mockClear();
});

describe('useOptimisticLockConflicts', () => {
  it('aggregates stats for default 24h period', async () => {
    const { result } = renderHook(() => useOptimisticLockConflicts(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const d = result.current.data!;
    expect(d.total).toBe(3);
    expect(d.topTables[0]).toEqual({ table_name: 'deals', count: 2 });
    expect(d.topUsers[0]).toEqual({ user_id: 'u1', count: 2 });
    expect(d.timeline.length).toBe(2);
    expect(d.recent.length).toBe(2);
    expect(rpcSpy).toHaveBeenCalledWith('get_optimistic_lock_stats', expect.objectContaining({ p_table: null }));
  });

  it('applies table filter via eq and to the RPC', async () => {
    const { result } = renderHook(() => useOptimisticLockConflicts('7d', 'deals'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(eqSpy).toHaveBeenCalledWith('table_name', 'deals');
    expect(rpcSpy.mock.calls[0][1]).toEqual(expect.objectContaining({ p_table: 'deals' }));
  });

  it('does not filter when tableFilter is "all"', async () => {
    const { result } = renderHook(() => useOptimisticLockConflicts('30d', 'all'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(eqSpy).not.toHaveBeenCalled();
    expect(rpcSpy.mock.calls[0][1]).toEqual(expect.objectContaining({ p_table: null }));
  });

  it('surfaces RPC error', async () => {
    state.statsError = new Error('rpc fail');
    const { result } = renderHook(() => useOptimisticLockConflicts('24h'), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it('surfaces error', async () => {
    state.error = new Error('db fail');
    const { result } = renderHook(() => useOptimisticLockConflicts('24h'), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
