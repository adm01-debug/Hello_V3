import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import {
  useShiftSwapSuggestions,
  useGenerateSwapSuggestions,
  useUpdateSwapSuggestion,
} from '../useShiftSwapSuggestions';

const mocks = vi.hoisted(() => ({
  select: vi.fn(),
  order: vi.fn(),
  limit: vi.fn(),
  update: vi.fn(),
  eq: vi.fn(),
  from: vi.fn(),
  invoke: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: mocks.from, functions: { invoke: mocks.invoke } },
}));

vi.mock('sonner', () => ({ toast: { success: mocks.success, error: mocks.error } }));

let qc: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe('useShiftSwapSuggestions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    mocks.limit.mockResolvedValue({ data: [], error: null });
    mocks.order.mockReturnValue({ limit: mocks.limit });
    mocks.select.mockReturnValue({ order: mocks.order });
    mocks.eq.mockResolvedValue({ error: null });
    mocks.update.mockReturnValue({ eq: mocks.eq });
    mocks.from.mockReturnValue({ select: mocks.select, update: mocks.update });
  });

  it('lista as 50 sugestoes mais recentes', async () => {
    mocks.limit.mockResolvedValue({ data: [{ id: 's1' }], error: null });
    const { result } = renderHook(() => useShiftSwapSuggestions(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mocks.from).toHaveBeenCalledWith('shift_swap_suggestions');
    expect(mocks.order).toHaveBeenCalledWith('created_at', { ascending: false });
    expect(mocks.limit).toHaveBeenCalledWith(50);
    expect(result.current.data).toHaveLength(1);
  });

  it('sem linhas devolve lista vazia', async () => {
    const { result } = renderHook(() => useShiftSwapSuggestions(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([]);
  });

  it('erro do banco vira isError', async () => {
    mocks.limit.mockResolvedValue({ data: null, error: new Error('sem acesso') });
    const { result } = renderHook(() => useShiftSwapSuggestions(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it('gerar sugestoes chama a edge e informa quantas criou', async () => {
    mocks.invoke.mockResolvedValue({ data: { analyzed_shifts: 5, suggestions_created: 2 }, error: null });
    const { result } = renderHook(() => useGenerateSwapSuggestions(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync();
    });

    expect(mocks.invoke).toHaveBeenCalledWith('suggest-shift-swaps', { body: {} });
    expect(mocks.success).toHaveBeenCalledWith('2 sugestões geradas');
  });

  it('falha ao gerar cai no texto padrao', async () => {
    mocks.invoke.mockResolvedValue({ data: null, error: { message: '' } });
    const { result } = renderHook(() => useGenerateSwapSuggestions(), { wrapper });

    await act(async () => {
      await expect(result.current.mutateAsync()).rejects.toBeTruthy();
    });

    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith('Falha ao gerar sugestões'));
  });

  it('aprovar grava status e carimba a data de aprovacao', async () => {
    const { result } = renderHook(() => useUpdateSwapSuggestion(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ id: 's1', status: 'approved' });
    });

    expect(mocks.update).toHaveBeenCalledWith({
      status: 'approved',
      approved_at: expect.any(String),
    });
    expect(mocks.eq).toHaveBeenCalledWith('id', 's1');
    expect(mocks.success).toHaveBeenCalledWith('Troca aprovada');
  });

  it('rejeitar informa a rejeicao', async () => {
    const { result } = renderHook(() => useUpdateSwapSuggestion(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ id: 's2', status: 'rejected' });
    });

    expect(mocks.success).toHaveBeenCalledWith('Troca rejeitada');
  });

  it('erro ao atualizar mostra a mensagem do banco', async () => {
    mocks.eq.mockResolvedValue({ error: new Error('RLS negou') });
    const { result } = renderHook(() => useUpdateSwapSuggestion(), { wrapper });

    await act(async () => {
      await expect(result.current.mutateAsync({ id: 's1', status: 'approved' })).rejects.toThrow(
        'RLS negou',
      );
    });

    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith('RLS negou'));
  });
});