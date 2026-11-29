import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Link } from 'react-router-dom';
import { Button } from '../button';

describe('Button asChild', () => {
  it('entrega o filho como link real, com o texto visivel', () => {
    render(
      <MemoryRouter>
        <Button asChild>
          <Link to="/destino">Voltar ao painel</Link>
        </Button>
      </MemoryRouter>,
    );
    const link = screen.getByRole('link', { name: 'Voltar ao painel' });
    expect(link).toHaveAttribute('href', '/destino');
    expect(link.className).toMatch(/inline-flex/);
  });
});