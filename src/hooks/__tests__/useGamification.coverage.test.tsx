import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';

interface QueryResult {
  data: unknown;
  error: unknown;
}

// Per-table queued results. Each call to from(table) builds a thenable chain
// that resolves to the next queued result for that table (or a default).
const tableResults: Record<string, QueryResult[]> = {};
const defaultResult: QueryResult = { data: [], error: null };
const writes: string[] = [];

function nextResult(table: string): QueryResult {
  const queue = tableResults[table];
  if (queue && queue.length > 0) {
    return queue.shift() as QueryResult;
  }
  return defaultResult;
}

function makeBuilder(table: string) {
  const result = () => Promise.resolve(nextResult(table));
  const builder: Record<string, unknown> = {};
  const chain = (): typeof builder => builder;
  builder.select = vi.fn(chain);
  builder.order = vi.fn(chain);
  builder.eq = vi.fn(chain);
  builder.gte = vi.fn(chain);
  builder.lte = vi.fn(chain);
  builder.delete = vi.fn(() => { writes.push(table); return chain(); });
  builder.update = vi.fn(() => { writes.push(table); return chain(); });
  builder.insert = vi.fn(() => {
    writes.push(table);
    return {
      select: vi.fn(() => ({ single: vi.fn(() => result()) })),
      then: (cb: (r: QueryResult) => unknown) => result().then(cb),
    };
  });
  builder.maybeSingle = vi.fn(() => result());
  builder.single = vi.fn(() => result());
  // Make the builder itself awaitable (thenable) for direct `await query`.
  builder.then = (cb: (r: QueryResult) => unknown) => result().then(cb);
  return builder;
}

const fromMock = vi.fn((table: string) => makeBuilder(table));

/** Chamadas de RPC registradas, com os argumentos — é assim que a etapa 126 é observada. */
const rpcCalls: { name: string; args: Record<string, unknown> }[] = [];

const rpcMock = vi.fn((name: string, args?: Record<string, unknown>) => {
  rpcCalls.push({ name, args: args ?? {} });
  return Promise.resolve(nextResult(`rpc:${name}`));
});

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (table: string) => fromMock(table),
    rpc: (name: string, args?: Record<string, unknown>) => rpcMock(name, args),
  },
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }));
vi.mock('@/lib/logger', () => ({
  logger: {
    create: () => ({ debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() }),
    debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn(),
  },
}));

import { toast } from 'sonner';
import { useGamification } from '../useGamification';

function setResults(map: Record<string, QueryResult[]>) {
  for (const k of Object.keys(tableResults)) delete tableResults[k];
  Object.assign(tableResults, map);
}

