import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { useAgentFinancialLeaderboard, agentLeaderboardToCSV } from '../useAgentFinancialLeaderboard';

const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));

vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: mocks.rpc } }));

const wrapper = () => {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0, refetchOnWindowFocus: false } },
  });
  return ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: qc }, children);
};

const ROW = {
  agent_name: 'Ana Souza',
  total_calls: 40,
  total_seconds: 3600,
  estimated_cost_cents: 500,
  revenue_cents: 12000,
  deals_won: 4,
  profit_cents: 11500,
  cac_cents: 125,
  roi_percent: 2300,
};

describe('useAgentFinancialLeaderboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rpc.mockResolvedValue({ data: [ROW], error: null });
  });

  it('consulta a funcao com a janela padrao de 30 dias', async () => {
    const { result } = renderHook(() => useAgentFinancialLeaderboard(), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.data).toEqual([ROW]));
    expect(mocks.rpc).toHaveBeenCalledWith('get_agent_financial_leaderboard', { p_days: 30 });
  });

  it('respeita a janela informada', async () => {
    const { result } = renderHook(() => useAgentFinancialLeaderboard(7), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mocks.rpc).toHaveBeenCalledWith('get_agent_financial_leaderboard', { p_days: 7 });
  });

  it('resposta nula vira lista vazia', async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: null });
    const { result } = renderHook(() => useAgentFinancialLeaderboard(), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.data).toEqual([]));
  });

  it('erro do banco vira estado de erro', async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: new Error('permissao negada') });
    const { result } = renderHook(() => useAgentFinancialLeaderboard(), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect((result.current.error as Error).message).toBe('permissao negada');
  });
});

describe('agentLeaderboardToCSV', () => {
  it('escreve cabecalho e linhas com CRLF', () => {
    const csv = agentLeaderboardToCSV([ROW]);
    const lines = csv.split('\r\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe(
      'agent_name,total_calls,total_seconds,estimated_cost_cents,revenue_cents,deals_won,profit_cents,cac_cents,roi_percent',
    );
    expect(lines[1]).toBe('"Ana Souza",40,3600,500,12000,4,11500,125,2300');
  });

  it('sem linhas devolve apenas o cabecalho', () => {
    expect(agentLeaderboardToCSV([])).toBe(
      'agent_name,total_calls,total_seconds,estimated_cost_cents,revenue_cents,deals_won,profit_cents,cac_cents,roi_percent',
    );
  });

  it('nome com virgula e aspa continua em uma unica celula', () => {
    const line = agentLeaderboardToCSV([{ ...ROW, agent_name: 'Silva, "Joca"' }]).split('\r\n')[1];
    expect(line.startsWith('"Silva, \\"Joca\\"",40,')).toBe(true);
  });

  it('nome ausente vira celula vazia', () => {
    const line = agentLeaderboardToCSV([{ ...ROW, agent_name: undefined as unknown as string }]).split('\r\n')[1];
    expect(line.startsWith('"",40,')).toBe(true);
  });
});