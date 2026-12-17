import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import {
  useContactInteractionMetrics,
  parseContactInteractionMetrics,
} from '../useContactInteractionMetrics';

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

describe('parseContactInteractionMetrics', () => {
  it('converte o jsonb da RPC e ordena os mapas por quantidade', () => {
    const out = parseContactInteractionMetrics({
      window_days: 90,
      total: 7,
      distinct_contacts: 3,
      por_tipo: { call: 2, whatsapp: 5 },
      sentimento: { positive: 4, negative: 3 },
      por_dia: [{ date: '2026-12-01', count: 7 }],
    });
    expect(out.windowDays).toBe(90);
    expect(out.total).toBe(7);
    expect(out.distinctContacts).toBe(3);
    expect(out.porTipo).toEqual([
      { tipo: 'whatsapp', qtd: 5 },
      { tipo: 'call', qtd: 2 },
    ]);
    expect(out.sentimento[0]).toEqual({ sentimento: 'positive', qtd: 4 });
    expect(out.porDia).toEqual([{ date: '2026-12-01', count: 7 }]);
  });

  it('nao quebra com payload vazio, nulo ou com formato errado', () => {
    for (const entrada of [null, undefined, {}, [], 'texto', 42]) {
      const out = parseContactInteractionMetrics(entrada);
      expect(out.total).toBe(0);
      expect(out.porTipo).toEqual([]);
      expect(out.porDia).toEqual([]);
      expect(out.sentimento).toEqual([]);
    }
  });
});

describe('useContactInteractionMetrics', () => {
  it('chama a RPC com a janela pedida', async () => {
    mocks.rpc.mockResolvedValue({ data: { total: 1, distinct_contacts: 1 }, error: null });

    const { result } = renderHook(() => useContactInteractionMetrics(90), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mocks.rpc).toHaveBeenCalledWith('get_contact_interaction_metrics', { p_days: 90 });
    expect(result.current.data?.total).toBe(1);
  });

  it('propaga o erro do supabase', async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: 'autenticacao obrigatoria' } });

    const { result } = renderHook(() => useContactInteractionMetrics(30), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect((result.current.error as { message: string }).message).toBe('autenticacao obrigatoria');
  });

  it('entrega zeros quando nao ha interacao na janela', async () => {
    mocks.rpc.mockResolvedValue({
      data: { window_days: 90, total: 0, distinct_contacts: 0, por_tipo: {}, por_dia: [], sentimento: {} },
      error: null,
    });

    const { result } = renderHook(() => useContactInteractionMetrics(90), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({
      windowDays: 90,
      total: 0,
      distinctContacts: 0,
      porTipo: [],
      porDia: [],
      sentimento: [],
    });
  });
});
