import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const recordSpy = vi.fn();
const navigateSpy = vi.fn();
const list = vi.hoisted(() => ({ recommendations: [] as unknown[] }));

vi.mock('@/hooks/useVoipRecommendations', () => ({
  useVoipRecommendations: () => ({
    data: { recommendations: list.recommendations, context: {}, total: list.recommendations.length },
    isLoading: false,
    error: null,
    refetch: vi.fn(async () => ({})),
  }),
}));

vi.mock('@/hooks/useVoipRecommendationActions', () => ({
  useRecordVoipRecommendationAction: () => recordSpy,
}));

vi.mock('react-router-dom', () => ({ useNavigate: () => navigateSpy }));

vi.mock('@/lib/voipRecommendationCoaching', () => ({
  scheduleCoachingCheck: vi.fn(async () => ({})),
  processCoachingQueue: vi.fn(async () => ({})),
}));

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

vi.mock('@/lib/logger', () => {
  const log = { info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() };
  return { logger: { create: () => log } };
});

vi.mock('sonner', () => {
  const toast = { success: vi.fn(), info: vi.fn(), error: vi.fn() };
  return { toast };
});

vi.mock('../RecommendationHistoryDrawer', () => ({ RecommendationHistoryDrawer: () => null }));
vi.mock('../WhatIfSimulatorDialog', () => ({ WhatIfSimulatorDialog: () => null }));

import { VoipRecommendationsPanel } from '../VoipRecommendationsPanel';

const baseRec = {
  severity: 'warning',
  category: 'infra',
  title: 'Tronco degradado',
  description: 'desc',
  impact_estimate: 'impacto',
  action_payload: { route: '/admin/voip-trunks' },
  priority_score: 50,
};

beforeEach(() => {
  recordSpy.mockClear();
  navigateSpy.mockClear();
  localStorage.clear();
});

describe('VoipRecommendationsPanel - semantica das acoes', () => {
  it('atalho de navegacao registra suggested e nao applied', async () => {
    list.recommendations = [
      { ...baseRec, id: 'r-link', action_type: 'link', action_label: 'Ver troncos' },
    ];
    render(<VoipRecommendationsPanel />);

    await userEvent.click(screen.getByRole('button', { name: /Ver troncos/ }));

    await waitFor(() => expect(recordSpy).toHaveBeenCalledTimes(1));
    expect(recordSpy.mock.calls[0][0]).toMatchObject({ recommendation_id: 'r-link', outcome: 'suggested' });
    expect(navigateSpy).toHaveBeenCalledWith('/admin/voip-trunks');
  });

  it('acao de funcao registra applied e some da lista por nao refletir mais o estado', async () => {
    list.recommendations = [
      { ...baseRec, id: 'r-fn', action_type: 'function', action_label: 'Testar conectividade', action_payload: { action: 'run_connectivity_test' } },
    ];
    render(<VoipRecommendationsPanel />);

    await userEvent.click(screen.getByRole('button', { name: /Testar conectividade/ }));

    await waitFor(() => expect(recordSpy).toHaveBeenCalledTimes(1));
    expect(recordSpy.mock.calls[0][0]).toMatchObject({ recommendation_id: 'r-fn', outcome: 'applied' });
    await waitFor(() => expect(screen.queryByRole('button', { name: /Testar conectividade/ })).toBeNull());
  });
});
