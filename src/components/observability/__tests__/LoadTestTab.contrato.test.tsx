// A aba "Teste de Carga" chamava `voip-load-test` (nao existe no projeto) e lia
// `data.stats.insert_latency_avg_ms`, campos que `global-load-test` nunca devolveu:
// o painel recebia undefined e quebrava em toFixed. Estes testes travam o contrato
// real da edge e a ligacao das duas ferramentas de carga.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';

const { invokeMock, loggerError } = vi.hoisted(() => ({
  invokeMock: vi.fn(),
  loggerError: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { functions: { invoke: invokeMock } },
}));
vi.mock('@/lib/logger', () => ({ logger: { error: loggerError, warn: vi.fn(), info: vi.fn() } }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/hooks/usePageTitle', () => ({ usePageTitle: vi.fn() }));
vi.mock('@/hooks/useWebVitals', () => ({
  useWebVitals: () => ({ vitals: {}, history: [], refresh: vi.fn() }),
}));
vi.mock('@/hooks/useHealthCheck', () => ({
  useHealthCheck: () => ({ services: [], overallStatus: 'healthy', isChecking: false, runChecks: vi.fn() }),
}));
vi.mock('@/lib/error-tracking', () => ({ getErrorReports: () => [] }));
vi.mock('@/components/executive/VoipInfrastructureTab', () => ({ VoipInfrastructureTab: () => null }));
vi.mock('@/components/executive/RealtimeQualityDashboard', () => ({ RealtimeQualityDashboard: () => null }));
vi.mock('@/components/executive/QualityTrunkDashboard', () => ({ QualityTrunkDashboard: () => null }));
vi.mock('@/components/dashboard/SystemIntegrityDashboard', () => ({ SystemIntegrityDashboard: () => null }));

import ObservabilityDashboard from '@/pages/ObservabilityDashboard';

const respostaLoadTest = {
  status: 'completed',
  total_scenarios: 2,
  total_records: 100,
  total_duration_ms: 240,
  breakdown: [
    { entity: 'call_sessions', count: 50, latency_ms: 180, success: true },
    { entity: 'deals', count: 50, latency_ms: 60, success: false, error: 'permission denied' },
  ],
  system_status: 'optimal',
  latency_p50_ms: 2.4,
};

describe('ObservabilityDashboard - aba Teste de Carga', () => {
  beforeEach(() => {
    invokeMock.mockReset();
    loggerError.mockReset();
  });

  it('dispara global-load-test e desenha o contrato real da edge', async () => {
    invokeMock.mockResolvedValue({ data: respostaLoadTest, error: null });
    render(<ObservabilityDashboard />);
    fireEvent.mouseDown(screen.getByRole('tab', { name: /teste de carga/i }), { button: 0 });
    fireEvent.click(screen.getByRole('button', { name: /iniciar teste real/i }));

    await waitFor(() => expect(screen.getByText('call_sessions')).toBeInTheDocument());
    expect(invokeMock).toHaveBeenCalledWith('global-load-test');
    expect(invokeMock).not.toHaveBeenCalledWith('voip-load-test');
    expect(screen.getByText('100')).toBeInTheDocument();
    expect(screen.getByText(/timo/)).toBeInTheDocument();
    expect(screen.getByText(/permission denied/)).toBeInTheDocument();
  });

  it('liga o fuzzing e avisa quando um payload invalido passa', async () => {
    invokeMock.mockImplementation((nome: string) =>
      Promise.resolve(
        nome === 'fuzz-test-runner'
          ? {
              data: {
                target: 'analyze-call',
                mode: 'generic',
                total_runs: 100,
                duration_ms: 1500,
                failures_caught: 98,
                unexpected_successes: 2,
                system_integrity: 'compromised',
              },
              error: null,
            }
          : { data: null, error: null },
      ),
    );
    render(<ObservabilityDashboard />);
    fireEvent.mouseDown(screen.getByRole('tab', { name: /teste de carga/i }), { button: 0 });
    fireEvent.click(screen.getByRole('button', { name: /rodar fuzzing/i }));

    await waitFor(() => expect(screen.getByText(/Fuzzing .* analyze-call/)).toBeInTheDocument());
    expect(invokeMock).toHaveBeenCalledWith('fuzz-test-runner');
    expect(screen.getByText('Comprometido')).toBeInTheDocument();
    expect(screen.getByText(/payload inv.lido foi aceito/)).toBeInTheDocument();
  });

  it('erro da edge nao deixa a aba em carregamento permanente', async () => {
    invokeMock.mockResolvedValue({ data: null, error: { message: 'FORBIDDEN' } });
    render(<ObservabilityDashboard />);
    fireEvent.mouseDown(screen.getByRole('tab', { name: /teste de carga/i }), { button: 0 });
    fireEvent.click(screen.getByRole('button', { name: /iniciar teste real/i }));

    await waitFor(() => expect(loggerError).toHaveBeenCalled());
    expect(screen.getByRole('button', { name: /iniciar teste real/i })).toBeEnabled();
  });
});
