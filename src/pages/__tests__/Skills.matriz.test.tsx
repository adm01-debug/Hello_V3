import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

const state = vi.hoisted(() => ({
  agents: [] as Array<{ name: string }>,
  agentSkills: [] as Array<Record<string, unknown>>,
  upsertAgentSkill: vi.fn(),
}));

vi.mock('@/hooks/useSkills', () => ({
  useSkills: () => ({
    skills: [
      { id: 's1', name: 'Negociacao', category: 'core', description: null, is_active: true },
    ],
    agentSkills: state.agentSkills,
    agents: state.agents,
    createSkill: vi.fn(),
    upsertAgentSkill: state.upsertAgentSkill,
  }),
}));
vi.mock('@/hooks/usePageTitle', () => ({ usePageTitle: () => {} }));
// O Radix nao monta as abas em jsdom; aqui interessa qual linha a matriz desenha.
vi.mock('@/components/ui/tabs', () => ({
  Tabs: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  TabsList: ({ children }: { children: React.ReactNode }) => <div role="tablist">{children}</div>,
  TabsTrigger: ({ children }: { children: React.ReactNode }) => (
    <button type="button">{children}</button>
  ),
  TabsContent: ({ children }: { children: React.ReactNode }) => <section>{children}</section>,
}));

import Skills from '../Skills';

beforeEach(() => {
  state.agents = [];
  state.agentSkills = [];
  state.upsertAgentSkill.mockReset();
});

describe('Skills - matriz por agente', () => {
  it('mostra todos os agentes mesmo sem proficiencia para dar a primeira nota', () => {
    state.agents = [{ name: 'Ana Souza' }, { name: 'Beto Lima' }];
    render(<Skills />);

    const linha = screen.getByText('Beto Lima').closest('tr')!;
    expect(
      linha.querySelector('button')
    ).not.toBeNull();
  });

  it('grava a proficiencia escolhida para o agente da linha', () => {
    state.agents = [{ name: 'Ana Souza' }];
    render(<Skills />);

    fireEvent.click(
      screen
        .getByText('Ana Souza')
        .closest('tr')!
        .querySelector('button')!,
      { button: 0, ctrlKey: false }
    );
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Enter' });
    fireEvent.click(screen.getByRole('option', { name: '4/5' }));

    expect(state.upsertAgentSkill).toHaveBeenCalledWith({
      agent_name: 'Ana Souza',
      skill_id: 's1',
      proficiency: 4,
    });
  });

  it('ainda lista agente que so existe em proficiencia salva', () => {
    state.agents = [{ name: 'Ana Souza' }];
    state.agentSkills = [
      {
        id: 'a1',
        agent_name: 'Saiu da Equipe',
        skill_id: 's1',
        proficiency: 2,
        certified_at: null,
      },
    ];
    render(<Skills />);

    expect(screen.getByText('Saiu da Equipe')).toBeInTheDocument();
  });
});
