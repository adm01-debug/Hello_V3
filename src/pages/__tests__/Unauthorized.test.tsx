import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Unauthorized from '../Unauthorized';

const mockAuth = vi.hoisted(() => ({
  value: { profile: null as null | { role: string }, isAuthenticated: true },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuthContext: () => ({ ...mockAuth.value, loading: false, hasRole: () => false }),
}));
vi.mock('@/hooks/usePageTitle', () => ({ usePageTitle: () => {} }));

function renderAt(state?: Record<string, unknown>) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/unauthorized', state }]}>
      <Unauthorized />
    </MemoryRouter>,
  );
}

describe('Unauthorized (etapa 279)', () => {
  beforeEach(() => {
    mockAuth.value = { profile: { role: 'agent' }, isAuthenticated: true };
  });

  it('diz qual tela foi tentada, qual perfil abre e qual o usuario tem', () => {
    renderAt({ fromPath: '/audit-logs', requiredRoles: ['admin'] });
    expect(screen.getByRole('heading', { name: /acesso negado/i })).toBeInTheDocument();
    expect(screen.getAllByText('Registro de auditoria').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Administrador').length).toBeGreaterThan(0);
    expect(screen.getByText('Agente')).toBeInTheDocument();
  });

  it('oferece caminho de volta ao painel', () => {
    renderAt({ fromPath: '/roles', requiredRoles: ['admin'] });
    expect(screen.getAllByRole('link').map((a) => a.getAttribute('href'))).toContain('/');
    expect(screen.getAllByRole('link', { name: /painel inicial/i }).length).toBeGreaterThan(0);
  });

  it('sem state continua util e nao mostra caminho cru', () => {
    renderAt();
    expect(screen.getAllByText(/esta página/i).length).toBeGreaterThan(0);
    expect(screen.queryByText('Perfil necessário')).not.toBeInTheDocument();
    expect(screen.getAllByRole('link').map((a) => a.getAttribute('href'))).toContain('/');
  });

  it('usuario nao identificado recebe o botao de entrar, nao o de painel', () => {
    mockAuth.value = { profile: null, isAuthenticated: false };
    renderAt({ fromPath: '/settings', requiredRoles: ['admin'] });
    expect(screen.getByRole('link', { name: /entrar/i })).toHaveAttribute('href', '/login');
    expect(screen.getByText('não identificado')).toBeInTheDocument();
  });
});