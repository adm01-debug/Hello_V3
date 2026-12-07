import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useCoachingTrack, COACHING_RULES_QUERY_KEY } from '../useCoachingTrack';

const mocks = vi.hoisted(() => ({
  invoke: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  logError: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { functions: { invoke: mocks.invoke } },
}));

vi.mock('sonner', () => ({ toast: { success: mocks.success, error: mocks.error } }));

vi.mock('@/lib/logger', () => ({
  logger: { error: mocks.logError, create: () => ({ warn: vi.fn(), info: vi.fn(), error: vi.fn() }) },
}));

let qc: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

const rules = { min_samples: 30, score_threshold: 70, window_days: 14 };

describe('useCoachingTrack', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  });

  it('sucesso sem trilhas explica que nada foi analisado no periodo', async () => {
    mocks.invoke.mockResolvedValue({
      data: { tracks_created: 0, assignments: [], skipped: [], rules },
      error: null,
    });
    const { result } = renderHook(() => useCoachingTrack(), { wrapper });

    act(() => result.current.generateTrack());

    await waitFor(() =>
      expect(mocks.success).toHaveBeenCalledWith('Nenhuma trilha gerada', {
        description: 'Nenhuma chamada analisada nos últimos 14d.',
      }),
    );
  });

  it('sucesso com trilhas informa a quantidade criada', async () => {
    mocks.invoke.mockResolvedValue({
      data: { tracks_created: 3, assignments: [], skipped: [], rules },
      error: null,
    });
    const { result } = renderHook(() => useCoachingTrack(), { wrapper });

    act(() => result.current.generateTrack());

    await waitFor(() =>
      expect(mocks.success).toHaveBeenCalledWith('Trilhas de coaching geradas', {
        description: '3 nova(s) trilha(s) criada(s).',
      }),
    );
  });

  it('sucesso sem trilhas mas com agentes pulados mostra os motivos', async () => {
    mocks.invoke.mockResolvedValue({
      data: {
        tracks_created: 0,
        assignments: [],
        skipped: [{ agent_name: 'Ana', reason: 'amostra insuficiente' }],
        rules,
      },
      error: null,
    });
    const { result } = renderHook(() => useCoachingTrack(), { wrapper });

    act(() => result.current.generateTrack());

    await waitFor(() =>
      expect(mocks.success).toHaveBeenCalledWith('Nenhuma trilha gerada', {
        description: 'Nenhuma nova trilha: amostra insuficiente',
      }),
    );
  });

  it('regras devolvidas pela edge ficam em cache e viram rules', async () => {
    mocks.invoke.mockResolvedValue({
      data: { tracks_created: 1, assignments: [], skipped: [], rules },
      error: null,
    });
    const { result } = renderHook(() => useCoachingTrack(), { wrapper });

    act(() => result.current.generateTrack());

    await waitFor(() => expect(result.current.rules).toEqual(rules));
    expect(qc.getQueryData(COACHING_RULES_QUERY_KEY)).toEqual(rules);
  });

  it('invalida as listas dependentes apos gerar', async () => {
    mocks.invoke.mockResolvedValue({ data: { tracks_created: 1, assignments: [], skipped: [] }, error: null });
    const spy = vi.spyOn(qc, 'invalidateQueries');
    const { result } = renderHook(() => useCoachingTrack(), { wrapper });

    act(() => result.current.generateTrack());

    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith({ queryKey: ['coaching_assignments'] });
      expect(spy).toHaveBeenCalledWith({ queryKey: ['coaching_recommendations'] });
    });
  });

  it('erro da edge vira toast de erro e loga', async () => {
    mocks.invoke.mockResolvedValue({ data: null, error: new Error('edge caiu') });
    const { result } = renderHook(() => useCoachingTrack(), { wrapper });

    act(() => result.current.generateTrack());

    await waitFor(() =>
      expect(mocks.error).toHaveBeenCalledWith('Erro ao gerar trilhas', { description: 'edge caiu' }),
    );
    expect(mocks.logError).toHaveBeenCalledWith('generateCoachingTrack', expect.any(Error));
  });

  it('sem regras ainda devolve null', () => {
    const { result } = renderHook(() => useCoachingTrack(), { wrapper });
    expect(result.current.rules).toBeNull();
    expect(result.current.lastResult).toBeNull();
  });
});