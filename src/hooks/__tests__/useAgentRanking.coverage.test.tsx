import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useAgentRanking } from '../useAgentRanking';

interface TableResult {
  data: unknown;
  error: unknown;
}

// Per-table result registry keyed by table name. Plain awaits use `list`
// results; .single()/.maybeSingle() use `single` results.
const tableResults: Record<string, TableResult> = {};
const singleResults: Record<string, TableResult> = {};
// Escritas registradas, para provar em qual tabela o hook gravou.
const inserts: Array<{ table: string; payload: unknown }> = [];
// Filtros de origem lidos, para provar que as ligações antigas ficam fora.
const orFilters: Array<{ table: string; expr: string }> = [];
function setTable(name: string, data: unknown, error: unknown = null) {
  tableResults[name] = { data, error };
}
function setSingle(name: string, data: unknown, error: unknown = null) {
  singleResults[name] = { data, error };
}

// Builds a chainable query object whose terminal awaits resolve to the
// registered result for the table.
function makeBuilder(table: string) {
  const listResult = (): TableResult => tableResults[table] ?? { data: null, error: null };
  const singleResult = (): TableResult => {
    if (singleResults[table]) return singleResults[table];
    const r = listResult();
    const d = Array.isArray(r.data) ? (r.data[0] ?? null) : r.data;
    return { data: d, error: r.error };
  };

  const builder: Record<string, unknown> = {};
  const chain = ['select', 'eq', 'order', 'gte', 'lt', 'in', 'limit', 'insert', 'update', 'delete', 'upsert'];
  for (const m of chain) {
    builder[m] = vi.fn(() => builder);
  }
  // `.or()` marca a origem lida; sem ele o teste não sabe se a tela filtrou as antigas.
  builder.or = vi.fn((expr: string) => {
    orFilters.push({ table, expr });
    return builder;
  });
  builder.maybeSingle = vi.fn(() => Promise.resolve(singleResult()));
  builder.single = vi.fn(() => Promise.resolve(singleResult()));
  builder.insert = vi.fn((payload: unknown) => {
    inserts.push({ table, payload });
    return builder;
  });
  // Make the builder itself awaitable (terminal without single)
  builder.then = (resolve: (v: TableResult) => unknown) => resolve(listResult());
  return builder;
}

const fromMock = vi.fn((table: string) => makeBuilder(table));
const getUserMock = vi.fn(
  (): Promise<{ data: { user: { id: string } | null }; error: unknown }> =>
    Promise.resolve({ data: { user: { id: 'user-1' } }, error: null }),
);

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (...a: unknown[]) => fromMock(...(a as [string])),
    auth: { getUser: () => getUserMock() },
  },
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

vi.mock('@/lib/logger', () => {
  const shape = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
  return { logger: { ...shape, create: () => shape } };
});

import { toast } from 'sonner';
import { logger } from '@/lib/logger';

