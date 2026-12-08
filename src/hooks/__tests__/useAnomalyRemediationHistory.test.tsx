import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const mocks = vi.hoisted(() => ({
  select: vi.fn(),
  order: vi.fn(),
  gte: vi.fn(),
  limit: vi.fn(),
  from: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: mocks.from },
}));

import { useAnomalyRemediationHistory } from '../useAnomalyRemediationHistory';

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('useAnomalyRemediationHistory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.limit.mockImplementation(() => {
      const chain = Promise.resolve({
        data: [
          { recommendation_id: 'mos-spike-2', outcome: 'suggested', applied_at: '2026-12-10T12:00:00Z', action_type: 'alert' },
          { recommendation_id: 'mos-spike-2', outcome: 'suggested', applied_at: '2026-12-10T11:00:00Z', action_type: 'alert' },
          { recommendation_id: 'jitter-drift-3', outcome: 'suggested', applied_at: null, action_type: 'codec' },
          { recommendation_id: null, outcome: 'suggested', applied_at: null, action_type: 'alert' },
        ],
        error: null,
      });
      return Object.assign(chain, {});
    });
    mocks.order.mockReturnValue({ limit: mocks.limit });
    mocks.gte.mockReturnValue({ order: mocks.order });
    mocks.select.mockReturnValue({ gte: mocks.gte });
    mocks.from.mockReturnValue({ select: mocks.select });
  });

  it('indexa a ação mais recente por anomalia dentro da janela de 24h', async () => {
    const { result } = renderHook(() => useAnomalyRemediationHistory(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mocks.from).toHaveBeenCalledWith('voip_recommendation_actions');
    const since = mocks.gte.mock.calls[0][1] as string;
    const diffHours = (Date.now() - new Date(since).getTime()) / 3_600_000;
    expect(diffHours).toBeGreaterThan(23.9);
    expect(diffHours).toBeLessThan(24.1);

    expect(result.current.data).toEqual({
      'mos-spike-2': {
        applied_at: '2026-12-10T12:00:00Z',
        outcome: 'suggested',
        action_type: 'alert',
      },
      'jitter-drift-3': { applied_at: null, outcome: 'suggested', action_type: 'codec' },
    });
  });

  it('devolve histórico vazio quando a consulta falha, sem quebrar o cartão', async () => {
    mocks.limit.mockImplementation(() => Promise.resolve({ data: null, error: new Error('boom') }));
    const { result } = renderHook(() => useAnomalyRemediationHistory(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({});
  });
});
