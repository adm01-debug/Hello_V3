import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const callCtx = {
  activeCalls: [] as Array<Record<string, unknown>>,
  activeCallId: null as string | null,
  currentSession: null as { id: string } | null,
  toggleHold: vi.fn(),
};
const parkCall = { mutate: vi.fn(), isPending: false, isError: false, error: null };
const retrieveCall = { mutate: vi.fn(), isPending: false, isError: false, error: null };

vi.mock('@/hooks/usePageTitle', () => ({ usePageTitle: () => undefined }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ hasRole: () => true }) }));
vi.mock('@/contexts/CallContext', () => ({ useCallContext: () => callCtx }));

vi.mock('@/hooks/useCallPark', () => ({
  useCallPark: () => ({
    orbits: [
      {
        id: 'o1',
        name: 'Orbita A',
        description: null,
        slot_start: 1,
        slot_end: 3,
        park_timeout_seconds: 120,
        is_active: true,
      },
    ],
    parkedCalls: [],
    parkedByOrbit: new Map(),
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
    createOrbit: { mutate: vi.fn(), isPending: false, isError: false, error: null },
    updateOrbit: { mutate: vi.fn(), isPending: false, isError: false, error: null },
    deleteOrbit: { mutate: vi.fn(), isPending: false, isError: false, error: null },
    parkCall,
    retrieveCall,
    expireOverdue: { mutate: vi.fn(), isPending: false, isError: false, error: null },
  }),
}));

vi.mock('@/components/park/ParkOrbitCard', () => ({
  ParkOrbitCard: ({ orbit, onPark }: { orbit: { id: string; name: string }; onPark: (o: unknown, s: number) => void }) => (
    <button type="button" onClick={() => onPark(orbit, 1)}>
      Estacionar em {orbit.name}
    </button>
  ),
}));

vi.mock('@/components/park/ParkOrbitFormDialog', () => ({
  ParkOrbitFormDialog: () => null,
}));

vi.mock('@/components/park/ParkCallDialog', () => ({
  ParkCallDialog: ({
    open,
    onConfirm,
  }: {
    open: boolean;
    onConfirm: (input: { contactName: string | null; contactPhone: string | null; notes: string | null }) => void;
  }) =>
    open ? (
      <button
        type="button"
        onClick={() => onConfirm({ contactName: null, contactPhone: null, notes: 'retornar amanha' })}
      >
        Confirmar estacionamento
      </button>
    ) : null,
}));

import CallPark from '../CallPark';

describe('CallPark — estacionar chamada viva', () => {
  beforeEach(() => {
    parkCall.mutate.mockReset();
    callCtx.toggleHold.mockReset();
    callCtx.activeCalls = [];
    callCtx.activeCallId = null;
    callCtx.currentSession = null;
  });

  it('coloca a chamada ativa em espera e grava a sessao da chamada na vaga', async () => {
    callCtx.activeCalls = [
      {
        id: 'c1',
        status: 'active',
        isOnHold: false,
        contactName: 'Maria',
        phoneNumber: '11999998888',
        dbSessionId: 'db-1',
      },
    ];
    callCtx.activeCallId = 'c1';
    render(<CallPark />);

    fireEvent.click(screen.getByRole('button', { name: /Estacionar em Orbita A/ }));
    fireEvent.click(screen.getByRole('button', { name: /Confirmar estacionamento/ }));

    await waitFor(() => expect(callCtx.toggleHold).toHaveBeenCalledWith('c1'));
    expect(parkCall.mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        orbitId: 'o1',
        slotNumber: 1,
        contactName: 'Maria',
        contactPhone: '11999998888',
        callSessionId: 'db-1',
        notes: 'retornar amanha',
      }),
      expect.any(Object),
    );
  });

  it('nao mexe no hold quando nao ha chamada ativa', () => {
    render(<CallPark />);

    fireEvent.click(screen.getByRole('button', { name: /Estacionar em Orbita A/ }));
    fireEvent.click(screen.getByRole('button', { name: /Confirmar estacionamento/ }));

    expect(callCtx.toggleHold).not.toHaveBeenCalled();
    expect(parkCall.mutate).toHaveBeenCalledWith(
      expect.objectContaining({ callSessionId: null }),
      expect.any(Object),
    );
  });
});
