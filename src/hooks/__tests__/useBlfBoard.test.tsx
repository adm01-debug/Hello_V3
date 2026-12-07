import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: mocks.from,
    channel: vi.fn(() => {
      const ch: Record<string, unknown> = {};
      ch.on = () => ch;
      ch.subscribe = () => ch;
      return ch;
    }),
    removeChannel: vi.fn(),
  },
}));

vi.mock('@/hooks/usePageVisibility', () => ({ usePageVisibility: () => true }));

import { useBlfBoard } from '../useBlfBoard';

const rows = {
  agents: [
    { id: 'a1', name: 'Ana', extension: '1001', status: 'available', department: 'SAC', avatar_url: null },
    { id: 'a2', name: 'Bruno', extension: '1002', status: 'busy', department: 'SAC', avatar_url: null },
  ],
  call_sessions: [
    {
      id: 's1', agent_name: 'Bruno', caller_name: 'Cliente X', caller_phone: '1199',
      status: 'active', direction: 'inbound', started_at: new Date().toISOString(),
    },
  ],
  parked_calls: [
    { id: 'p1', slot_number: 1, contact_name: 'Cliente Y', contact_phone: '1188', parked_at: new Date().toISOString(), status: 'parked', parked_by_name: 'Ana' },
  ],
};

const tableResult = (tabela: string, erro: unknown = null) => {
  const builder: Record<string, unknown> = {};
  builder.select = () => builder;
  builder.in = () => builder;
  builder.eq = () => Promise.resolve({ data: (rows as Record<string, unknown[]>)[tabela] ?? [], error: erro });
  builder.then = (resolve: (v: unknown) => unknown) =>
    Promise.resolve({ data: (rows as Record<string, unknown[]>)[tabela] ?? [], error: erro }).then(resolve);
  return builder;
};

const wrapper = ({ children }: { children: ReactNode }) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
};

describe('useBlfBoard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.from.mockImplementation((t: string) => tableResult(t));
  });

  it('monta o mural com agentes, sessao ativa e chamada estacionada', async () => {
    const { result } = renderHook(() => useBlfBoard(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.isError).toBe(false);
    expect(result.current.lamps.length).toBeGreaterThanOrEqual(2);
    expect(result.current.summary).toBeDefined();
  });

  it('filtra pelo termo de busca sem perder o total do resumo', async () => {
    const { result } = renderHook(() => useBlfBoard(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    const total = result.current.lamps.length;
    act(() => result.current.setSearch('Ana'));

    await waitFor(() => expect(result.current.search).toBe('Ana'));
    expect(result.current.lamps.length).toBeLessThanOrEqual(total);
    expect(result.current.lamps.every((l) => /ana/i.test(JSON.stringify(l)))).toBe(true);
  });

  it('propaga o erro do banco em vez de mostrar mural vazio como sucesso', async () => {
    mocks.from.mockImplementation((t: string) =>
      t === 'agents' ? tableResult(t, { message: 'sem permissao' }) : tableResult(t),
    );

    const { result } = renderHook(() => useBlfBoard(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.lamps).toEqual([]);
  });

  it('falha em parked_calls nao derruba o mural (estacionadas sao opcionais)', async () => {
    mocks.from.mockImplementation((t: string) =>
      t === 'parked_calls' ? tableResult(t, { message: 'sem permissao' }) : tableResult(t),
    );

    const { result } = renderHook(() => useBlfBoard(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isError).toBe(false);
    expect(result.current.lamps.length).toBeGreaterThan(0);
  });
});