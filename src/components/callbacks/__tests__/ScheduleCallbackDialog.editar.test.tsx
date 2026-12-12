import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const mocks = vi.hoisted(() => ({
  updateCallback: vi.fn(),
  createCallback: vi.fn(),
  onOpenChange: vi.fn(),
  callback: {
    id: 'cb-9',
    contact_id: null,
    caller_name: 'Joana Prado',
    caller_phone: '+5511988887777',
    scheduled_at: new Date(Date.now() + 86_400_000).toISOString(),
    notes: 'Falar sobre renovacao',
    status: 'pending',
    priority: 'high',
    assigned_agent: 'Ana',
    created_by: null,
    completed_at: null,
    created_at: '2026-11-25T10:00:00.000Z',
    updated_at: '2026-11-25T10:00:00.000Z',
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuthContext: () => ({ profile: { id: 'u-1', email: 'ana@promo.test', full_name: 'Ana Souza', role: 'agent', agent_id: null } }),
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

import { ScheduleCallbackDialog } from '../ScheduleCallbackDialog';

beforeEach(() => {
  vi.clearAllMocks();
  mocks.updateCallback.mockResolvedValue(mocks.callback);
  mocks.createCallback.mockResolvedValue(mocks.callback);
});

describe('ScheduleCallbackDialog - modo edicao', () => {
  it('preenche o formulario com os dados do retorno existente', () => {
    render(
      <ScheduleCallbackDialog callback={mocks.callback} open onOpenChange={mocks.onOpenChange} />,
    );

    expect(screen.getByText('Editar callback')).toBeInTheDocument();
    expect(screen.getByLabelText(/Nome/)).toHaveValue('Joana Prado');
    expect(screen.getByLabelText(/Telefone/)).toHaveValue('+5511988887777');
    expect(screen.getByLabelText(/Observa/)).toHaveValue('Falar sobre renovacao');
    expect(screen.getByRole('button', { name: /Salvar/ })).toBeInTheDocument();
  });

  it('salva pelo updateCallback com o id do retorno e nao cria um novo', async () => {
    render(
      <ScheduleCallbackDialog callback={mocks.callback} open onOpenChange={mocks.onOpenChange} />,
    );

    fireEvent.change(screen.getByLabelText(/Nome/), { target: { value: 'Joana P. Silva' } });
    fireEvent.click(screen.getByRole('button', { name: /Salvar/ }));

    await waitFor(() => expect(mocks.updateCallback).toHaveBeenCalledTimes(1));

    const [id, payload] = mocks.updateCallback.mock.calls[0];
    expect(id).toBe('cb-9');
    expect(payload).toMatchObject({
      caller_name: 'Joana P. Silva',
      caller_phone: '+5511988887777',
    });
    expect(new Date(payload.scheduled_at).toString()).not.toBe('Invalid Date');
    expect(mocks.createCallback).not.toHaveBeenCalled();
    expect(mocks.onOpenChange).toHaveBeenCalledWith(false);
  });

  it('mantem o caminho de criacao quando nao recebe callback', async () => {
    render(<ScheduleCallbackDialog open onOpenChange={mocks.onOpenChange} />);

    expect(screen.getByText('Agendar Callback')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Nome/), { target: { value: 'Novo Contato' } });
    fireEvent.change(screen.getByLabelText(/Telefone/), { target: { value: '+5511900000000' } });
    fireEvent.click(screen.getByRole('button', { name: /^Agendar$/ }));

    await waitFor(() => expect(mocks.createCallback).toHaveBeenCalledTimes(1));
    expect(mocks.updateCallback).not.toHaveBeenCalled();
  });
});
