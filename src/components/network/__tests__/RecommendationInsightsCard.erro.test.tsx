import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { RecommendationInsightsCard } from '../RecommendationInsightsCard';

const { refetchMock, hookState } = vi.hoisted(() => ({
  refetchMock: vi.fn(),
  hookState: { data: undefined as unknown, isLoading: false, error: null as unknown },
}));

vi.mock('@/hooks/useVoipRecommendationInsights', () => ({
  useVoipRecommendationInsights: () => ({
    data: hookState.data,
    isLoading: hookState.isLoading,
    error: hookState.error,
    refetch: refetchMock,
  }),
}));

vi.mock('@/lib/voipProactiveSnapshot', () => ({
  isProactiveEnabled: () => false,
  setProactiveEnabled: vi.fn(),
}));

vi.mock('sonner', () => ({ toast: { info: vi.fn(), success: vi.fn(), error: vi.fn(), warning: vi.fn() } }));

describe('RecommendationInsightsCard - estado de erro', () => {
  beforeEach(() => {
    refetchMock.mockReset();
  });

  it('mostra o botao Tentar de novo quando a consulta falha', () => {
    hookState.error = new Error('falhou');
    hookState.data = undefined;
    render(<RecommendationInsightsCard />);
    expect(screen.getByText(/Falha ao calcular insights de efetividade/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Tentar de novo/i })).toBeTruthy();
  });

  it('clicar em Tentar de novo chama o refetch do hook', () => {
    hookState.error = new Error('falhou');
    hookState.data = undefined;
    render(<RecommendationInsightsCard />);
    fireEvent.click(screen.getByRole('button', { name: /Tentar de novo/i }));
    expect(refetchMock).toHaveBeenCalledTimes(1);
  });
});
