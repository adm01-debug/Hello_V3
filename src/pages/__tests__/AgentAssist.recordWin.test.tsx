import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

const mocks = vi.hoisted(() => ({
  recordWin: vi.fn(),
  objection: {
    id: 'o-1',
    objection_type: 'preco',
    objection_example: 'Esta caro',
    recommended_response: 'Mostre o custo por brinde',
    times_used: 4,
    times_won: 1,
    success_rate: 25,
  },
}));

vi.mock('sonner', () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() }),
}));

vi.mock('@/hooks/usePageTitle', () => ({ usePageTitle: vi.fn() }));

vi.mock('@/hooks/useLiveAssist', () => ({
  useAgentAssistHistory: () => ({ data: [], isLoading: false }),
}));

vi.mock('@/hooks/useObjectionLibrary', () => ({
  useObjectionLibrary: () => ({ objections: [mocks.objection], recordWin: mocks.recordWin }),
}));

import AgentAssist from '../AgentAssist';

beforeEach(() => vi.clearAllMocks());

describe('AgentAssist - contorno de objecao', () => {
  it('registra a objecao contornada com won=true', () => {
    render(<AgentAssist />);

    fireEvent.click(screen.getByRole('button', { name: 'Contornei' }));
    expect(mocks.recordWin).toHaveBeenCalledWith({ id: 'o-1', won: true });
  });

  it('registra a objecao que nao funcionou com won=false', () => {
    render(<AgentAssist />);

    fireEvent.click(screen.getByRole('button', { name: 'Nao colou' }));
    expect(mocks.recordWin).toHaveBeenCalledWith({ id: 'o-1', won: false });
  });
});
