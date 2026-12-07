import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  invoke: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: mocks.rpc, functions: { invoke: mocks.invoke } },
}));

vi.mock('sonner', () => ({ toast: { success: mocks.success, error: mocks.error } }));

vi.mock('@/lib/logger', () => ({
  logger: { create: () => ({ warn: vi.fn(), info: vi.fn(), error: vi.fn() }), error: vi.fn(), warn: vi.fn() },
}));

import { useCampaignPacing, useApplyPacingNow } from '../usePredictivePacing';
import { useAgentFinancialLeaderboard, agentLeaderboardToCSV } from '../useAgentFinancialLeaderboard';

const wrapper = ({ children }: { children: ReactNode }) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
};

describe('useCampaignPacing', () => {
  beforeEach(() => vi.clearAllMocks());

  it('nao consulta o banco sem campanha selecionada', async () => {
    const { result } = renderHook(() => useCampaignPacing(null), { wrapper });
    await waitFor(() => expect(result.current.isFetching).toBe(false));
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(result.current.data).toBeUndefined();
  });

  it('passa o id da campanha para a funcao do banco', async () => {
    mocks.rpc.mockResolvedValue({ data: { campaign_id: 'c1', current_pace: 1 }, error: null });

    const { result } = renderHook(() => useCampaignPacing('c1'), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual({ campaign_id: 'c1', current_pace: 1 }));
    expect(mocks.rpc).toHaveBeenCalledWith('calculate_predictive_pace', { p_campaign_id: 'c1' });
  });

  it('propaga erro do banco em vez de devolver dado vazio', async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: 'sem permissao' } });
    const { result } = renderHook(() => useCampaignPacing('c1'), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('useApplyPacingNow', () => {
  beforeEach(() => vi.clearAllMocks());

  it('avisa quantas campanhas foram ajustadas', async () => {
    mocks.invoke.mockResolvedValue({ data: { updated_count: 3 }, error: null });
    const { result } = renderHook(() => useApplyPacingNow(), { wrapper });

    await result.current.mutateAsync();

    expect(mocks.invoke).toHaveBeenCalledWith('dialer-pacing-tick', { body: {} });
    await waitFor(() => expect(mocks.success).toHaveBeenCalledWith('Pacing ajustado em 3 campanha(s)'));
  });

  it('mostra o erro da edge sem derrubar a tela', async () => {
    mocks.invoke.mockResolvedValue({ data: null, error: { message: 'disparo bloqueado' } });
    const { result } = renderHook(() => useApplyPacingNow(), { wrapper });

    await expect(result.current.mutateAsync()).rejects.toBeTruthy();
    await waitFor(() =>
      expect(mocks.error).toHaveBeenCalledWith('Falha ao aplicar pacing', expect.objectContaining({ description: expect.any(String) })),
    );
  });
});

describe('useAgentFinancialLeaderboard', () => {
  beforeEach(() => vi.clearAllMocks());

  it('usa 30 dias por padrao e respeita a janela pedida', async () => {
    mocks.rpc.mockResolvedValue({ data: [], error: null });

    const { result } = renderHook(() => useAgentFinancialLeaderboard(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mocks.rpc).toHaveBeenCalledWith('get_agent_financial_leaderboard', { p_days: 30 });

    const { result: r7 } = renderHook(() => useAgentFinancialLeaderboard(7), { wrapper });
    await waitFor(() => expect(r7.current.isSuccess).toBe(true));
    expect(mocks.rpc).toHaveBeenCalledWith('get_agent_financial_leaderboard', { p_days: 7 });
  });

  it('exporta CSV com cabecalho e aspas no nome do agente', () => {
    const csv = agentLeaderboardToCSV([
      {
        agent_name: 'Ana "Chefe", Lima',
        total_calls: 10,
        total_seconds: 600,
        estimated_cost_cents: 500,
        revenue_cents: 2000,
        deals_won: 2,
        profit_cents: 1500,
        cac_cents: 250,
        roi_percent: 300,
      },
    ]);

    const [cabecalho, linha] = csv.split('\r\n');
    expect(cabecalho.split(',')).toHaveLength(9);
    expect(linha.startsWith('"Ana \\"Chefe\\", Lima"')).toBe(true);
  });

  it('exporta so o cabecalho quando nao ha linhas', () => {
    const csv = agentLeaderboardToCSV([]);
    expect(csv.split('\r\n')).toHaveLength(1);
  });
});