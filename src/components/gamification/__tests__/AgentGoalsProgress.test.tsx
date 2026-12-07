import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const state = vi.hoisted(() => ({
  goals: [] as Array<Record<string, unknown>>,
  sessions: [] as Array<Record<string, unknown>>,
  summaries: [] as Array<Record<string, unknown>>,
  goalsError: null as unknown,
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (table: string) => ({
      select: () => {
        const result =
          table === 'agent_goals'
            ? { data: state.goals, error: state.goalsError }
            : table === 'call_sessions'
              ? { data: state.sessions, error: null }
              : { data: state.summaries, error: null };
        const chain = {
          order: () => Promise.resolve(result),
          then: (resolve: (value: unknown) => unknown) => Promise.resolve(result).then(resolve),
        };
        return chain;
      },
    }),
  },
}));

import { AgentGoalsProgress } from '../AgentGoalsProgress';

const goal = {
  id: 'g1',
  agent_name: 'Ana Souza',
  calls_target: 10,
  satisfaction_target: '8.0',
  performance_target: '7.0',
};

beforeEach(() => {
  state.goals = [];
  state.sessions = [];
  state.summaries = [];
  state.goalsError = null;
});

describe('AgentGoalsProgress', () => {
  it('conta as chamadas do agente no periodo em vez de mostrar zero fixo', async () => {
    state.goals = [goal];
    state.sessions = [
      { id: 's1', agent_name: 'Ana Souza', agent_alias: null },
      { id: 's2', agent_name: 'Ana Souza', agent_alias: null },
      { id: 's3', agent_name: 'Beto Lima', agent_alias: null },
    ];
    render(<AgentGoalsProgress />);

    expect(await screen.findByText('2/10')).toBeInTheDocument();
    expect(screen.queryByText('3/10')).not.toBeInTheDocument();
  });

  it('casa a meta pelo apelido do agente quando a sessao vem por apelido', async () => {
    state.goals = [{ ...goal, agent_name: 'Ana' }];
    state.sessions = [{ id: 's1', agent_name: 'Ana Souza', agent_alias: 'Ana' }];
    render(<AgentGoalsProgress />);

    expect(await screen.findByText('1/10')).toBeInTheDocument();
  });

  it('mostra as notas medias quando existe resumo da chamada', async () => {
    state.goals = [goal];
    state.sessions = [{ id: 's1', agent_name: 'Ana Souza', agent_alias: null }];
    state.summaries = [
      { call_session_id: 's1', customer_satisfaction: 9, agent_performance_score: 8 },
    ];
    render(<AgentGoalsProgress />);

    expect(await screen.findByText('1/10')).toBeInTheDocument();
    expect(screen.getByText('9.0/10')).toBeInTheDocument();
    expect(screen.getByText('8.0/10')).toBeInTheDocument();
  });

  it('avisa quando a leitura das metas falha em vez de dizer que nao ha meta', async () => {
    state.goalsError = { message: 'sem permissao' };
    render(<AgentGoalsProgress />);

    expect(await screen.findByText(/Nao foi possivel carregar as metas/)).toBeInTheDocument();
  });
});
