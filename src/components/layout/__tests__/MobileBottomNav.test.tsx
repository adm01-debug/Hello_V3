import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MobileBottomNav } from '../MobileBottomNav';

const authMock = vi.hoisted(() => ({ profile: null as { role: string } | null }));

vi.mock('@/contexts/AuthContext', () => ({
  useAuthContext: () => ({ profile: authMock.profile }),
}));

function renderNav() {
  return render(
    <MemoryRouter>
      <MobileBottomNav />
    </MemoryRouter>
  );
}

describe('MobileBottomNav - papeis (E527 29)', () => {
  it('esconde Config do agente', () => {
    authMock.profile = { role: 'agent' };
    renderNav();
    expect(screen.queryByText('Config')).toBeNull();
    expect(screen.getByText('Chamadas')).toBeInTheDocument();
  });

  it('mostra Config para o admin', () => {
    authMock.profile = { role: 'admin' };
    renderNav();
    expect(screen.getByText('Config')).toBeInTheDocument();
  });

  it('sem perfil carregado mantem apenas itens sem papel exigido', () => {
    authMock.profile = null;
    renderNav();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.queryByText('Config')).toBeNull();
  });
});
