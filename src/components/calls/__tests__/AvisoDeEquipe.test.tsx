/** O gestor sem equipe precisa saber por que a tela encolheu; ninguém mais vê o aviso. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc } }));

import { AvisoDeEquipe } from '../AvisoDeEquipe';

const montar = (data: unknown, error: unknown = null) => {
  rpc.mockResolvedValue({ data, error });
  render(<QueryClientProvider client={new QueryClient()}><AvisoDeEquipe /></QueryClientProvider>);
};
beforeEach(() => vi.clearAllMocks());

describe('AvisoDeEquipe', () => {
  it('gestor ligado e sem equipe: falta o Departamento Pessoal informar', async () => {
    montar({ papel: 'supervisor', ligado: true, pessoas: 0 });
    expect(await screen.findByText('Você está vendo só as suas ligações')).toBeInTheDocument();
    expect(screen.getByText(/ainda não informou quem é da sua equipe/)).toBeInTheDocument();
  });

  it('gestor sem vínculo: pede para um administrador ligar', async () => {
    montar({ papel: 'supervisor', ligado: false, pessoas: 0 });
    expect(await screen.findByText(/Peça a um administrador/)).toBeInTheDocument();
  });

  it.each([
    ['gestor com equipe', { papel: 'supervisor', ligado: true, pessoas: 3 }, null],
    ['administrador', { papel: 'admin', ligado: false, pessoas: 0 }, null],
    ['atendente', { papel: 'agent', ligado: true, pessoas: 0 }, null],
    ['banco ainda sem a função', null, { code: 'PGRST202' }],
  ])('%s: sem aviso', async (_quem, data, error) => {
    montar(data, error);
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('minha_equipe'));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
