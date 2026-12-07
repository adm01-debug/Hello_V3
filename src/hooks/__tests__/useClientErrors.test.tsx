import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import {
  useClientErrors,
  useClientErrorStats,
  useResolveClientError,
  clientErrorTypeLabel,
  CLIENT_ERRORS_PAGE_SIZE,
} from '../useClientErrors';

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  select: vi.fn(),
  order: vi.fn(),
  range: vi.fn(),
  is: vi.fn(),
  ilike: vi.fn(),
  update: vi.fn(),
  eq: vi.fn(),
  gte: vi.fn(),
  getUser: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: mocks.from, auth: { getUser: mocks.getUser } },
}));

vi.mock('sonner', () => ({ toast: { success: mocks.success, error: mocks.error } }));

let qc: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

/** Encadeia os builders do PostgREST devolvendo o proprio objeto ate a promessa final. */
function chainable(final: Record<string, unknown>) {
  const obj: Record<string, unknown> = { ...final };
  for (const m of ['select', 'order', 'range', 'is', 'ilike', 'update', 'eq', 'gte']) {
    obj[m] = vi.fn(() => obj);
  }
  Object.assign(obj, final);
  return obj;
}

describe('clientErrorTypeLabel', () => {
  it('traduz os tipos conhecidos', () => {
    expect(clientErrorTypeLabel('error')).toBe('Erro');
    expect(clientErrorTypeLabel('unhandled-rejection')).toBe('Promise rejeitada');
    expect(clientErrorTypeLabel('react-component')).toBe('Erro de componente');
    expect(clientErrorTypeLabel('network-error')).toBe('Erro de rede');
  });

  it('tipo desconhecido aparece cru', () => {
    expect(clientErrorTypeLabel('novo-tipo')).toBe('novo-tipo');
  });
});

describe('useClientErrors', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  });

  it('pagina na primeira faixa e filtra so abertos por padrao', async () => {
    const q = chainable({ data: [{ id: 'e1' }], error: null, count: 1 });
    mocks.from.mockReturnValue(q);
    const { result } = renderHook(() => useClientErrors(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mocks.from).toHaveBeenCalledWith('client_errors');
    expect(q.order).toHaveBeenCalledWith('occurred_at', { ascending: false });
    expect(q.range).toHaveBeenCalledWith(0, CLIENT_ERRORS_PAGE_SIZE - 1);
    expect(q.is).toHaveBeenCalledWith('resolved_at', null);
    expect(result.current.data).toEqual({
      rows: [{ id: 'e1' }],
      total: 1,
      page: 0,
      pageSize: CLIENT_ERRORS_PAGE_SIZE,
    });
  });

  it('pagina 2 desloca a faixa do range', async () => {
    const q = chainable({ data: [], error: null, count: 60 });
    mocks.from.mockReturnValue(q);
    renderHook(() => useClientErrors({ page: 2 }), { wrapper });

    await waitFor(() => expect(q.range).toHaveBeenCalledWith(50, 74));
  });

  it('onlyOpen false nao restringe por resolved_at', async () => {
    const q = chainable({ data: [], error: null, count: 0 });
    mocks.from.mockReturnValue(q);
    renderHook(() => useClientErrors({ onlyOpen: false }), { wrapper });

    await waitFor(() => expect(mocks.from).toHaveBeenCalled());
    expect(q.is).not.toHaveBeenCalled();
  });

  it('filtro de rota usa ilike com curinga e ignora espacos', async () => {
    const q = chainable({ data: [], error: null, count: 0 });
    mocks.from.mockReturnValue(q);
    renderHook(() => useClientErrors({ route: '  /admin  ' }), { wrapper });

    await waitFor(() => expect(q.ilike).toHaveBeenCalledWith('route', '%/admin%'));
  });

  it('rota so com espacos nao filtra', async () => {
    const q = chainable({ data: [], error: null, count: 0 });
    mocks.from.mockReturnValue(q);
    renderHook(() => useClientErrors({ route: '   ' }), { wrapper });

    await waitFor(() => expect(mocks.from).toHaveBeenCalled());
    expect(q.ilike).not.toHaveBeenCalled();
  });

  it('count nulo vira total 0 e data nulo vira lista vazia', async () => {
    const q = chainable({ data: null, error: null, count: null });
    mocks.from.mockReturnValue(q);
    const { result } = renderHook(() => useClientErrors(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.rows).toEqual([]);
    expect(result.current.data?.total).toBe(0);
  });
});

describe('useClientErrorStats', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  });

  it('conta 24h e abertos em paralelo', async () => {
    const recent = chainable({ count: 7, error: null });
    const open = chainable({ count: 3, error: null });
    let call = 0;
    mocks.from.mockImplementation(() => (call++ === 0 ? recent : open));

    const { result } = renderHook(() => useClientErrorStats(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ last24h: 7, open: 3 });
    expect(recent.gte).toHaveBeenCalledWith('occurred_at', expect.any(String));
    expect(open.is).toHaveBeenCalledWith('resolved_at', null);
  });

  it('erro numa das contagens reprova a estatistica', async () => {
    const recent = chainable({ count: null, error: new Error('timeout') });
    const open = chainable({ count: 0, error: null });
    let call = 0;
    mocks.from.mockImplementation(() => (call++ === 0 ? recent : open));

    const { result } = renderHook(() => useClientErrorStats(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('useResolveClientError', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'admin1' } } });
  });

  it('carimba resolvido por quem resolveu e avisa', async () => {
    const q = chainable({ error: null });
    mocks.from.mockReturnValue(q);
    const { result } = renderHook(() => useResolveClientError(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync('e1');
    });

    expect(q.update).toHaveBeenCalledWith({
      resolved_at: expect.any(String),
      resolved_by: 'admin1',
    });
    expect(q.eq).toHaveBeenCalledWith('id', 'e1');
    expect(mocks.success).toHaveBeenCalledWith('Erro marcado como resolvido');
  });

  it('sessao ausente grava resolved_by nulo', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null } });
    const q = chainable({ error: null });
    mocks.from.mockReturnValue(q);
    const { result } = renderHook(() => useResolveClientError(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync('e1');
    });

    expect(q.update).toHaveBeenCalledWith({ resolved_at: expect.any(String), resolved_by: null });
  });

  it('erro do banco vira toast de erro', async () => {
    const q = chainable({ error: new Error('RLS negou') });
    mocks.from.mockReturnValue(q);
    const { result } = renderHook(() => useResolveClientError(), { wrapper });

    await act(async () => {
      await expect(result.current.mutateAsync('e1')).rejects.toThrow('RLS negou');
    });

    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith('Nao foi possivel resolver: RLS negou'));
  });
});