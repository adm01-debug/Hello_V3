import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const mocks = vi.hoisted(() => ({
  createCallback: vi.fn(),
  updateCallback: vi.fn(),
  onOpenChange: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() }),
}));

vi.mock('@/hooks/useScheduledCallbacks', () => ({
  useScheduledCallbacks: () => ({
    createCallback: mocks.createCallback,
    updateCallback: mocks.updateCallback,
  }),
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuthContext: () => ({ profile: { id: 'u-1', email: 'ana@promo.test', full_name: 'Ana Souza', role: 'agent', agent_id: null } }),
}));

import { ScheduleCallbackDialog } from '../ScheduleCallbackDialog';

beforeEach(() => {
  vi.clearAllMocks();
  mocks.createCallback.mockResolvedValue({ id: 'cb-novo' });
});

describe('ScheduleCallbackDialog - autor do agendamento', () => {
  it('grava quem agendou em vez de um nome ficticio', async () => {
    render(<ScheduleCallbackDialog open onOpenChange={mocks.onOpenChange} />);

    fireEvent.change(screen.getByLabelText(/Nome/), { target: { value: 'Novo Contato' } });
    fireEvent.change(screen.getByLabelText(/Telefone/), { target: { value: '+5511900000000' } });
    fireEvent.click(screen.getByRole('button', { name: /^Agendar$/ }));

    await waitFor(() => expect(mocks.createCallback).toHaveBeenCalledTimes(1));
    const [payload] = mocks.createCallback.mock.calls[0];
    expect(payload.created_by).toBe('Ana Souza');
  });
});
