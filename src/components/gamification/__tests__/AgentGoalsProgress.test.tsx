import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const state = vi.hoisted(() => ({
  goals: [] as Array<Record<string, unknown>>,
  sessions: [] as Array<Record<string, unknown>>,
  summaries: [] as Array<Record<string, unknown>>,
  goalsError: null as unknown,
}));

const COLUNAS_DE_CALL_SESSIONS = vi.hoisted(() => new Set([
  'id', 'agent_name', 'caller_name', 'caller_phone', 'started_at', 'ended_at', 'duration_seconds', 'status', 'created_at', 'direction',
]));

// Filtro de origem aplicado na leitura de call_sessions, para provar que as antigas ficam fora.
const orFilters = vi.hoisted(() => [] as Array<{ table: string; expr: string }>);

const cortes = vi.hoisted(() => [] as Array<{ table: string; coluna: string; valor: string }>);

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (table: string) => ({
      select: (colunas: string) => {
        // Como o banco: pedir coluna que nao existe devolve erro, nao linhas.
        const inexistente = table === 'call_sessions'
          ? colunas.split(',').map((c) => c.trim()).find((c) => !COLUNAS_DE_CALL_SESSIONS.has(c))
          : undefined;
        const result = inexistente
          ? { data: null, error: { code: '42703', message: `column call_sessions.${inexistente} does not exist` } }
          :
          table === 'agent_goals'
            ? { data: state.goals, error: state.goalsError }
            : table === 'call_sessions'
              ? { data: state.sessions, error: null }
              : { data: state.summaries, error: null };
        const chain = {
          or: (expr: string) => {
            orFilters.push({ table, expr });
            return chain;
          },
          gte: (coluna: string, valor: string) => {
            cortes.push({ table, coluna, valor });
            return chain;
          },
          not: () => chain,
          order: () => chain,
          range: (de: number, ate: number) =>
            Promise.resolve({ ...result, data: result.data?.slice(de, ate + 1) ?? null }),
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
  orFilters.length = 0;
  cortes.length = 0;
});

describe('AgentGoalsProgress', () => {
  it('deixa as ligações antigas fora da contagem das metas', async () => {
    state.goals = [goal];
    state.sessions = [{ id: 's1', agent_name: 'Ana Souza' }];
    render(<AgentGoalsProgress />);

    expect(await screen.findByText('1/10')).toBeInTheDocument();
    const filtro = orFilters.filter((f) => f.table === 'call_sessions');
    expect(filtro.length).toBeGreaterThan(0);
    expect(filtro.every((f) => f.expr.includes('origem_sistema.neq.bitrix'))).toBe(true);
  });

  it('conta as chamadas do agente no periodo em vez de mostrar zero fixo', async () => {
    state.goals = [goal];
    state.sessions = [
      { id: 's1', agent_name: 'Ana Souza' },
      { id: 's2', agent_name: 'Ana Souza' },
      { id: 's3', agent_name: 'Beto Lima' },
    ];
    render(<AgentGoalsProgress />);

    expect(await screen.findByText('2/10')).toBeInTheDocument();
    expect(screen.queryByText('3/10')).not.toBeInTheDocument();
  });

  it('conta so a semana corrente, a partir de segunda-feira', async () => {
    state.goals = [goal];
    render(<AgentGoalsProgress />);

    expect(await screen.findByText('0/10')).toBeInTheDocument();
    expect(cortes.map((c) => c.table).sort()).toEqual(['call_sessions', 'call_summaries']);
    expect(cortes.every((c) => new Date(c.valor).getDay() === 1)).toBe(true);
  });

  it('conta alem das 1000 linhas que o banco devolve por consulta', async () => {
    state.goals = [{ ...goal, calls_target: 2000 }];
    state.sessions = Array.from({ length: 1500 }, (_, i) => ({ id: `s${i}`, agent_name: 'Ana Souza' }));
    render(<AgentGoalsProgress />);

    expect(await screen.findByText('1500/2000')).toBeInTheDocument();
  });

  it('mostra as notas medias quando existe resumo da chamada', async () => {
    state.goals = [goal];
    state.sessions = [{ id: 's1', agent_name: 'Ana Souza' }];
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
