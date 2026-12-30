import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import PredictiveDialer from '../PredictiveDialer';

const mocks = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn(), refetchPacing: vi.fn() }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: mocks.from, rpc: mocks.rpc },
}));

vi.mock('@/hooks/usePredictivePacing', () => ({
  useCampaignPacing: () => ({ data: undefined, isError: false, isLoading: false, refetch: mocks.refetchPacing }),
  useApplyPacingNow: () => ({ mutate: vi.fn(), isPending: false }),
}));

function filaDeCampanhas(resultado: { data: unknown; error: unknown }) {
  const builder: Record<string, unknown> = {};
  for (const nome of ['select', 'eq', 'order']) builder[nome] = () => builder;
  builder.then = (ok: (v: unknown) => unknown, falha: (e: unknown) => unknown) =>
    Promise.resolve(resultado).then(ok, falha);
  mocks.from.mockReturnValue(builder);
}

function montar() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <PredictiveDialer />
    </QueryClientProvider>,
  );
}

describe('PredictiveDialer — falha de leitura', () => {
  beforeEach(() => { mocks.from.mockReset(); mocks.rpc.mockReset(); mocks.refetchPacing.mockReset(); });

  it('avisa a falha em vez de dizer que nao ha campanha', async () => {
    filaDeCampanhas({ data: null, error: { message: 'permissao negada' } });
    montar();

    expect(await screen.findByText('Não foi possível ler as campanhas preditivas', {}, { timeout: 6000 })).toBeTruthy();
    expect(screen.queryByText('Nenhuma campanha preditiva cadastrada.')).toBeNull();
  });

  it('tentar de novo le a campanha outra vez', async () => {
    filaDeCampanhas({ data: null, error: { message: 'permissao negada' } });
    montar();
    await screen.findByText('Não foi possível ler as campanhas preditivas', {}, { timeout: 6000 });
    const antes = mocks.from.mock.calls.length;

    filaDeCampanhas({ data: [], error: null });
    fireEvent.click(screen.getByRole('button', { name: /Tentar de novo/ }));

    await waitFor(() => expect(mocks.from.mock.calls.length).toBeGreaterThan(antes), { timeout: 6000 });
    expect(await screen.findByText('Nenhuma campanha preditiva cadastrada.', {}, { timeout: 6000 })).toBeTruthy();
  });

  it('sem falha e sem campanha continua dizendo que nao ha campanha', async () => {
    filaDeCampanhas({ data: [], error: null });
    montar();
    expect(await screen.findByText('Nenhuma campanha preditiva cadastrada.')).toBeTruthy();
  });
});