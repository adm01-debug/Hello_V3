import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useCallQueuesOverview, parseCallQueuesOverview } from '../useCallQueuesOverview';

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

describe('parseCallQueuesOverview', () => {
  it('deriva os membros desativados a partir de total menos ativos', () => {
    const out = parseCallQueuesOverview([
      { id: 'q1', name: 'Suporte', is_active: true, priority: 5, active_members: 2, total_members: 5 },
    ]);
    expect(out[0].inactive_members).toBe(3);
    expect(out[0].is_active).toBe(true);
    expect(out[0].priority).toBe(5);
  });

  it('nunca devolve desativados negativo quando o total vem menor que os ativos', () => {
    const out = parseCallQueuesOverview([
      { id: 'q1', name: 'X', is_active: false, priority: 0, active_members: 9, total_members: 2 },
    ]);
    expect(out[0].inactive_members).toBe(0);
  });

  it('devolve lista vazia para payload que nao e array', () => {
    for (const entrada of [null, undefined, {}, 'texto']) {
      expect(parseCallQueuesOverview(entrada)).toEqual([]);
    }
  });
});

describe('useCallQueuesOverview', () => {
  it('le a visao agregada do banco', async () => {
    mocks.rpc.mockResolvedValue({
      data: [{ id: 'q1', name: 'Suporte', is_active: true, priority: 1, active_members: 1, total_members: 1 }],
      error: null,
    });

    const { result } = renderHook(() => useCallQueuesOverview(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mocks.rpc).toHaveBeenCalledWith('get_call_queues_overview');
    expect(result.current.data?.[0].name).toBe('Suporte');
  });

  it('propaga o erro do supabase', async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: 'falhou' } });

    const { result } = renderHook(() => useCallQueuesOverview(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect((result.current.error as { message: string }).message).toBe('falhou');
  });

  it('devolve lista vazia quando nao ha fila cadastrada', async () => {
    mocks.rpc.mockResolvedValue({ data: [], error: null });

    const { result } = renderHook(() => useCallQueuesOverview(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([]);
  });
});
