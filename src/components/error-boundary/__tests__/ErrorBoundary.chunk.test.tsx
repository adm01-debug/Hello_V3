import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ErrorBoundary } from '../ErrorBoundary';
import { ehFalhaDeChunk, tentarRecarregarPorChunk } from '@/lib/chunk-reload';

vi.mock('@/lib/error-tracking', () => ({ reportError: vi.fn() }));

const recarga = vi.fn();
const original = window.location;
beforeEach(() => {
  sessionStorage.clear();
  recarga.mockReset();
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { ...original, reload: recarga },
  });
});
afterEach(() => {
  Object.defineProperty(window, 'location', { configurable: true, value: original });
});

function Explode(): JSX.Element {
  throw new Error('Failed to fetch dynamically imported module: /assets/Agenda-abc123.js');
}

describe('ehFalhaDeChunk', () => {
  it('reconhece os formatos de erro de chunk dos navegadores', () => {
    const msgs = [
      'Loading chunk 42 failed.',
      'Loading CSS chunk 7 failed.',
      'Failed to fetch dynamically imported module: /a.js',
      'Importing a module script failed.',
      'error loading dynamically imported module',
    ];
    for (const m of msgs) expect(ehFalhaDeChunk(new Error(m))).toBe(true);
  });

  it('não confunde erro comum de aplicação com falha de chunk', () => {
    expect(ehFalhaDeChunk(new Error('Cannot read properties of undefined'))).toBe(false);
    expect(ehFalhaDeChunk(null)).toBe(false);
  });
});

describe('tentarRecarregarPorChunk', () => {
  it('recarrega na primeira vez', () => {
    expect(tentarRecarregarPorChunk()).toBe(true);
    expect(recarga).toHaveBeenCalledTimes(1);
  });

  it('não recarrega de novo dentro de 1 minuto (sem loop)', () => {
    tentarRecarregarPorChunk();
    expect(tentarRecarregarPorChunk()).toBe(false);
    expect(recarga).toHaveBeenCalledTimes(1);
  });
});

describe('ErrorBoundary com falha de chunk', () => {
  it('mostra "O sistema foi atualizado" e recarrega ao clicar, sem vazar erro técnico', () => {
    render(<ErrorBoundary><Explode /></ErrorBoundary>);
    expect(screen.getByText('O sistema foi atualizado')).toBeInTheDocument();
    expect(screen.queryByText('Algo deu errado')).not.toBeInTheDocument();
    expect(screen.queryByText(/Detalhes técnicos/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Recarregar a página/ }));
    expect(recarga).toHaveBeenCalled();
  });

  it('erro comum continua na tela de erro normal', () => {
    function Buga(): JSX.Element { throw new Error('Cannot read properties of undefined'); }
    render(<ErrorBoundary><Buga /></ErrorBoundary>);
    expect(screen.getByText('Algo deu errado')).toBeInTheDocument();
  });
});
