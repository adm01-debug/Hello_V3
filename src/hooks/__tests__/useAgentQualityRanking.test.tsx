import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useAgentQualityRanking } from '../useAgentQualityRanking';

const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: mocks.rpc } }));

let qc: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  vi.clearAllMocks();
  qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});

describe('useAgentQualityRanking', () => {
  it('devolve as linhas do ranking e passa a janela em horas', async () => {
    mocks.rpc.mockResolvedValue({
      data: [{ agent_name: 'Ana', total_calls: 12, mos_avg: 4.1, sla_pct: 97.5 }],
      error: null,
    });

    const { result } = renderHook(() => useAgentQualityRanking(24), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mocks.rpc).toHaveBeenCalledWith('get_agent_quality_ranking', { p_hours: 24 });
    expect(result.current.data).toEqual([
      { agent_name: 'Ana', total_calls: 12, mos_avg: 4.1, sla_pct: 97.5 },
    ]);
  });

  it('propaga o erro do supabase em vez de engolir', async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: 'permission denied' } });

    const { result } = renderHook(() => useAgentQualityRanking(24), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect((result.current.error as { message: string }).message).toBe('permission denied');
  });

  it('devolve lista vazia quando a RPC nao traz linha', async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: null });

    const { result } = renderHook(() => useAgentQualityRanking(168), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([]);
    expect(mocks.rpc).toHaveBeenCalledWith('get_agent_quality_ranking', { p_hours: 168 });
  });
});
