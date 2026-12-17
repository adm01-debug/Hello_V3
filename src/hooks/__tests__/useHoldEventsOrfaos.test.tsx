import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useHoldEventsOrfaos } from '../useHoldEventsOrfaos';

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

describe('useHoldEventsOrfaos', () => {
  it('le a primeira linha devolvida pela RPC', async () => {
    mocks.rpc.mockResolvedValue({
      data: [{ sem_sessao: 2, sem_fim: 5, sem_sessao_e_fim: 1 }],
      error: null,
    });

    const { result } = renderHook(() => useHoldEventsOrfaos(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mocks.rpc).toHaveBeenCalledWith('hold_events_orfaos');
    expect(result.current.data).toEqual({ semSessao: 2, semFim: 5, semSessaoESemFim: 1 });
  });

  it('propaga o erro do supabase', async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: 'sem permissao' } });

    const { result } = renderHook(() => useHoldEventsOrfaos(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect((result.current.error as { message: string }).message).toBe('sem permissao');
  });

  it('entrega zeros quando a RPC nao devolve linha (tabela vazia)', async () => {
    mocks.rpc.mockResolvedValue({ data: [], error: null });

    const { result } = renderHook(() => useHoldEventsOrfaos(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ semSessao: 0, semFim: 0, semSessaoESemFim: 0 });
  });
});
