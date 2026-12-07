import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Status from '../Status';
import { supabase } from '@/integrations/supabase/client';

// A pagina chama as RPCs status_trunk_daily / status_webhook_daily (etapa 240):
// cada uma devolve no maximo uma linha por dia.
const rpcData: Record<string, { dia: string; ok: number; total: number }[]> = {};
const rpcError: Record<string, { message: string } | null> = {};

function hoje(): string {
  return new Date().toISOString().slice(0, 10);
}

// vi.fn dentro do factory: o vi.mock e hoisted e roda antes dos imports, entao
// nao pode fechar sobre as variaveis de modulo acima.
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: vi.fn((fn: string) =>
      Promise.resolve({ data: rpcData[fn] ?? [], error: rpcError[fn] ?? null })
    ),
  },
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <Status />
    </MemoryRouter>
  );
}

describe('Status — sem medição (E092)', () => {
  afterEach(() => {
    rpcData.status_trunk_daily = [];
    rpcData.status_webhook_daily = [];
    delete rpcError.status_trunk_daily;
    delete rpcError.status_webhook_daily;
    vi.mocked(supabase.rpc).mockClear();
  });

  beforeEach(() => {
    rpcData.status_trunk_daily = [];
    rpcData.status_webhook_daily = [];
    delete rpcError.status_trunk_daily;
    delete rpcError.status_webhook_daily;
  });

  it('mostra "Sem medição" quando as tabelas estão vazias', async () => {
    renderPage();
    await waitFor(() => expect(screen.getByText(/Sem medição no período/i)).toBeInTheDocument());
    expect(screen.getAllByText('Sem medição').length).toBeGreaterThan(0);
  });

  it('mostra "Todos os sistemas operacionais" quando há amostras saudáveis', async () => {
    rpcData.status_trunk_daily = [{ dia: hoje(), ok: 10, total: 10 }];
    rpcData.status_webhook_daily = [{ dia: hoje(), ok: 10, total: 10 }];
    renderPage();
    expect(await screen.findByText(/Todos os sistemas operacionais/i)).toBeInTheDocument();
    expect(screen.getAllByText('100.00%')).toHaveLength(2);
  });
});

describe('Status — erro no carregamento (E093)', () => {
  beforeEach(() => {
    // nao usar vi.clearAllMocks(): o mock e hoisted e o `describe` seguinte
    // precisa dele inteiro (limpar zera a implementacao devolvida pelo factory).
    rpcData.status_trunk_daily = [];
    rpcData.status_webhook_daily = [];
    delete rpcError.status_trunk_daily;
    delete rpcError.status_webhook_daily;
    vi.mocked(supabase.rpc).mockClear();
  });

  it('sai do spinner e mostra mensagem de erro quando a consulta falha', async () => {
    rpcError.status_trunk_daily = { message: 'Falha de RLS' };
    renderPage();
    await waitFor(() => expect(screen.getByText(/Não foi possível carregar o status/i)).toBeInTheDocument());
  });
});

describe('Status — agregacao no banco (etapa 240)', () => {
  beforeEach(() => {
    rpcData.status_trunk_daily = [];
    rpcData.status_webhook_daily = [];
    delete rpcError.status_trunk_daily;
    delete rpcError.status_webhook_daily;
  });

  it('consulta as duas RPCs diarias em vez de baixar as tabelas', async () => {
    rpcData.status_trunk_daily = [{ dia: hoje(), ok: 9, total: 10 }];
    rpcData.status_webhook_daily = [{ dia: hoje(), ok: 5, total: 5 }];
    renderPage();
    await waitFor(() => expect(vi.mocked(supabase.rpc)).toHaveBeenCalledWith('status_trunk_daily', { p_days: 90 }));
    expect(vi.mocked(supabase.rpc)).toHaveBeenCalledWith('status_webhook_daily', { p_days: 90 });
    await waitFor(() => expect(screen.getByText('90.00%')).toBeInTheDocument());
    expect(screen.getByText('100.00%')).toBeInTheDocument();
    expect(screen.getByText(/Incidente em andamento/i)).toBeInTheDocument();
  });

  it('soma ok/total devolvidos pelo banco no percentual do periodo', async () => {
    rpcData.status_trunk_daily = [
      { dia: '2026-12-01', ok: 99, total: 100 },
      { dia: '2026-12-02', ok: 1, total: 100 },
    ];
    renderPage();
    await waitFor(() => expect(screen.getByText('50.00%')).toBeInTheDocument());
  });
});

describe('Status - janela de dias em UTC (fuso de Sao Paulo)', () => {
  beforeEach(() => {
    rpcData.status_trunk_daily = [];
    rpcData.status_webhook_daily = [];
    delete rpcError.status_trunk_daily;
    delete rpcError.status_webhook_daily;
    vi.mocked(supabase.rpc).mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('conta a amostra do dia de hoje no dia UTC de hoje, nao no dia seguinte', async () => {
    // 01:00Z de 06/12 = 22:00 de 05/12 em Sao Paulo. Com a chave em meia-noite
    // LOCAL a ultima coluna da janela caia em 05/12 e a amostra de hoje (que o
    // banco devolve por dia UTC) nao era encontrada.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-06T01:00:00Z'));
    const at = '2026-12-06';
    rpcData.status_trunk_daily = [{ dia: at, ok: 1, total: 1 }];
    rpcData.status_webhook_daily = [{ dia: at, ok: 1, total: 1 }];
    const { container } = renderPage();
    await waitFor(() => expect(screen.getAllByText('100.00%')).toHaveLength(2));
    const titulos = Array.from(container.querySelectorAll('[title]')).map((e) => e.getAttribute('title'));
    expect(titulos[titulos.length - 1]).toBe(`${at}: 1/1 ok`);
    expect(screen.getAllByText('sem incidentes')).toHaveLength(2);
  });
});
