import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Onboarding from '../Onboarding';

vi.mock('@/hooks/usePageTitle', () => ({ usePageTitle: vi.fn() }));
vi.mock('@/contexts/AuthContext', () => ({ useAuthContext: () => ({ user: { id: 'u1' } }) }));

const KEY = 'onboarding:concluidos:u1';

function renderPage() {
  return render(
    <MemoryRouter>
      <Onboarding />
    </MemoryRouter>,
  );
}

describe('Onboarding - progresso persistido', () => {
  beforeEach(() => { window.localStorage.clear(); });

  it('mostra o progresso salvo em vez de zerar ao recarregar', () => {
    window.localStorage.setItem(KEY, JSON.stringify(['trunk']));
    renderPage();
    expect(screen.getByText('25%')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reiniciar progresso/ })).toBeInTheDocument();
  });

  it('marcar um passo grava no localStorage', () => {
    renderPage();
    expect(screen.getByText('0%')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Marcar como conclu/ }));
    expect(JSON.parse(window.localStorage.getItem(KEY) ?? '[]')).toEqual(['trunk']);
    expect(screen.getByText('25%')).toBeInTheDocument();
  });

  it('reiniciar limpa o progresso e o botao desaparece', () => {
    window.localStorage.setItem(KEY, JSON.stringify(['trunk', 'ramais']));
    renderPage();
    expect(screen.getByText('50%')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Reiniciar progresso/ }));
    expect(JSON.parse(window.localStorage.getItem(KEY) ?? 'null')).toEqual([]);
    expect(screen.getByText('0%')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Reiniciar progresso/ })).not.toBeInTheDocument();
  });
});
