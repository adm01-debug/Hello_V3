import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { DialerControlPanel } from '../DialerControlPanel';

const mocks = vi.hoisted(() => ({
  toggleMute: vi.fn(),
  toggleHold: vi.fn(),
  error: vi.fn(),
}));

vi.mock('@/contexts/SipContext', () => ({
  useSipContext: () => ({ toggleMute: mocks.toggleMute, toggleHold: mocks.toggleHold }),
}));
vi.mock('sonner', () => ({ toast: { error: mocks.error, success: vi.fn() } }));
vi.mock('../AddContactsDialog', () => ({ AddContactsDialog: () => null }));

const chamada = { id: 'q1', name: 'Ana', phone: '+5511999999999' };

function montar() {
  return render(
    <DialerControlPanel
      currentCall={chamada as never}
      isDialing
      callTimer={12}
      campaignId="c1"
      pendingCount={3}
      onStartCampaign={vi.fn()}
      onPauseCampaign={vi.fn()}
      onCompleteCall={vi.fn()}
    />,
  );
}

describe('DialerControlPanel — falha ao mudar o audio', () => {
  beforeEach(() => { mocks.toggleMute.mockReset(); mocks.toggleHold.mockReset(); mocks.error.mockClear(); });

  it('mostra o erro e desfaz o mudo quando o telefone recusa', async () => {
    mocks.toggleMute.mockImplementation(() => { throw new Error('sem sessao SIP'); });
    montar();

    fireEvent.click(screen.getByLabelText('Ativar o mudo'));

    expect((await screen.findByRole('alert')).textContent).toContain('sem sessao SIP');
    await waitFor(() => expect(screen.getByLabelText('Ativar o mudo')).toBeTruthy());
    expect(mocks.error).toHaveBeenCalled();
  });

  it('mostra o erro na espera e nao marca a chamada como em espera', async () => {
    mocks.toggleHold.mockImplementation(() => { throw new Error('recusado pelo PBX'); });
    montar();

    fireEvent.click(screen.getByLabelText('Colocar a chamada em espera'));

    expect((await screen.findByRole('alert')).textContent).toContain('recusado pelo PBX');
    expect(screen.queryByText('Em Espera')).toBeNull();
  });

  it('sem erro muda o mudo e nao mostra alerta', () => {
    montar();
    fireEvent.click(screen.getByLabelText('Ativar o mudo'));

    expect(mocks.toggleMute).toHaveBeenCalledWith(true);
    expect(screen.getByText('Mudo')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});