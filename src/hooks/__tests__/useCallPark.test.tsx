import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  rpc: vi.fn(),
  getUser: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: mocks.from, rpc: mocks.rpc, auth: { getUser: mocks.getUser } },
}));

vi.mock('sonner', () => ({
  toast: { success: mocks.success, error: mocks.error, info: mocks.info },
}));

vi.mock('@/lib/logger', () => ({
  logger: { create: () => ({ warn: vi.fn(), info: vi.fn(), error: vi.fn() }) },
}));

import { useCallPark } from '../useCallPark';

const ORBIT = {
  id: 'o1', name: 'Recepcao', slot_start: 10, slot_end: 12, is_active: true,
  park_timeout_seconds: 120, timeout_action: 'return_to_queue',
  created_at: '', updated_at: '',
};

const PARKED = {
  id: 'p1', orbit_id: 'o1', slot_number: 10, call_session_id: null,
  contact_phone: '1199', contact_name: 'Cliente', parked_by: 'u1', parked_by_name: 'Ana',
  retrieved_by: null, retrieved_by_name: null, status: 'parked',
  parked_at: new Date().toISOString(), expires_at: new Date(Date.now() + 60_000).toISOString(),
  retrieved_at: null, notes: null,
};

const builder = (final: { data?: unknown; error?: unknown }) => {
  const b: Record<string, unknown> = {};
  for (const m of ['select', 'order', 'eq', 'insert', 'update', 'delete', 'limit']) {
    b[m] = (...args: unknown[]) => {
      (b.__calls as unknown[]).push([m, args]);
      return b;
    };
  }
  b.__calls = [];
  b.then = (resolve: (v: unknown) => unknown) => Promise.resolve(final).then(resolve);
  return b;
};

const wrapper = ({ children }: { children: ReactNode }) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
};

let tabelas: Record<string, { data?: unknown; error?: unknown }>;

describe('useCallPark', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    tabelas = {
      call_park_orbits: { data: [ORBIT], error: null },
      parked_calls: { data: [PARKED], error: null },
    };
    mocks.from.mockImplementation((t: string) => builder(tabelas[t] ?? { data: [], error: null }));
    mocks.getUser.mockResolvedValue({
      data: { user: { id: 'u1', email: 'ana@promo.com', user_metadata: { full_name: 'Ana' } } },
      error: null,
    });
  });

  it('carrega orbitas e chamadas estacionadas', async () => {
    const { result } = renderHook(() => useCallPark(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.orbits).toHaveLength(1);
    expect(result.current.parkedCalls).toHaveLength(1);
    expect(result.current.isError).toBe(false);
  });

  it('agrupa as estacionadas por orbita', async () => {
    const { result } = renderHook(() => useCallPark(), { wrapper });
    await waitFor(() => expect(result.current.parkedCalls).toHaveLength(1));

    expect(result.current.parkedByOrbit.get('o1')).toHaveLength(1);
  });

  it('nextFreeSlot pula a vaga ocupada e devolve null para orbita inexistente', async () => {
    const { result } = renderHook(() => useCallPark(), { wrapper });
    await waitFor(() => expect(result.current.parkedCalls).toHaveLength(1));

    expect(result.current.nextFreeSlot('o1')).toBe(11);
    expect(result.current.nextFreeSlot('nao-existe')).toBeNull();
  });

  it('recusa estacionar em orbita desativada sem chamar o banco', async () => {
    tabelas.call_park_orbits = { data: [{ ...ORBIT, is_active: false }], error: null };

    const { result } = renderHook(() => useCallPark(), { wrapper });
    await waitFor(() => expect(result.current.orbits).toHaveLength(1));

    await expect(
      result.current.parkCall.mutateAsync({ orbitId: 'o1', slotNumber: 10 }),
    ).rejects.toThrow(/desativada/);
    await waitFor(() => expect(mocks.error).toHaveBeenCalled());
  });

  it('recusa estacionar sem sessao autenticada', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });

    const { result } = renderHook(() => useCallPark(), { wrapper });
    await waitFor(() => expect(result.current.orbits).toHaveLength(1));

    await expect(
      result.current.parkCall.mutateAsync({ orbitId: 'o1', slotNumber: 10 }),
    ).rejects.toThrow(/Sess.o expirada/);
  });

  it('estaciona numa vaga livre usando o apelido do usuario e calcula a expiracao', async () => {
    const { result } = renderHook(() => useCallPark(), { wrapper });
    await waitFor(() => expect(result.current.orbits).toHaveLength(1));

    await result.current.parkCall.mutateAsync({ orbitId: 'o1', slotNumber: 11 });

    const chamada = mocks.from.mock.results
      .map((r, i) => ({ tabela: mocks.from.mock.calls[i][0], b: r.value as { __calls: unknown[] } }))
      .find(({ tabela, b }) => tabela === 'parked_calls' && (b.__calls as [string, unknown[]][]).some(([m]) => m === 'insert'));
    const insert = (chamada!.b.__calls as [string, unknown[]][]).find(([m]) => m === 'insert')!;
    const payload = insert[1][0] as Record<string, unknown>;

    expect(payload).toMatchObject({
      orbit_id: 'o1', slot_number: 11, parked_by: 'u1', parked_by_name: 'Ana', status: 'parked',
    });
    expect(Date.parse(String(payload.expires_at))).toBeGreaterThan(Date.now() + 100_000);
    await waitFor(() => expect(mocks.success).toHaveBeenCalled());
  });

  it('avisa quando a chamada ja foi retirada por outro agente (corrida)', async () => {
    tabelas.parked_calls = { data: [], error: null };

    const { result } = renderHook(() => useCallPark(), { wrapper });
    await waitFor(() => expect(result.current.parkedCalls).toHaveLength(0));

    await expect(result.current.retrieveCall.mutateAsync('p1')).rejects.toThrow(/j. foi retirada/);
  });

  it('expira vencidas e informa a quantidade liberada', async () => {
    mocks.rpc.mockResolvedValue({ data: 2, error: null });

    const { result } = renderHook(() => useCallPark(), { wrapper });
    await waitFor(() => expect(result.current.orbits).toHaveLength(1));

    await result.current.expireOverdue.mutateAsync();

    expect(mocks.rpc).toHaveBeenCalledWith('expire_parked_calls');
    await waitFor(() => expect(mocks.info).toHaveBeenCalledWith('2 chamada(s) expirada(s) liberada(s).'));
  });

  it('nao polui a tela quando nenhuma chamada venceu', async () => {
    mocks.rpc.mockResolvedValue({ data: 0, error: null });

    const { result } = renderHook(() => useCallPark(), { wrapper });
    await waitFor(() => expect(result.current.orbits).toHaveLength(1));

    await result.current.expireOverdue.mutateAsync();

    expect(mocks.info).not.toHaveBeenCalled();
  });
});