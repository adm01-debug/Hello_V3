import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { PredictiveDialerPanel } from '../PredictiveDialerPanel';

const deleteCampaign = vi.fn().mockResolvedValue(true);

const campanha = {
  id: 'c1', name: 'Black Friday', description: null, status: 'active' as const,
  total_contacts: 10, completed_contacts: 4, successful_contacts: 2,
  created_at: '2026-12-01T12:00:00Z', pacing_mode: 'auto' as const,
};

vi.mock('@/hooks/usePredictiveDialer', () => ({
  usePredictiveDialer: () => ({
    campaigns: [campanha], queue: [], isDialing: false, currentCall: null, isLoading: false,
    fetchQueue: vi.fn(), startCampaign: vi.fn(), pauseCampaign: vi.fn(), completeCall: vi.fn(),
    deleteCampaign, removeFromQueue: vi.fn(), setPriority: vi.fn(), setActiveCampaign: vi.fn(),
    endActiveCall: vi.fn(),
  }),
}));
vi.mock('@/hooks/useDNCCompliance', () => ({ useDNCCompliance: () => ({ preDialCheck: vi.fn() }) }));
vi.mock('../CreateCampaignDialog', () => ({ CreateCampaignDialog: () => null }));
vi.mock('../DialerControlPanel', () => ({ DialerControlPanel: () => null }));
vi.mock('../AddContactsDialog', () => ({ AddContactsDialog: () => null }));

describe('PredictiveDialerPanel — exclusao de campanha', () => {
  beforeEach(() => deleteCampaign.mockClear());

  it('excluir pelo menu pede confirmacao em vez de apagar na hora', async () => {
    render(<PredictiveDialerPanel />);
    const gatilho = screen.getByLabelText('Mais opções da chamada');
    gatilho.focus();
    fireEvent.keyDown(gatilho, { key: 'Enter' });
    fireEvent.click(await screen.findByText('Excluir'));

    expect(await screen.findByText(/Excluir a campanha "Black Friday"\?/)).toBeTruthy();
    expect(screen.getByText(/Sao 10 contatos/)).toBeTruthy();
    expect(deleteCampaign).not.toHaveBeenCalled();
  });

  it('cancelar mantem a campanha e nao chama o banco', async () => {
    render(<PredictiveDialerPanel />);
    const gatilho = screen.getByLabelText('Mais opções da chamada');
    gatilho.focus();
    fireEvent.keyDown(gatilho, { key: 'Enter' });
    fireEvent.click(await screen.findByText('Excluir'));
    fireEvent.click(await screen.findByText('Cancelar'));

    await waitFor(() => expect(screen.queryByText(/Excluir a campanha/)).toBeNull());
    expect(deleteCampaign).not.toHaveBeenCalled();
  });

  it('confirmar exclui exatamente a campanha escolhida', async () => {
    render(<PredictiveDialerPanel />);
    const gatilho = screen.getByLabelText('Mais opções da chamada');
    gatilho.focus();
    fireEvent.keyDown(gatilho, { key: 'Enter' });
    fireEvent.click(await screen.findByText('Excluir'));
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir campanha' }));

    await waitFor(() => expect(deleteCampaign).toHaveBeenCalledWith('c1'));
  });
});
