import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AnomalyDetectionCard } from '../AnomalyDetectionCard';

const mocks = vi.hoisted(() => ({
  anomalies: vi.fn(),
  history: vi.fn(),
  mutate: vi.fn(),
}));

vi.mock('@/hooks/useVoipAnomalies', () => ({
  useVoipAnomalies: () => mocks.anomalies(),
}));
vi.mock('@/hooks/useAnomalyRemediationHistory', () => ({
  useAnomalyRemediationHistory: () => mocks.history(),
}));
vi.mock('@/hooks/useAnomalyRemediation', () => ({
  useAnomalyRemediation: () => ({ mutate: mocks.mutate, isPending: false }),
}));

const anomaly = {
  id: 'mos-spike-2',
  metric: 'mos' as const,
  kind: 'spike' as const,
  expected: 4.1,
  observed: 3.2,
  std: 0.2,
  z_score: -3.1,
  severity: 'warning' as const,
  started_at: '2026-12-10T12:00:00Z',
  bucket_hour: 12,
  bucket_dow: 2,
};

describe('AnomalyDetectionCard × histórico de remediação (item 176)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    mocks.anomalies.mockReturnValue({ data: [anomaly], isLoading: false });
  });

  it('troca o botão Remediar pelo selo quando a anomalia já foi remediada na janela', () => {
    const appliedAt = new Date(Date.now() - 25 * 60_000).toISOString();
    mocks.history.mockReturnValue({
      data: { 'mos-spike-2': { applied_at: appliedAt, outcome: 'suggested', action_type: 'alert' } },
      isSuccess: true,
    });
    render(<AnomalyDetectionCard />);
    expect(screen.getByText(/Remediado há 25 min/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remediar' })).not.toBeInTheDocument();
  });

  it('mantém o botão Remediar quando não há ação registrada', () => {
    mocks.history.mockReturnValue({ data: {}, isSuccess: true });
    render(<AnomalyDetectionCard />);
    expect(screen.getByRole('button', { name: 'Remediar' })).toBeInTheDocument();
  });
});
