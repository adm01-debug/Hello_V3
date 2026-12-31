import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

const resposta = vi.hoisted(() => ({ data: [] as unknown[] | null, error: null as unknown }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: () => ({ select: () => ({ order: () => Promise.resolve(resposta) }) }) },
}));

import { TransferCallDialog } from '../TransferCallDialog';

const montar = () => {
  const onTransfer = vi.fn();
  const onOpenChange = vi.fn();
  render(<TransferCallDialog open onOpenChange={onOpenChange} callId="c1" onTransfer={onTransfer} />);
  return { onTransfer, onOpenChange };
};

describe('TransferCallDialog', () => {
  beforeEach(() => {
    resposta.error = null;
    resposta.data = [
      { id: '1', name: 'Ana Souza', extension: '201', status: 'available', department: 'Vendas' },
      { id: '2', name: 'Bruno Lima', extension: '202', status: 'offline', department: 'Suporte' },
    ];
  });

  it('transfere para o ramal do colega escolhido', async () => {
    const { onTransfer, onOpenChange } = montar();
    expect(screen.getByRole('button', { name: 'Transferir' })).toBeDisabled();
    fireEvent.click(await screen.findByRole('button', { name: /Ana Souza/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Transferir' }));
    expect(onTransfer).toHaveBeenCalledWith('c1', { type: 'agent', phoneNumber: '201', name: 'Ana Souza' }, 'blind');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('nao deixa escolher colega indisponivel e busca por departamento', async () => {
    montar();
    expect(await screen.findByRole('button', { name: /Bruno Lima/ })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Buscar colega'), { target: { value: 'suporte' } });
    expect(screen.queryByRole('button', { name: /Ana Souza/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Bruno Lima/ })).toBeInTheDocument();
  });

  it('continua transferindo para um numero de fora', () => {
    const { onTransfer } = montar();
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Número' }));
    fireEvent.change(screen.getByLabelText('Número de Destino'), { target: { value: '11999998888' } });
    fireEvent.click(screen.getByRole('button', { name: 'Transferir' }));
    expect(onTransfer).toHaveBeenCalledWith('c1', { type: 'external', phoneNumber: '11999998888', name: undefined }, 'blind');
  });

  it('avisa quando a lista de colegas nao carrega', async () => {
    resposta.data = null;
    resposta.error = { message: 'falhou' };
    montar();
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar os colegas');
  });
});
