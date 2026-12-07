import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useDataLakeExports, useCreateExport, downloadExport, type DataLakeExport } from '../useDataLakeExports';

const mocks = vi.hoisted(() => ({
  select: vi.fn(),
  order: vi.fn(),
  limit: vi.fn(),
  invoke: vi.fn(),
  createSignedUrl: vi.fn(),
  from: vi.fn(),
  storageFrom: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  open: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: mocks.from,
    functions: { invoke: mocks.invoke },
    storage: { from: mocks.storageFrom },
  },
}));

vi.mock('sonner', () => ({ toast: { success: mocks.success, error: mocks.error } }));

const row = (over: Partial<DataLakeExport> = {}): DataLakeExport =>
  ({
    id: 'e1',
    requested_by: 'u1',
    dataset: 'call_sessions',
    format: 'csv',
    since_date: null,
    status: 'completed',
    file_path: 'a.csv',
    row_count: 10,
    size_bytes: 100,
    error_message: null,
    completed_at: null,
    expires_at: '2026-01-01',
    created_at: '2026-01-01',
    ...over,
  }) as DataLakeExport;

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

function setupQueryChain(result: { data: unknown; error: unknown }) {
  mocks.limit.mockResolvedValue(result);
  mocks.order.mockReturnValue({ limit: mocks.limit });
  mocks.select.mockReturnValue({ order: mocks.order });
  mocks.from.mockReturnValue({ select: mocks.select });
}

describe('useDataLakeExports', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.storageFrom.mockReturnValue({ createSignedUrl: mocks.createSignedUrl });
  });

  it('lista os exports mais recentes', async () => {
    setupQueryChain({ data: [row()], error: null });
    const { result } = renderHook(() => useDataLakeExports(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mocks.from).toHaveBeenCalledWith('data_lake_exports');
    expect(mocks.select).toHaveBeenCalledWith('*');
    expect(mocks.order).toHaveBeenCalledWith('created_at', { ascending: false });
    expect(mocks.limit).toHaveBeenCalledWith(30);
    expect(result.current.data).toHaveLength(1);
  });

  it('sem linhas devolve lista vazia', async () => {
    setupQueryChain({ data: null, error: null });
    const { result } = renderHook(() => useDataLakeExports(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toEqual([]);
  });

  it('erro do banco vira isError', async () => {
    setupQueryChain({ data: null, error: new Error('sem permissao') });
    const { result } = renderHook(() => useDataLakeExports(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it('useCreateExport chama a edge e avisa as linhas geradas', async () => {
    mocks.invoke.mockResolvedValue({ data: { export_id: 'e1', rows: 42, file_path: 'x.csv' }, error: null });
    const { result } = renderHook(() => useCreateExport(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ dataset: 'deals', format: 'csv', since: '2026-01-01' });
    });

    expect(mocks.invoke).toHaveBeenCalledWith('export-data-lake', {
      body: { dataset: 'deals', format: 'csv', since: '2026-01-01' },
    });
    expect(mocks.success).toHaveBeenCalledWith('Export gerado: 42 linhas');
  });

  it('useCreateExport propaga erro da edge', async () => {
    mocks.invoke.mockResolvedValue({ data: null, error: new Error('edge fora do ar') });
    const { result } = renderHook(() => useCreateExport(), { wrapper });

    await act(async () => {
      await expect(result.current.mutateAsync({ dataset: 'deals', format: 'csv' })).rejects.toThrow(
        'edge fora do ar',
      );
    });

    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith('edge fora do ar'));
  });

  it('downloadExport abre link assinado de 15 minutos', async () => {
    mocks.createSignedUrl.mockResolvedValue({ data: { signedUrl: 'https://x/y' }, error: null });
    vi.stubGlobal('open', mocks.open);

    await downloadExport('a/b.csv');

    expect(mocks.storageFrom).toHaveBeenCalledWith('data-lake-exports');
    expect(mocks.createSignedUrl).toHaveBeenCalledWith('a/b.csv', 900);
    expect(mocks.open).toHaveBeenCalledWith('https://x/y', '_blank', 'noopener,noreferrer');
    vi.unstubAllGlobals();
  });

  it('downloadExport sem link avisa erro e nao abre nada', async () => {
    mocks.createSignedUrl.mockResolvedValue({ data: null, error: new Error('404') });
    vi.stubGlobal('open', mocks.open);

    await downloadExport('a/b.csv');

    expect(mocks.open).not.toHaveBeenCalled();
    expect(mocks.error).toHaveBeenCalledWith('Falha ao gerar link de download');
    vi.unstubAllGlobals();
  });
});