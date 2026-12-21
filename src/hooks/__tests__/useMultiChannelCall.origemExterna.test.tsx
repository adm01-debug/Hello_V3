import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const registerCallMock = vi.fn();
const finishCallMock = vi.fn();

vi.mock('../useBitrix', () => ({
  useBitrix: () => ({ registerCall: registerCallMock, finishCall: finishCallMock }),
}));

interface Chain {
  select: () => Chain; single: () => Chain; order: () => Chain; eq: () => Chain;
  limit: () => Chain; is: () => Chain; in: () => Chain; maybeSingle: () => Chain;
  then: (resolve: (v: unknown) => void) => void;
}

/** Todo insert em call_sessions, na ordem: o de atendimento e o de fallback. */
const insertsCallSessions: Array<Record<string, unknown>> = [];

const makeChain = (result: { data: unknown; error: unknown }): Chain => {
  const c: Record<string, unknown> = {};
  ['select', 'single', 'order', 'eq', 'limit', 'is', 'in', 'maybeSingle'].forEach((m) => {
    c[m] = vi.fn(() => c);
  });
  c.then = (resolve: (v: unknown) => void) => resolve(result);
  return c as unknown as Chain;
};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn((tabela: string) => ({
      select: vi.fn(() => makeChain({ data: null, error: null })),
      insert: vi.fn((valores: Record<string, unknown>) => {
        if (tabela === 'call_sessions') insertsCallSessions.push(valores);
        return makeChain({
          data: {
            id: 'sess-1',
            caller_name: 'Alice',
            caller_phone: '11999998888',
            agent_name: 'Agente Teste',
            started_at: new Date().toISOString(),
            status: 'active',
          },
          error: null,
        });
      }),
      update: vi.fn(() => makeChain({ data: null, error: null })),
      delete: vi.fn(() => makeChain({ data: null, error: null })),
    })),
    rpc: vi.fn().mockResolvedValue({ data: [], error: null }),
    functions: { invoke: vi.fn().mockResolvedValue({ data: null, error: null }) },
    channel: vi.fn(() => ({ on: vi.fn().mockReturnThis(), subscribe: vi.fn().mockReturnThis() })),
    removeChannel: vi.fn(),
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'u1' } }, error: null }) },
  },
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }));

vi.mock('@/contexts/AuthContext', () => ({
  useAuthContext: () => ({
    user: { id: 'u1' },
    profile: { id: 'u1', full_name: 'Agente Teste', role: 'agent' as const },
    loading: false,
  }),
}));

import { useMultiChannelCall } from '../useMultiChannelCall';

describe('Fase A4 - a origem do deep link chega em call_sessions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    insertsCallSessions.length = 0;
    registerCallMock.mockResolvedValue({ CALL_ID: 987 });
    finishCallMock.mockResolvedValue({ ok: true });
  });

  it('grava origem_sistema e origem_ref quando a ligacao veio de outro sistema', async () => {
    const { result } = renderHook(() => useMultiChannelCall());

    let id = '';
    await act(async () => {
      id = (await result.current.initiateCall('sip', '11999998888', undefined, {
        origemExterna: { sistema: 'singu', ref: 'c0ffee00-0000-4000-8000-000000000001' },
      }))!.id;
    });

    expect(result.current.activeCalls.find((c) => c.id === id)?.origemSistema).toBe('singu');

    await act(async () => {
      result.current.updateCallStatus('active', id);
    });

    await vi.waitFor(() => expect(insertsCallSessions.length).toBeGreaterThan(0));
    expect(insertsCallSessions[0]).toMatchObject({
      caller_phone: '11999998888',
      status: 'active',
      origem_sistema: 'singu',
      origem_ref: 'c0ffee00-0000-4000-8000-000000000001',
    });
  });

  it('deixa a origem nula na discagem feita direto no Hello', async () => {
    const { result } = renderHook(() => useMultiChannelCall());

    let id = '';
    await act(async () => {
      id = (await result.current.initiateCall('sip', '11777776666'))!.id;
    });
    await act(async () => {
      result.current.updateCallStatus('active', id);
    });

    await vi.waitFor(() => expect(insertsCallSessions.length).toBeGreaterThan(0));
    expect(insertsCallSessions[0]).toMatchObject({ origem_sistema: null, origem_ref: null });
  });

  it('mantem a origem na ligacao que ninguem atendeu (insert de fallback)', async () => {
    const { result } = renderHook(() => useMultiChannelCall());

    let id = '';
    await act(async () => {
      id = (await result.current.initiateCall('sip', '11555554444', undefined, {
        origemExterna: { sistema: 'supply', ref: 'OS-4412' },
      }))!.id;
    });

    // Nunca passa por 'active': o caminho que grava e o fallback de closeCallSessionInDb.
    await act(async () => {
      result.current.endCall(id);
    });

    await vi.waitFor(() => expect(insertsCallSessions.length).toBeGreaterThan(0));
    expect(insertsCallSessions[insertsCallSessions.length - 1]).toMatchObject({
      caller_phone: '11555554444',
      origem_sistema: 'supply',
      origem_ref: 'OS-4412',
    });
  });

  it('grava como recebida a ligacao que entrou e ninguem atendeu', async () => {
    const { result } = renderHook(() => useMultiChannelCall());

    let id = '';
    await act(async () => {
      id = (await result.current.initiateCall('sip', '11944443333', undefined, {
        skipComplianceCheck: true, direction: 'inbound',
      }))!.id;
    });
    await act(async () => {
      result.current.updateCallStatus('ringing', id);
    });
    await act(async () => {
      result.current.endCall(id);
    });

    await vi.waitFor(() => expect(insertsCallSessions.length).toBeGreaterThan(0));
    expect(insertsCallSessions[insertsCallSessions.length - 1]).toMatchObject({
      caller_phone: '11944443333',
      direction: 'inbound',
      status: 'missed',
    });
  });
});
