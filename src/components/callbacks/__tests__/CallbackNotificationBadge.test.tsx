import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const banco = vi.hoisted(() => ({
  retornos: [] as Array<Record<string, unknown>>,
  ate: '',
  concluidos: [] as string[],
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => {
        const c: Record<string, unknown> = {};
        c.eq = () => c;
        c.order = () => c;
        c.lte = (_: string, ate: string) => { banco.ate = ate; return c; };
        c.limit = () => Promise.resolve({ data: banco.retornos, count: banco.retornos.length, error: null });
        return c;
      },
      update: () => ({
        eq: (_: string, id: string) => ({
          select: () => {
            banco.concluidos.push(id);
            banco.retornos = banco.retornos.filter((r) => r.id !== id);
            return Promise.resolve({ data: [{ id }], error: null });
          },
        }),
      }),
    }),
  },
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { CallbackNotificationBadge } from '../CallbackNotificationBadge';

function Onde() {
  const l = useLocation();
  return <output>{JSON.stringify([l.pathname + l.search, l.state])}</output>;
}
const abrir = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={['/contacts']}><CallbackNotificationBadge /><Onde /></MemoryRouter>
    </QueryClientProvider>,
  );

describe('CallbackNotificationBadge', () => {
  beforeEach(() => {
    banco.concluidos = [];
    banco.retornos = [
      { id: 'r1', caller_name: 'Ana', caller_phone: '+5511999990000', scheduled_at: new Date(Date.now() - 3_600_000).toISOString() },
      { id: 'r2', caller_name: 'Beto', caller_phone: '+5511888880000', scheduled_at: new Date(Date.now() + 600_000).toISOString() },
    ];
  });

  it('avisa dos atrasados e dos proximos 30 minutos, e liga pelo discador', async () => {
    abrir();
    fireEvent.click(await screen.findByLabelText('Retornos na hora: 2'));
    expect(screen.getAllByText('Atrasado')).toHaveLength(1);
    const minutos = (new Date(banco.ate).getTime() - Date.now()) / 60_000;
    expect(minutos).toBeGreaterThan(29);
    expect(minutos).toBeLessThanOrEqual(30);

    fireEvent.click(screen.getByLabelText('Ligar para Ana'));
    expect(screen.getByRole('status').textContent).toBe('["/?number=%2B5511999990000&nome=Ana",{"autoDial":true}]');
  });

  it('concluir grava no banco e some da lista', async () => {
    abrir();
    fireEvent.click(await screen.findByLabelText('Retornos na hora: 2'));
    fireEvent.click(screen.getByLabelText('Concluir o retorno de Ana'));
    await waitFor(() => expect(screen.queryByText('Ana')).toBeNull());
    expect(banco.concluidos).toEqual(['r1']);
  });

  it('nao ocupa o cabecalho quando nao ha retorno na hora', async () => {
    banco.retornos = [];
    abrir();
    await waitFor(() => expect(banco.ate).not.toBe(''));
    expect(screen.queryByRole('button')).toBeNull();
  });
});
