import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useRingGroups } from '../useRingGroups';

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

/** Tabela falsa: leitura por `.order()` e escrita devolvendo o builder atual. */
function tableFor(readResult: { data: unknown; error: unknown }) {
  const b = {
    select: vi.fn(),
    order: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    eq: vi.fn(),
    single: vi.fn(),
  };
  const self = () => b;
  b.select.mockImplementation(self);
  b.order.mockImplementation(() => Promise.resolve(readResult));
  b.insert.mockImplementation(self);
  b.update.mockImplementation(self);
  b.delete.mockImplementation(self);
  b.eq.mockImplementation(() => Promise.resolve({ error: null }));
  b.single.mockImplementation(() => Promise.resolve(readResult));
  return b;
}

let groups: ReturnType<typeof tableFor>;
let members: ReturnType<typeof tableFor>;
let agents: ReturnType<typeof tableFor>;

describe('useRingGroups', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    groups = tableFor({ data: [{ id: 'g1', name: 'Vendas' }], error: null });
    members = tableFor({
      data: [
        { id: 'm1', group_id: 'g1', agent_id: 'a1', ring_order: 0, delay_seconds: 0, is_enabled: true },
        { id: 'm2', group_id: 'g2', agent_id: 'a2', ring_order: 1, delay_seconds: 5, is_enabled: true },
        { id: 'm3', group_id: 'g1', agent_id: 'a3', ring_order: 2, delay_seconds: 0, is_enabled: false },
      ],
      error: null,
    });
    agents = tableFor({ data: [{ id: 'a1', name: 'Ana', extension: '1001', status: 'online' }], error: null });
    mocks.from.mockImplementation((t: string) => {
      if (t === 'ring_groups') return groups;
      if (t === 'ring_group_members') return members;
      if (t === 'agents') return agents;
      return groups;
    });
  });

  it('carrega grupos, participantes e agentes', async () => {
    const { result } = renderHook(() => useRingGroups(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.groups).toHaveLength(1);
    expect(result.current.members).toHaveLength(3);
    expect(result.current.agents).toHaveLength(1);
  });

  it('agrupa participantes por grupo', async () => {
    const { result } = renderHook(() => useRingGroups(), { wrapper });
    await waitFor(() => expect(result.current.members).toHaveLength(3));

    expect(result.current.membersByGroup.get('g1')?.map((m) => m.id)).toEqual(['m1', 'm3']);
    expect(result.current.membersByGroup.get('g2')?.map((m) => m.id)).toEqual(['m2']);
  });

  it('erro em grupos reprova o hook', async () => {
    groups.order.mockResolvedValue({ data: null, error: new Error('sem acesso') });
    const { result } = renderHook(() => useRingGroups(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it('criar grupo persiste o rascunho normalizado e devolve o id', async () => {
    groups.single.mockResolvedValue({ data: { id: 'novo' }, error: null });
    const { result } = renderHook(() => useRingGroups(), { wrapper });
    await waitFor(() => expect(result.current.groups).toHaveLength(1));

    let id: string | undefined;
    await act(async () => {
      id = await result.current.createGroup.mutateAsync({ name: 'Suporte' });
    });

    expect(mocks.from).toHaveBeenCalledWith('ring_groups');
    expect(groups.insert).toHaveBeenCalled();
    expect(id).toBe('novo');
    expect(mocks.success).toHaveBeenCalledWith('Grupo de toque criado');
  });

  it('criar grupo com erro avisa e loga', async () => {
    groups.single.mockResolvedValue({ data: null, error: new Error('duplicado') });
    const { result } = renderHook(() => useRingGroups(), { wrapper });
    await waitFor(() => expect(result.current.groups).toHaveLength(1));

    await act(async () => {
      await expect(result.current.createGroup.mutateAsync({ name: 'X' })).rejects.toThrow('duplicado');
    });

    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith('Não foi possível criar o grupo'));
    expect(mocks.logError).toHaveBeenCalled();
  });

  it('atualizar grupo envia o rascunho para o id certo', async () => {
    const { result } = renderHook(() => useRingGroups(), { wrapper });
    await waitFor(() => expect(result.current.groups).toHaveLength(1));

    await act(async () => {
      await result.current.updateGroup.mutateAsync({ id: 'g1', draft: { name: 'Vendas 2' } });
    });

    expect(groups.update).toHaveBeenCalled();
    expect(groups.eq).toHaveBeenCalledWith('id', 'g1');
  });

  it('excluir grupo remove pelo id', async () => {
    const { result } = renderHook(() => useRingGroups(), { wrapper });
    await waitFor(() => expect(result.current.groups).toHaveLength(1));

    await act(async () => {
      await result.current.deleteGroup.mutateAsync('g1');
    });

    expect(groups.delete).toHaveBeenCalled();
    expect(groups.eq).toHaveBeenCalledWith('id', 'g1');
  });

  it('adicionar participante escolhe a proxima ordem livre do grupo', async () => {
    members.eq.mockResolvedValue({ error: null });
    const { result } = renderHook(() => useRingGroups(), { wrapper });
    await waitFor(() => expect(result.current.members).toHaveLength(3));

    await act(async () => {
      await result.current.addMember.mutateAsync({ groupId: 'g1', agentId: 'a9' });
    });

    expect(members.insert).toHaveBeenCalledWith(
      expect.objectContaining({ group_id: 'g1', agent_id: 'a9', ring_order: 2 }),
    );
  });

  it('atualizar participante limita ordem e atraso ao maximo permitido', async () => {
    mocks.from.mockImplementation((t: string) =>
      t === 'ring_group_members' ? members : t === 'agents' ? agents : groups,
    );
    members.update.mockReturnValue({ eq: vi.fn(() => Promise.resolve({ error: null })) });
    const { result } = renderHook(() => useRingGroups(), { wrapper });
    await waitFor(() => expect(result.current.members).toHaveLength(3));

    await act(async () => {
      await result.current.updateMember.mutateAsync({
        id: 'm1',
        patch: { ring_order: 5000, delay_seconds: 9999 },
      });
    });

    expect(members.update).toHaveBeenCalledWith({ ring_order: 999, delay_seconds: 300 });
  });

  it('atualizar participante sem campos nao chama o banco', async () => {
    const { result } = renderHook(() => useRingGroups(), { wrapper });
    await waitFor(() => expect(result.current.members).toHaveLength(3));

    await act(async () => {
      await result.current.updateMember.mutateAsync({ id: 'm1', patch: {} });
    });

    expect(members.update).not.toHaveBeenCalled();
  });

  it('remover participante apaga pelo id', async () => {
    const { result } = renderHook(() => useRingGroups(), { wrapper });
    await waitFor(() => expect(result.current.members).toHaveLength(3));

    await act(async () => {
      await result.current.removeMember.mutateAsync('m1');
    });

    expect(members.delete).toHaveBeenCalled();
    expect(members.eq).toHaveBeenCalledWith('id', 'm1');
  });
});