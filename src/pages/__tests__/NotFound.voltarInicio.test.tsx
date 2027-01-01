import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import NotFound from '../NotFound';

vi.mock('@/hooks/usePageTitle', () => ({ usePageTitle: () => undefined }));
vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn() } }));

describe('NotFound — voltar para a pagina inicial', () => {
  it('leva para a raiz publica (/), onde fica a landing', () => {
    render(
      <MemoryRouter initialEntries={['/rota-que-nao-existe']}>
        <Routes>
          <Route path="*" element={<NotFound />} />
          <Route path="/" element={<p>Tela inicial</p>} />
        </Routes>
      </MemoryRouter>,
    );
    const voltar = screen.getByRole('link', { name: /voltar para a pagina inicial/i });
    expect(voltar).toHaveAttribute('href', '/');
  });
});
