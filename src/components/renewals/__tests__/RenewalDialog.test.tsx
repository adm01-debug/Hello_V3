import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { RenewalDialog } from '../RenewalDialog';
import type { Renewal } from '@/hooks/useRenewals';

const renewal = {
  id: 'r1',
  account_id: 'a1',
  renewal_type: 'expansion',
  current_value: 1200,
  proposed_value: 2400,
  probability: 70,
  status: 'open',
  due_date: '2027-01-15',
  closed_at: null,
  owner_agent_name: 'Ana',
  notes: 'Negociando',
  loss_reason: null,
  metadata: {},
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
} as unknown as Renewal;

const accounts = [{ id: 'a1', name: 'Acme' }] as never;

describe('RenewalDialog', () => {
  it('edita a partir da renovacao e envia o payload normalizado', async () => {
    const onSubmit = vi.fn().mockResolvedValue(true);
    render(
      <RenewalDialog
        open
        onOpenChange={vi.fn()}
        accounts={accounts}
        renewal={renewal}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit).toHaveBeenCalledWith({
      account_id: 'a1',
      renewal_type: 'expansion',
      current_value: 1200,
      proposed_value: 2400,
      probability: 70,
      status: 'open',
      due_date: '2027-01-15',
      owner_agent_name: 'Ana',
      notes: 'Negociando',
      closed_at: null,
    });
  });

  it('status terminal preenche closed_at, porque o campo existia e nada o gravava', async () => {
    const onSubmit = vi.fn().mockResolvedValue(true);
    render(
      <RenewalDialog
        open
        onOpenChange={vi.fn()}
        accounts={accounts}
        renewal={{ ...renewal, status: 'won' }}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const payload = onSubmit.mock.calls[0][0];
    expect(typeof payload.closed_at).toBe('string');
    expect(Number.isNaN(Date.parse(payload.closed_at))).toBe(false);
  });

  it('reabrir uma renovacao ja fechada limpa closed_at', async () => {
    const onSubmit = vi.fn().mockResolvedValue(true);
    render(
      <RenewalDialog
        open
        onOpenChange={vi.fn()}
        accounts={accounts}
        renewal={{ ...renewal, status: 'open', closed_at: '2026-11-01T10:00:00Z' }}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0].closed_at).toBeNull();
  });

  it('nao envia sem conta nem vencimento', async () => {
    const onSubmit = vi.fn();
    render(
      <RenewalDialog
        open
        onOpenChange={vi.fn()}
        accounts={accounts}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Criar renovacao' }));

    await waitFor(() => expect(screen.getByText('Informe a conta')).toBeInTheDocument());
    expect(screen.getByText('Informe o vencimento')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('probabilidade fora de 0..100 barra o envio', async () => {
    const onSubmit = vi.fn();
    render(
      <RenewalDialog
        open
        onOpenChange={vi.fn()}
        accounts={accounts}
        renewal={{ ...renewal, probability: 150 }}
        onSubmit={onSubmit}
      />,
    );

    const probabilidade = screen.getByLabelText('Probabilidade (%)') as HTMLInputElement;
    expect(probabilidade.max).toBe('100');
    expect(probabilidade.checkValidity()).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    await Promise.resolve();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('mantem o dialogo aberto quando a gravacao falha', async () => {
    const onSubmit = vi.fn().mockResolvedValue(false);
    const onOpenChange = vi.fn();
    render(
      <RenewalDialog
        open
        onOpenChange={onOpenChange}
        accounts={accounts}
        renewal={renewal}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});
