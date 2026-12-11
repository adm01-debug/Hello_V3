import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

const roleState = { roles: ['admin'] as string[] };

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ hasRole: (r: string[]) => r.some((role) => roleState.roles.includes(role)) }),
}));

import { CallAlertsList } from '@/components/alerts/CallAlertsList';

const baseProps = {
  filteredCallAlerts: [],
  selectedCallAlerts: new Set<string>(),
  isLoading: false,
  callUnreadCount: 0,
  toggleCallAlertSelection: vi.fn(),
  selectAllCallAlerts: vi.fn(),
  batchMarkCallAlertsAsRead: vi.fn(),
  markAllCallAlertsAsRead: vi.fn(),
  markCallAlertAsRead: vi.fn(),
  createTestAlerts: vi.fn(),
};

describe('CallAlertsList — gate do botão de dados de teste', () => {
  it('admin vê o botão "Criar Testes" e a dica de simulação', () => {
    roleState.roles = ['admin'];
    render(<CallAlertsList alerts={baseProps} />);

    expect(screen.getByRole('button', { name: /Criar Testes/i })).toBeInTheDocument();
    expect(screen.getByText(/Use o botão "Criar Testes"/i)).toBeInTheDocument();
  });

  it('agente comum não vê nem o botão nem a dica de simulação', () => {
    roleState.roles = ['agent'];
    render(<CallAlertsList alerts={baseProps} />);

    expect(screen.queryByRole('button', { name: /Criar Testes/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Use o botão "Criar Testes"/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Nenhum alerta de chamada encontrado/i)).toBeInTheDocument();
  });
});