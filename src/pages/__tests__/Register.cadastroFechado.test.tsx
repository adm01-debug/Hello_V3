import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import Register from '@/pages/Register';

/**
 * O cadastro livre esta fechado no servidor (auth.signUp devolve
 * "Signups not allowed"). A tela nao pode oferecer formulario de criacao.
 */
describe('Register - cadastro fechado', () => {
  it('diz para pe?a acesso ao administrador e nao tem campo de senha', () => {
    render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>,
    );

    expect(screen.getByText(/pe.a acesso ao administrador/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/senha/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /criar conta/i })).not.toBeInTheDocument();
  });

  it('leva ao login e de volta para o site', () => {
    render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: /ir para o login/i })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: /voltar para o site/i })).toHaveAttribute('href', '/');
  });
});