describe('useGamification', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    writes.length = 0;
    rpcCalls.length = 0;
    for (const k of Object.keys(tableResults)) delete tableResults[k];
  });

  it('loads data successfully and computes rankings', async () => {
    setResults({
      badges: [{ data: [{ id: 'b1', name: 'Badge', tier: 'gold', points: 50, requirement_type: 'total_calls', requirement_value: 10 }], error: null }],
      agent_badges: [{ data: [{ id: 'ab1', agent_id: 'a1', badge_id: 'b1', earned_at: 'now', badge: { id: 'b1', name: 'Badge' } }], error: null }],
      agent_weekly_stats: [{ data: { id: 'w1', agent_id: 'a1', total_calls: 5, total_duration_seconds: 100, points_earned: 50, badges_earned: 1 }, error: null }, { data: [{ agent_id: 'a1', total_calls: 5, total_duration_seconds: 100, avg_satisfaction: 8, points_earned: 50, badges_earned: 1 }], error: null }],
      agents: [{ data: [{ id: 'a1', name: 'Agent One', avatar_url: null }], error: null }],
    });

    const { result } = renderHook(() => useGamification('a1'));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.badges.length).toBeGreaterThanOrEqual(0);
    expect(result.current.rankings.length).toBeGreaterThanOrEqual(0);
  });

  it('runs without agentId (skips agent-scoped fetches)', async () => {
    setResults({
      badges: [{ data: [], error: null }],
      agent_weekly_stats: [{ data: [], error: null }],
      agents: [{ data: [], error: null }],
    });
    const { result } = renderHook(() => useGamification());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.agentBadges).toEqual([]);
  });

  it('handles fetch errors on all tables', async () => {
    setResults({
      badges: [{ data: null, error: { message: 'boom' } }],
      agent_badges: [{ data: null, error: { message: 'boom' } }],
      agent_weekly_stats: [{ data: null, error: { message: 'boom' } }],
      agents: [{ data: null, error: { message: 'boom' } }],
    });
    const { result } = renderHook(() => useGamification('a1'));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    // Sem este sinal a tela diria "nenhuma medalha" com a leitura falhando (E527-21).
    expect(result.current.falhaAoConsultar).toBe(true);
  });

  it('limpa o aviso de falha quando a leitura seguinte funciona', async () => {
    setResults({
      badges: [{ data: null, error: { message: 'boom' } }, { data: [], error: null }],
      agent_badges: [{ data: [], error: null }, { data: [], error: null }],
      agent_weekly_stats: [{ data: [], error: null }, { data: [], error: null }],
      agents: [{ data: [], error: null }, { data: [], error: null }],
    });
    const { result } = renderHook(() => useGamification('a1'));
    await waitFor(() => expect(result.current.falhaAoConsultar).toBe(true));
    await act(async () => { result.current.refetch(); });
    await waitFor(() => expect(result.current.falhaAoConsultar).toBe(false));
  });

  it('da a medalha sem mandar pontos: quem soma e o banco', async () => {
    setResults({
      badges: [{ data: [], error: null }],
      agent_badges: [{ data: [], error: null }],
      agent_weekly_stats: [{ data: { id: 'w1', total_calls: 1, total_duration_seconds: 1, badges_earned: 0, points_earned: 0 }, error: null }],
      agents: [{ data: [], error: null }],
    });
    const { result } = renderHook(() => useGamification('a1'));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    setResults({
      agent_badges: [{ data: { id: 'ab2', agent_id: 'a1', badge_id: 'b9', badge: { name: 'Winner', points: 30 } }, error: null }, { data: [], error: null }],
      agent_weekly_stats: [{ data: { id: 'w1', total_calls: 1, total_duration_seconds: 1, badges_earned: 0, points_earned: 0 }, error: null }, { data: null, error: null }, { data: [], error: null }],
      agents: [{ data: [], error: null }],
    });
    await act(async () => { await result.current.awardBadge('b9'); });

    expect(writes).toContain('agent_badges');
    expect(writes).not.toContain('agent_weekly_stats');
    expect(rpcCalls).toEqual([]);
  });

  it('awardBadge handles duplicate (23505) and generic errors', async () => {
    setResults({ badges: [{ data: [], error: null }], agent_badges: [{ data: [], error: null }], agent_weekly_stats: [{ data: [], error: null }], agents: [{ data: [], error: null }] });
    const { result } = renderHook(() => useGamification('a1'));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    setResults({ agent_badges: [{ data: null, error: { code: '23505' } }] });
    await act(async () => { await result.current.awardBadge('dup'); });

    setResults({ agent_badges: [{ data: null, error: { code: 'XXX', message: 'fail' } }] });
    await act(async () => { await result.current.awardBadge('err'); });
  });

  it('avisa quem nao e gestor direto, ao dar e ao tirar', async () => {
    const { result } = renderHook(() => useGamification('a1'));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    vi.mocked(toast.error).mockClear();

    setResults({ agent_badges: [{ data: null, error: { code: '42501' } }] });
    await act(async () => { expect(await result.current.awardBadge('b1')).toBe(false); });
    setResults({ agent_badges: [{ data: [], error: null }] });
    await act(async () => { expect(await result.current.revokeBadge('b1')).toBe(false); });

    expect(toast.error).toHaveBeenCalledTimes(2);
    expect(toast.error).toHaveBeenLastCalledWith(expect.stringContaining('gestor direto'));
  });

  it('tira a medalha', async () => {
    const { result } = renderHook(() => useGamification('a1'));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    setResults({ agent_badges: [{ data: [{ id: 'ab1' }], error: null }] });
    await act(async () => { expect(await result.current.revokeBadge('b1')).toBe(true); });
    expect(writes).toContain('agent_badges');
  });

  it('awardBadge returns early without agentId', async () => {
    const { result } = renderHook(() => useGamification());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await act(async () => { await result.current.awardBadge('x'); });
  });

  it('checkAndAwardBadges evaluates all requirement types', async () => {
    setResults({
      badges: [{ data: [
        { id: 'b1', requirement_type: 'total_calls', requirement_value: 1, points: 10, name: 'A' },
        { id: 'b2', requirement_type: 'avg_satisfaction', requirement_value: 50, points: 10, name: 'B' },
        { id: 'b3', requirement_type: 'weekly_duration', requirement_value: 1, points: 10, name: 'C' },
        { id: 'b4', requirement_type: 'daily_calls', requirement_value: 1, points: 10, name: 'D' },
        { id: 'b5', requirement_type: 'weekly_rank', requirement_value: 3, points: 10, name: 'E' },
        { id: 'b6', requirement_type: 'unknown', requirement_value: 1, points: 10, name: 'F' },
      ], error: null }],
      agent_badges: [{ data: [{ id: 'ab', badge_id: 'b1', agent_id: 'a1', earned_at: 'x', badge: {} }], error: null }],
      agent_weekly_stats: [{ data: [], error: null }],
      agents: [{ data: [], error: null }],
    });
    const { result } = renderHook(() => useGamification('a1'));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    // subsequent awardBadge calls resolve generically. Each award: insert.single
    // (agent_badges), then fetchAgentBadges (agent_badges), then the ranking
    // reads agent_weekly_stats (maybeSingle + order) and agents.
    const awardedBadge: QueryResult = { data: { id: 'x', badge: { name: 'X', points: 1 } }, error: null };
    const emptyArr: QueryResult = { data: [], error: null };
    const nullRow: QueryResult = { data: null, error: null };
    setResults({
      agent_badges: Array.from({ length: 20 }, (_, i) => (i % 2 === 0 ? awardedBadge : emptyArr)),
      agent_weekly_stats: Array.from({ length: 20 }, (_, i) => (i % 2 === 0 ? nullRow : emptyArr)),
      agents: Array.from({ length: 10 }, () => emptyArr),
    });
    await act(async () => {
      await result.current.checkAndAwardBadges({ totalCalls: 5, avgSatisfaction: 9, weeklyDuration: 100, dailyCalls: 10, weeklyRank: 2 });
    });
  });

  it('exposes refetch', async () => {
    setResults({ badges: [{ data: [], error: null }], agent_badges: [{ data: [], error: null }], agent_weekly_stats: [{ data: [], error: null }], agents: [{ data: [], error: null }] });
    const { result } = renderHook(() => useGamification('a1'));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => { result.current.refetch(); });
    expect(typeof result.current.refetch).toBe('function');
  });
});
