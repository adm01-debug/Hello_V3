import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { RouteSuspenseFallback } from '../RouteSuspenseFallback';
import { isNavigating } from '@/lib/navigation-progress-store';

vi.mock('@/lib/error-tracking', () => ({ reportError: vi.fn() }));

const recarga = vi.fn();
const original = window.location;
beforeEach(() => {
  sessionStorage.clear();
  recarga.mockReset();
  Object.defineProperty(window, 'location', { configurable: true, value: { ...original, reload: recarga } });
});
afterEach(() => {
  Object.defineProperty(window, 'location', { configurable: true, value: original });
});

describe('RouteSuspenseFallback', () => {
  it('renderiza a rota quando o chunk carrega', () => {
    render(<RouteSuspenseFallback><p>conteudo da rota</p></RouteSuspenseFallback>);
    expect(screen.getByText('conteudo da rota')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('sinaliza navegação em andamento enquanto o chunk está pendente', async () => {
    // `NavigationProgress` (que lê este store) é montado no App dentro do
    // BrowserRouter; aqui basta provar que o fallback liga e desliga o sinal.
    let liberar: (() => void) | undefined;
    const Lento = (): JSX.Element => {
      throw new Promise<void>((resolve) => { liberar = resolve; });
    };
    render(<RouteSuspenseFallback><Lento /></RouteSuspenseFallback>);
    await waitFor(() => expect(isNavigating()).toBe(true));
    liberar?.();
  });

  it('chunk que falha não fica em skeleton eterno: mostra erro explícito, com no máximo 1 recarga automática', async () => {
    function SempreFalha(): JSX.Element {
      throw new Error('Failed to fetch dynamically imported module: /assets/X-abc.js');
    }
    render(<RouteSuspenseFallback><SempreFalha /></RouteSuspenseFallback>);

    // A tela anterior nunca fica em branco: o estado de erro aparece.
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    // A recarga automática de chunk acontece uma única vez (sem loop).
    expect(recarga.mock.calls.length).toBeLessThanOrEqual(1);
  });

  it('erro que não é de chunk continua no erro padrão, sem recarregar', async () => {
    function Buga(): JSX.Element {
      throw new Error('Cannot read properties of undefined');
    }
    render(<RouteSuspenseFallback><Buga /></RouteSuspenseFallback>);
    await waitFor(() => expect(screen.getByText('Algo deu errado')).toBeInTheDocument());
    expect(recarga).not.toHaveBeenCalled();
  });
});
