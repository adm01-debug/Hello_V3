import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const { orderMock, gteMock } = vi.hoisted(() => ({ orderMock: vi.fn(), gteMock: vi.fn() }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({ select: () => ({ gte: (...args: unknown[]) => { gteMock(...args); return { order: orderMock }; } }) }),
  },
}));

import { WeeklyRanking } from '../WeeklyRanking';

describe('WeeklyRanking', () => {
  beforeEach(() => {
    orderMock.mockReset();
    gteMock.mockReset();
  });
  afterEach(() => { vi.useRealTimers(); });

  it('avisa que a leitura falhou em vez de dizer que nao ha dados', async () => {
    // A-009 / etapa 201: ranking vazio por erro de consulta nao pode ser lido
    // como "nenhum agente produziu nada".
    orderMock.mockResolvedValue({ data: null, error: { message: 'timeout' } });

    render(<WeeklyRanking />);

    expect(await screen.findByText(/Não foi possível carregar o ranking/)).toBeInTheDocument();
    expect(screen.getByText(/timeout/)).toBeInTheDocument();
    expect(screen.queryByText('Nenhum dado disponível para esta semana.')).toBeNull();
  });

  it('mostra o estado vazio quando a leitura funciona', async () => {
    orderMock.mockResolvedValue({ data: [], error: null });

    render(<WeeklyRanking />);

    expect(await screen.findByText('Nenhum dado disponível para esta semana.')).toBeInTheDocument();
    expect(screen.queryByText(/Não foi possível carregar o ranking/)).toBeNull();
  });

  it('no domingo ainda mostra a semana que comecou na segunda', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 27, 12));
    orderMock.mockResolvedValue({
      data: [{
        agent_id: 'a1', agents: { name: 'Ana Souza' }, total_calls: 4, points_earned: 30, badges_earned: 1,
        avg_performance: null, avg_satisfaction: 8.5, total_duration_seconds: 600,
      }],
      error: null,
    });

    render(<WeeklyRanking currentAgentId="a1" />);

    expect(await screen.findByText('Ana Souza')).toBeInTheDocument();
    expect(gteMock).toHaveBeenCalledWith('week_start', '2026-12-21');
    expect(screen.getByText('Satisfação 8.5')).toBeInTheDocument();
    expect(screen.getByText(/em ligação/)).toBeInTheDocument();
  });
});
