import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useCallQueues } from '../useCallQueues';

const mocks = vi.hoisted(() => {
  return {
    from: vi.fn((..._a: any[]) => undefined as any),
    select: vi.fn((..._a: any[]) => undefined as any),
    order: vi.fn((..._a: any[]) => undefined as any),
    insert: vi.fn((..._a: any[]) => undefined as any),
    update: vi.fn((..._a: any[]) => undefined as any),
    delete: vi.fn((..._a: any[]) => undefined as any),
    eq: vi.fn((..._a: any[]) => undefined as any),
    single: vi.fn((..._a: any[]) => undefined as any),
    success: vi.fn(), error: vi.fn(), logError: vi.fn() };
});

vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: mocks.from } }));
vi.mock('sonner', () => ({ toast: { success: mocks.success, error: mocks.error } }));
vi.mock('@/lib/logger', () => ({
  logger: { error: mocks.logError, create: () => ({ warn: vi.fn(), info: vi.fn(), error: mocks.logError }) },
}));

let qc: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

/** Builder PostgREST: `.order()` encadeado duas vezes e depois materializa. */
function tableFor(readResult: { data: unknown; error: unknown }, doubleOrder = false) {
  const b: Record<string, unknown> = {};
  let orders = 0;
  b.select = vi.fn(() => b);
  b.order = vi.fn(() => {
    orders += 1;
    if (doubleOrder && orders === 1) return b;
    return Promise.resolve(readResult);
  });
  b.insert = vi.fn(() => b);
  b.update = vi.fn(() => b);
  b.delete = vi.fn(() => b);
  b.eq = vi.fn(() => Promise.resolve({ error: null }));
  b.single = vi.fn(() => Promise.resolve(readResult));
  return b;
}

let queues: Record<string, any>;
let members: Record<string, any>;

describe('useCallQueues', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    queues = tableFor({ data: [{ id: 'q1', name: 'Suporte', is_active: true, priority: 5 }], error: null }, true);
    members = tableFor({
      data: [
        { id: 'm1', queue_id: 'q1', agent_id: 'a1', penalty: 0, is_active: true },
        { id: 'm2', queue_id: 'q1', agent_id: 'a2', penalty: 1, is_active: false },
        { id: 'm3', queue_id: 'q2', agent_id: 'a3', penalty: 0, is_active: true },
      ],
      error: null,
    });
    mocks.from.mockImplementation((t: string) => (t === 'call_queues' ? queues : members));
  });

  it('carrega filas e participantes', async () => {
    const { result } = renderHook(() => useCallQueues(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.queues).toHaveLength(1);
    expect(result.current.members).toHaveLength(3);
  });

  it('conta so participantes ativos por fila', async () => {
    const { result } = renderHook(() => useCallQueues(), { wrapper });
    await waitFor(() => expect(result.current.members).toHaveLength(3));

    expect(result.current.memberCountByQueue).toEqual({ q1: 1, q2: 1 });
  });

  it('erro na leitura de filas reprova o hook', async () => {
    queues.order.mockResolvedValue({ data: null, error: new Error('sem acesso') });
    const { result } = renderHook(() => useCallQueues(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it('criar fila persiste e devolve id', async () => {
    queues.single.mockResolvedValue({ data: { id: 'q-nova' }, error: null });
    const { result } = renderHook(() => useCallQueues(), { wrapper });
    await waitFor(() => expect(result.current.queues).toHaveLength(1));

    let id: string | undefined;
    await act(async () => {
      id = await result.current.createQueue.mutateAsync({ name: 'Vendas' });
    });

    expect(id).toBe('q-nova');
    expect(mocks.success).toHaveBeenCalledWith('Fila criada com sucesso');
  });

  it('erro ao criar avisa e nao mente sucesso', async () => {
    queues.single.mockResolvedValue({ data: null, error: new Error('nome unico') });
    const { result } = renderHook(() => useCallQueues(), { wrapper });
    await waitFor(() => expect(result.current.queues).toHaveLength(1));

    await act(async () => {
      await expect(result.current.createQueue.mutateAsync({ name: 'X' })).rejects.toThrow('nome unico');
    });

    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith('Não foi possível criar a fila'));
    expect(mocks.logError).toHaveBeenCalled();
  });

  it('atualizar fila usa o id alvo e confirma', async () => {
    const { result } = renderHook(() => useCallQueues(), { wrapper });
    await waitFor(() => expect(result.current.queues).toHaveLength(1));

    await act(async () => {
      await result.current.updateQueue.mutateAsync({ id: 'q1', draft: { name: 'Suporte 2' } });
    });

    expect(queues.update).toHaveBeenCalled();
    expect(queues.eq).toHaveBeenCalledWith('id', 'q1');
    expect(mocks.success).toHaveBeenCalledWith('Fila atualizada');
  });

  it('excluir fila confirma a remocao', async () => {
    const { result } = renderHook(() => useCallQueues(), { wrapper });
    await waitFor(() => expect(result.current.queues).toHaveLength(1));

    await act(async () => {
      await result.current.deleteQueue.mutateAsync('q1');
    });

    expect(queues.delete).toHaveBeenCalled();
    expect(mocks.success).toHaveBeenCalledWith('Fila removida');
  });

  it('toggle grava apenas is_active', async () => {
    const { result } = renderHook(() => useCallQueues(), { wrapper });
    await waitFor(() => expect(result.current.queues).toHaveLength(1));

    await act(async () => {
      await result.current.toggleActive.mutateAsync({ id: 'q1', isActive: false });
    });

    expect(queues.update).toHaveBeenCalledWith({ is_active: false });
    expect(queues.eq).toHaveBeenCalledWith('id', 'q1');
  });

  it('erro no toggle avisa e loga', async () => {
    queues.eq.mockResolvedValue({ error: new Error('RLS') });
    const { result } = renderHook(() => useCallQueues(), { wrapper });
    await waitFor(() => expect(result.current.queues).toHaveLength(1));

    await act(async () => {
      await expect(result.current.toggleActive.mutateAsync({ id: 'q1', isActive: true })).rejects.toThrow('RLS');
    });

    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith('Não foi possível alterar o status da fila'));
  });
});