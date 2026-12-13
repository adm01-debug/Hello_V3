import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useTrunkRealtimeMetrics } from '../useTrunkRealtimeMetrics';

interface QueryResult { data: unknown; error: unknown }
const responses: Record<string, QueryResult> = {
  voip_trunk_usage_metrics: {
    data: [{ trunk_id: 't1' }, { trunk_id: 't1' }, { trunk_id: 't2' }],
    error: null,
  },
  voip_trunks: {
    data: [
      { id: 't1', name: 'A', max_channels: 4, last_health_latency_ms: 50, last_health_status: 'healthy' },
      { id: 't2', name: 'B', max_channels: 10, last_health_latency_ms: 80, last_health_status: 'healthy' },
    ],
    error: null,
  },
};

const channelObj = {
  on: vi.fn(function (this: unknown) { return channelObj; }),
  subscribe: vi.fn(() => channelObj),
};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn((table: string) => ({
      select: vi.fn(() => ({
        is: vi.fn(() => Promise.resolve(responses[table])),
        then: (res: (v: QueryResult) => unknown) => Promise.resolve(responses[table]).then(res),
      })),
    })),
    channel: vi.fn(() => channelObj),
    removeChannel: vi.fn(),
  },
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }));

describe('useTrunkRealtimeMetrics', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    responses.voip_trunk_usage_metrics = {
      data: [{ trunk_id: 't1' }, { trunk_id: 't1' }, { trunk_id: 't2' }],
      error: null,
    };
    responses.voip_trunks = {
      data: [
        { id: 't1', name: 'A', max_channels: 4, last_health_latency_ms: 50, last_health_status: 'healthy' },
        { id: 't2', name: 'B', max_channels: 10, last_health_latency_ms: 80, last_health_status: 'healthy' },
      ],
      error: null,
    };
  });

  it('conta chamadas abertas por tronco em vez de ratear igualmente', async () => {
    const { result } = renderHook(() => useTrunkRealtimeMetrics());
    await waitFor(() => expect(result.current.metrics.length).toBe(2));
    expect(result.current.totalActive).toBe(3);
    const t1 = result.current.metrics.find((m) => m.trunkId === 't1')!;
    const t2 = result.current.metrics.find((m) => m.trunkId === 't2')!;
    expect(t1.activeCallsCount).toBe(2);
    expect(t1.occupancy).toBe(50);
    expect(t2.activeCallsCount).toBe(1);
    expect(t2.occupancy).toBe(10);
  });

  it('zera tronco sem chamada aberta, mesmo com outro tronco ocupado', async () => {
    responses.voip_trunk_usage_metrics = { data: [{ trunk_id: 't1' }], error: null };
    const { result } = renderHook(() => useTrunkRealtimeMetrics());
    await waitFor(() => expect(result.current.metrics.length).toBe(2));
    const t2 = result.current.metrics.find((m) => m.trunkId === 't2')!;
    expect(t2.activeCallsCount).toBe(0);
    expect(t2.occupancy).toBe(0);
  });

  it('nao divide por zero quando max_channels e 0', async () => {
    responses.voip_trunk_usage_metrics = { data: [], error: null };
    responses.voip_trunks = {
      data: [{ id: 't1', name: 'A', max_channels: 0, last_health_latency_ms: null, last_health_status: null }],
      error: null,
    };
    const { result } = renderHook(() => useTrunkRealtimeMetrics());
    await waitFor(() => expect(result.current.metrics.length).toBe(1));
    expect(result.current.metrics[0].occupancy).toBe(0);
    expect(result.current.metrics[0].latency).toBe(0);
  });

  // Captura o callback do intervalo de releitura sem congelar o relogio do waitFor.
  function captureInterval(ms: number) {
    const calls: Array<() => void> = [];
    const realSetInterval = globalThis.setInterval;
    vi.spyOn(globalThis, 'setInterval').mockImplementation(((
      fn: () => void,
      delay?: number,
    ) => {
      if (delay === ms) {
        calls.push(fn);
        return 0 as unknown as ReturnType<typeof setInterval>;
      }
      return realSetInterval(fn as never, delay) as never;
    }) as unknown as typeof setInterval);
    return calls;
  }

  it('registra releitura da ocupação por intervalo (A-393/A-394)', async () => {
    const poll = captureInterval(30_000);
    const { result } = renderHook(() => useTrunkRealtimeMetrics());
    await waitFor(() => expect(result.current.metrics.length).toBe(2));
    expect(poll).toHaveLength(1);
    vi.restoreAllMocks();
  });

});
