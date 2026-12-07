import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SipProvider, useSipContext } from '../SipContext';

const engine = vi.hoisted(() => ({ toggleMute: vi.fn(), toggleHold: vi.fn() }));
const state = vi.hoisted(() => ({
  activeCalls: [] as Array<Record<string, unknown>>,
  activeCallId: null as string | null,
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

  it('exige o provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Consumidor />)).toThrow(/SipProvider/);
    spy.mockRestore();
  });
});
