import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const mocks = vi.hoisted(() => ({
  createCampaign: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() }),
}));

vi.mock('@/hooks/usePredictiveDialer', () => ({
  usePredictiveDialer: () => ({ createCampaign: mocks.createCampaign }),
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuthContext: () => ({ profile: { id: 'u-1', email: 'ana@promo.test', full_name: 'Ana Souza', role: 'agent', agent_id: null } }),
}));

import { CreateCampaignDialog } from '../CreateCampaignDialog';

beforeEach(() => {
  vi.clearAllMocks();
  mocks.createCampaign.mockResolvedValue({ id: 'camp-nova' });
});

describe('CreateCampaignDialog - autor da campanha', () => {
  it('grava quem criou a campanha em vez de um nome ficticio', async () => {
    render(<CreateCampaignDialog trigger={<button type="button">Nova campanha</button>} />);

    fireEvent.click(screen.getByRole('button', { name: /Nova campanha/ }));
    fireEvent.change(screen.getByLabelText(/Nome da Campanha/), { target: { value: 'Campanha de teste' } });
    fireEvent.click(screen.getByRole('button', { name: /Criar Campanha/ }));

    await waitFor(() => expect(mocks.createCampaign).toHaveBeenCalledTimes(1));
    const [payload] = mocks.createCampaign.mock.calls[0];
    expect(payload.created_by).toBe('Ana Souza');
    expect(payload.name).toBe('Campanha de teste');
  });
});
