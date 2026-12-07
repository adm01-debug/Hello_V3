import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useRecordVoipRecommendationAction } from '../useVoipRecommendationActions';

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  insert: vi.fn(),
  from: vi.fn(),
  warn: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { auth: { getUser: mocks.getUser }, from: mocks.from },
}));

vi.mock('@/lib/logger', () => ({
  logger: { create: () => ({ warn: mocks.warn, info: vi.fn(), error: vi.fn() }) },
}));

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

const input = {
  recommendation_id: 'r1',
  category: 'qualidade',
  severity: 'high',
  action_type: 'apply',
  outcome: 'applied' as const,
};

describe('useRecordVoipRecommendationAction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    mocks.insert.mockResolvedValue({ error: null });
    mocks.from.mockReturnValue({ insert: mocks.insert });
  });

  it('grava a acao com o usuario autenticado e devolve true', async () => {
    const { result } = renderHook(() => useRecordVoipRecommendationAction(), { wrapper });

    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current(input);
    });

    expect(ok).toBe(true);
    expect(mocks.from).toHaveBeenCalledWith('voip_recommendation_actions');
    expect(mocks.insert).toHaveBeenCalledWith([
      expect.objectContaining({
        user_id: 'u1',
        recommendation_id: 'r1',
        category: 'qualidade',
        severity: 'high',
        action_type: 'apply',
        outcome: 'applied',
        notes: null,
      }),
    ]);
  });

  it('sem usuario autenticado nao grava e devolve false', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null } });
    const { result } = renderHook(() => useRecordVoipRecommendationAction(), { wrapper });

    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current(input);
    });

    expect(ok).toBe(false);
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(mocks.warn).toHaveBeenCalledWith(
      'Sem usuario autenticado; acao nao registrada',
      expect.objectContaining({ recommendation_id: 'r1' }),
    );
  });

  it('erro de gravacao devolve false em vez de afirmar sucesso', async () => {
    mocks.insert.mockResolvedValue({ error: { message: 'RLS negou' } });
    const { result } = renderHook(() => useRecordVoipRecommendationAction(), { wrapper });

    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current(input);
    });

    expect(ok).toBe(false);
    await waitFor(() => expect(mocks.warn).toHaveBeenCalledWith('Falha ao registrar acao no historico', expect.anything()));
  });

  it('payload e notas sao repassados quando informados', async () => {
    const { result } = renderHook(() => useRecordVoipRecommendationAction(), { wrapper });

    await act(async () => {
      await result.current({
        ...input,
        action_payload: { codec: 'opus' },
        notes: 'feito manualmente',
        outcome: 'snoozed',
      });
    });

    expect(mocks.insert).toHaveBeenCalledWith([
      expect.objectContaining({
        action_payload: { codec: 'opus' },
        notes: 'feito manualmente',
        outcome: 'snoozed',
      }),
    ]);
  });

  it('action_payload ausente vira objeto vazio (coluna not null)', async () => {
    const { result } = renderHook(() => useRecordVoipRecommendationAction(), { wrapper });

    await act(async () => {
      await result.current(input);
    });

    expect(mocks.insert.mock.calls[0][0][0].action_payload).toEqual({});
  });
});