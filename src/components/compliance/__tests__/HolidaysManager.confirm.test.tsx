import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const deleteEq = vi.fn().mockResolvedValue({ error: null });
let linhas: unknown[] = [];

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({ order: () => Promise.resolve({ data: linhas, error: null }) }),
      delete: () => ({ eq: deleteEq }),
      insert: () => Promise.resolve({ error: null }),
    }),
  },
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { HolidaysManager } from '../HolidaysManager';

function renderHolidays() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <HolidaysManager />
    </QueryClientProvider>,
  );
}

describe('HolidaysManager — confirmação de exclusão (etapa 278)', () => {
  beforeEach(() => {
    deleteEq.mockClear();
    linhas = [{ id: 'h1', name: 'Natal', holiday_date: '2026-12-25', recurring: true, region_code: null }];
  });

  it('o botão de excluir abre diálogo nomeando o feriado, sem apagar direto', async () => {
    renderHolidays();
    const botao = await screen.findByRole('button', { name: /Excluir o feriado Natal/i });
    botao.click();
    const dialogo = await screen.findByRole('alertdialog');
    expect(dialogo.textContent).toMatch(/Natal/);
    expect(dialogo.textContent).toMatch(/não poderá ser recuperada|sairá do calendário/i);
    expect(deleteEq).not.toHaveBeenCalled();
  });

  it('cancelar não apaga nada', async () => {
    renderHolidays();
    (await screen.findByRole('button', { name: /Excluir o feriado Natal/i })).click();
    const cancelar = await screen.findByRole('button', { name: /Cancelar/i });
    cancelar.click();
    await waitFor(() => expect(deleteEq).not.toHaveBeenCalled());
  });
});