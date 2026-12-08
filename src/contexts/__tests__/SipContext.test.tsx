import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SipProvider, useSipContext } from '../SipContext';

const engine = vi.hoisted(() => ({ toggleMute: vi.fn(), toggleHold: vi.fn(), transferCall: vi.fn() }));
const state = vi.hoisted(() => ({
  activeCalls: [] as Array<Record<string, unknown>>,
  activeCallId: null as string | null,
  cancelTransfer: vi.fn(),
}));

vi.mock('@/hooks/useSipCall', () => ({
  useSipCall: () => ({ ...engine, isRegistered: true, status: 'registered' }),
}));
vi.mock('@/contexts/CallContext', () => ({ useCallContext: () => state }));

function Consumidor() {
  const sip = useSipContext();
  return <span>{sip.status}</span>;
}

function renderProvider() {
  return render(
    <SipProvider>
      <Consumidor />
    </SipProvider>,
  );
}

describe('SipProvider', () => {
  beforeEach(() => {
    engine.toggleMute.mockReset();
    engine.toggleHold.mockReset();
    engine.transferCall.mockReset();
    state.cancelTransfer.mockReset();
    state.activeCalls = [];
    state.activeCallId = null;
  });

  it('exp?e o motor compartilhado para os filhos', () => {
    renderProvider();
    expect(screen.getByText('registered')).toBeInTheDocument();
  });

  it('aplica mute pedido no estado da chamada SIP', () => {
    state.activeCalls = [{ id: 'c1', channel: 'sip', isMuted: true, isOnHold: false }];
    state.activeCallId = 'c1';
    renderProvider();
    expect(engine.toggleMute).toHaveBeenCalledWith(true);
  });

  it('aplica espera pedida no estado da chamada SIP', () => {
    state.activeCalls = [{ id: 'c1', channel: 'sip', isMuted: false, isOnHold: true }];
    state.activeCallId = 'c1';
    renderProvider();
    expect(engine.toggleHold).toHaveBeenCalledWith(true);
  });

  it('n?o mexe no SIP quando a chamada ? de outro canal', () => {
    state.activeCalls = [{ id: 'c1', channel: 'wavoip', isMuted: true, isOnHold: true }];
    state.activeCallId = 'c1';
    renderProvider();
    expect(engine.toggleMute).not.toHaveBeenCalled();
    expect(engine.toggleHold).not.toHaveBeenCalled();
  });

  // Item 073: o destino escolhido no painel tem de chegar ao PBX.
  it('manda o destino da transferencia para o SIP', () => {
    state.activeCalls = [{
      id: 'c1', channel: 'sip', isMuted: false, isOnHold: true,
      isTransferring: true, transferTarget: { type: 'agent', phoneNumber: '(11) 98888-7777' },
    }];
    state.activeCallId = 'c1';
    renderProvider();
    expect(engine.transferCall).toHaveBeenCalledWith('(11) 98888-7777');
  });

  it('reverte a transferencia quando a operadora recusa', () => {
    engine.transferCall.mockImplementation(() => { throw new Error('A operadora recusou a transferencia'); });
    state.activeCalls = [{
      id: 'c1', channel: 'sip', isMuted: false, isOnHold: true,
      isTransferring: true, transferTarget: { type: 'external', phoneNumber: '11988887777' },
    }];
    state.activeCallId = 'c1';
    renderProvider();
    expect(state.cancelTransfer).toHaveBeenCalledWith('c1');
  });

  it('nao envia transferencia quando a chamada nao esta transferindo', () => {
    state.activeCalls = [{ id: 'c1', channel: 'sip', isMuted: false, isOnHold: false, transferTarget: { type: 'agent', phoneNumber: '1234' } }];
    state.activeCallId = 'c1';
    renderProvider();
    expect(engine.transferCall).not.toHaveBeenCalled();
  });

  it('exige o provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Consumidor />)).toThrow(/SipProvider/);
    spy.mockRestore();
  });
});