describe('useAgentRanking (coverage)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    inserts.length = 0;
    orFilters.length = 0;
    getUserMock.mockImplementation(() => Promise.resolve({ data: { user: { id: 'user-1' } }, error: null }));
    for (const k of Object.keys(tableResults)) delete tableResults[k];
    for (const k of Object.keys(singleResults)) delete singleResults[k];
    // Sensible defaults so the mount-time fetches succeed
    setTable('call_sessions', [
      { agent_name: 'Alice', duration_seconds: 120, status: 'completed', id: 's1', created_at: new Date().toISOString() },
      { agent_name: 'Bob', duration_seconds: 60, status: 'missed', id: 's2', created_at: new Date().toISOString() },
    ]);
    setTable('call_summaries', [
      { call_session_id: 's1', customer_satisfaction: 9, agent_performance_score: 8 },
    ]);
    setTable('agent_goals', [
      { agent_name: 'Alice', calls_target: 1, satisfaction_target: 1, performance_target: 1 },
    ]);
    setTable('call_alerts', null);
    setTable('call_analyses', null);
  });

  it('exposes the read error instead of an empty ranking', async () => {
    setTable('call_summaries', null, { message: 'permission denied' });
    const { result } = renderHook(() => useAgentRanking());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toBe('permission denied');
    expect(result.current.agents).toEqual([]);
  });

  it('clears the ranking error after the next successful read', async () => {
    setTable('call_summaries', null, { message: 'permission denied' });
    const { result } = renderHook(() => useAgentRanking());
    await waitFor(() => expect(result.current.error).toBe('permission denied'));

    setTable('call_summaries', [{ call_session_id: 's1', customer_satisfaction: 9, agent_performance_score: 8 }]);
    await act(async () => { result.current.setPeriod('week'); });
    await waitFor(() => expect(result.current.error).toBeNull());
    expect(result.current.agents.length).toBeGreaterThan(0);
  });

  it('fetches agent stats on mount and exposes data', async () => {
    const { result } = renderHook(() => useAgentRanking());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.agents.length).toBeGreaterThan(0);
    expect(result.current.performanceData.length).toBeGreaterThan(0);
  });

  it('deixa as ligações antigas fora do ranking', async () => {
    const { result } = renderHook(() => useAgentRanking());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    const filtro = orFilters.filter((f) => f.table === 'call_sessions');
    expect(filtro.length).toBeGreaterThan(0);
    expect(filtro.every((f) => f.expr.includes('origem_sistema.neq.bitrix'))).toBe(true);
  });

  it('getGoalsForAgent returns saved goals and default fallback', async () => {
    const { result } = renderHook(() => useAgentRanking());
    await waitFor(() => expect(result.current.agents.length).toBeGreaterThan(0));
    const known = result.current.getGoalsForAgent('Alice');
    expect(known.calls_target).toBe(1);
    const unknown = result.current.getGoalsForAgent('Nobody');
    expect(unknown.calls_target).toBe(50);
  });

  it('checkGoalAchievements fires success toast when goals met', async () => {
    const { result } = renderHook(() => useAgentRanking());
    await waitFor(() => expect(result.current.agents.length).toBeGreaterThan(0));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });

  it('grava a meta atingida como notificação do usuário logado, não como alerta de chamada', async () => {
    const { result } = renderHook(() => useAgentRanking());
    await waitFor(() => expect(result.current.agents.length).toBeGreaterThan(0));
    await waitFor(() => expect(inserts.some((i) => i.table === 'notifications')).toBe(true));

    const found = inserts.find((i) => i.table === 'notifications') as
      | { payload: Record<string, unknown> }
      | undefined;
    expect(found?.payload.user_id).toBe('user-1');
    expect(found?.payload.category).toBe('gamification');
    expect(found?.payload.type).toBe('success');
    expect(found?.payload.source_type).toBe('agent_ranking');
    expect(found?.payload.source_id).toBe('Alice');
    expect(found?.payload.action_url).toBe('/ranking');
    // Antes a FK de call_alerts.call_session_id obrigava a escolher uma chamada qualquer.
    expect(inserts.some((i) => i.table === 'call_alerts')).toBe(false);
    expect(inserts.some((i) => i.table === 'call_sessions')).toBe(false);
  });

  it('avisa quando a notificação da meta não foi gravada', async () => {
    setTable('notifications', null, { message: 'permission denied' });
    const { result } = renderHook(() => useAgentRanking());
    await waitFor(() => expect(result.current.agents.length).toBeGreaterThan(0));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Meta atingida, mas a notificação não foi registrada'),
    );
    expect(logger.error).toHaveBeenCalledWith('Error creating goals notification:', { message: 'permission denied' });
  });

  it('sem usuário logado não grava a meta e registra o motivo', async () => {
    getUserMock.mockImplementation(() => Promise.resolve({ data: { user: null }, error: null }));
    const { result } = renderHook(() => useAgentRanking());
    await waitFor(() => expect(result.current.agents.length).toBeGreaterThan(0));
    await waitFor(() => expect(logger.error).toHaveBeenCalledWith('Error resolving user for goals notification:', null));
    expect(inserts.some((i) => i.table === 'notifications')).toBe(false);
  });

  it('changes sortBy across all branches', async () => {
    const { result } = renderHook(() => useAgentRanking());
    await waitFor(() => expect(result.current.agents.length).toBeGreaterThan(0));
    for (const s of ['calls', 'satisfaction', 'performance', 'score']) {
      act(() => result.current.setSortBy(s));
      await waitFor(() => expect(result.current.sortBy).toBe(s));
    }
  });

  it('changes period to hit gte branch (today/week/month)', async () => {
    const { result } = renderHook(() => useAgentRanking());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    for (const p of ['today', 'week', 'month', 'all']) {
      act(() => result.current.setPeriod(p));
      await waitFor(() => expect(result.current.period).toBe(p));
    }
  });

  it('saveGoals does nothing without editingGoals, then saves successfully', async () => {
    const { result } = renderHook(() => useAgentRanking());
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => { await result.current.saveGoals(); });
    expect(toast.success).not.toHaveBeenCalledWith('Metas salvas', expect.anything());

    act(() => result.current.setEditingGoals({
      agent_name: 'Alice', calls_target: 10, satisfaction_target: 5, performance_target: 5,
    }));
    await waitFor(() => expect(result.current.editingGoals).not.toBeNull());

    await act(async () => { await result.current.saveGoals(); });
    expect(toast.success).toHaveBeenCalledWith('Metas salvas', {
      description: 'Alice: 10 chamadas, nota 5, performance 5',
    });
    await waitFor(() => expect(result.current.goalsDialogOpen).toBe(false));
  });

  it('saveGoals handles error from upsert', async () => {
    const { result } = renderHook(() => useAgentRanking());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => result.current.setEditingGoals({
      agent_name: 'Alice', calls_target: 10, satisfaction_target: 5, performance_target: 5,
    }));
    await waitFor(() => expect(result.current.editingGoals).not.toBeNull());
    setTable('agent_goals', null, { message: 'fail' });
    await act(async () => { await result.current.saveGoals(); });
    expect(toast.error).toHaveBeenCalledWith('Erro ao salvar metas');

    setTable('agent_goals', null, { code: '42501', message: 'new row violates row-level security policy' });
    await act(async () => { await result.current.saveGoals(); });
    expect(toast.error).toHaveBeenLastCalledWith('Só o gestor direto ou o administrador muda a meta desta pessoa');
    expect(result.current.editingGoals).not.toBeNull();
  });

  it('fetchAgentStats handles sessions error', async () => {
    setTable('call_sessions', null, { message: 'boom' });
    const { result } = renderHook(() => useAgentRanking());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(toast.error).toHaveBeenCalledWith('Erro ao carregar dados dos agentes');
  });

  it('createTestData inserts rows and toasts success', async () => {
    const rnd = vi.spyOn(Math, 'random').mockReturnValue(0.5);
    setSingle('call_sessions', { id: 'new-session' });
    const { result } = renderHook(() => useAgentRanking());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await act(async () => { await result.current.createTestData(); });
    expect(toast.success).toHaveBeenCalledWith('Dados de teste criados');
    rnd.mockRestore();
  });

  it('createTestData handles session insert error (continue branch)', async () => {
    const rnd = vi.spyOn(Math, 'random').mockReturnValue(0.5);
    setSingle('call_sessions', null, { message: 'insert failed' });
    const { result } = renderHook(() => useAgentRanking());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await act(async () => { await result.current.createTestData(); });
    rnd.mockRestore();
  });
});
