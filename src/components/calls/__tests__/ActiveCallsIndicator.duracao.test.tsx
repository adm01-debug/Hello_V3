import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/hooks/useHoldReminder', () => ({ useHoldReminder: () => ({ alertedCalls: new Set(), callsOnHold: [] }) }));
vi.mock('../HoldReminderSettings', () => ({ HoldReminderSettings: () => null }));
vi.mock('../TransferCallDialog', () => ({ TransferCallDialog: () => null }));

import { TooltipProvider } from '@/components/ui/tooltip';
import type { CallSession } from '@/hooks/useMultiChannelCall';
import { ActiveCallsIndicator } from '../ActiveCallsIndicator';

describe('ActiveCallsIndicator', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-31T12:01:05Z')); });
  afterEach(() => { vi.useRealTimers(); });

  it('mostra o tempo de cada chamada e continua contando', () => {
    // Formato real do contexto: a chamada chega sem `duration`.
    const chamada = {
      id: 'c1', channel: 'sip', status: 'active', phoneNumber: '11999998888',
      startedAt: new Date('2026-12-31T12:00:00Z'), totalHoldTime: 0, holdCount: 0,
      isOnHold: false, isInConference: false, isTransferring: false, transcripts: [],
    } as unknown as CallSession;
    const nada = vi.fn();
    render(
      <TooltipProvider>
        <ActiveCallsIndicator
          activeCalls={[chamada]} activeCallId="c1" conference={null}
          onSwitchCall={nada} onEndCall={nada} onToggleHold={nada} onStartConference={nada} onAddToConference={nada}
          onRemoveFromConference={nada} onEndConference={nada} onTransferCall={nada} onCompleteTransfer={nada} onCancelTransfer={nada}
        />
      </TooltipProvider>,
    );
    fireEvent.click(screen.getAllByRole('button')[0]);
    expect(screen.getByText('1:05')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(2000); });
    expect(screen.getByText('1:07')).toBeInTheDocument();
  });
});
