import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { PredictiveDialerPanel } from '../PredictiveDialerPanel';
import { usePredictiveDialer } from '@/hooks/usePredictiveDialer';

const fetchCampaigns = vi.fn();

vi.mock('@/hooks/usePredictiveDialer', () => ({
  usePredictiveDialer: vi.fn(),
}));
vi.mock('@/hooks/useDNCCompliance', () => ({ useDNCCompliance: () => ({ preDialCheck: vi.fn() }) }));
vi.mock('../CreateCampaignDialog', () => ({ CreateCampaignDialog: () => null }));
vi.mock('../DialerControlPanel', () => ({ DialerControlPanel: () => null }));
vi.mock('../AddContactsDialog', () => ({ AddContactsDialog: () => null }));

const base = {
  campaigns: [], queue: [], isDialing: false, currentCall: null, isLoading: false,
  campaignsError: null, fetchCampaigns, fetchQueue: vi.fn(), startCampaign: vi.fn(),
  pauseCampaign: vi.fn(), completeCall: vi.fn(), deleteCampaign: vi.fn(),
  removeFromQueue: vi.fn(), setPriority: vi.fn(), setActiveCampaign: vi.fn(), endActiveCall: vi.fn(),
};

describe('PredictiveDialerPanel — falha de leitura das campanhas', () => {
  beforeEach(() => { fetchCampaigns.mockClear(); vi.mocked(usePredictiveDialer).mockReturnValue(base as never); });

  it('mostra a falha e nao diz que nao existe campanha', () => {
    vi.mocked(usePredictiveDialer).mockReturnValue({
      ...base, campaignsError: new Error('permissao negada'),
    } as never);

    render(<PredictiveDialerPanel />);

    expect(screen.getByRole('alert').textContent).toContain('Não foi possível ler as campanhas');
    expect(screen.queryByText('Nenhuma campanha criada')).toBeNull();
  });

  it('tentar de novo le a fila outra vez', async () => {
    vi.mocked(usePredictiveDialer).mockReturnValue({ ...base, campaignsError: new Error('x') } as never);
    render(<PredictiveDialerPanel />);

    fireEvent.click(screen.getByRole('button', { name: /Tentar de novo/ }));

    await waitFor(() => expect(fetchCampaigns).toHaveBeenCalledTimes(1));
  });

  it('sem falha continua dizendo que nao ha campanha criada', () => {
    render(<PredictiveDialerPanel />);
    expect(screen.getByText('Nenhuma campanha criada')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});