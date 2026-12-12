import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

interface QueryResult {
  data: unknown;
  error: unknown;
}

// Mutable results keyed by table so individual tests can drive branches.
const tableResults: Record<string, QueryResult> = {};
const rpcResult: { current: QueryResult } = { current: { data: [], error: null } };
const invokeResult: { current: QueryResult } = { current: { data: { embedding: [0.1, 0.2] }, error: null } };
const insertResult: { current: QueryResult } = { current: { data: null, error: null } };

const insertSpy = vi.fn(() => insertResult.current);

vi.mock('@/integrations/supabase/client', () => {
  const makeChain = (table: string) => {
    const c: Record<string, unknown> = {};
    ['select', 'order', 'eq', 'limit', 'upsert', 'textSearch', 'maybeSingle', 'single', 'is'].forEach((m) => {
      c[m] = vi.fn(() => c);
    });
    (c as { then: (r: (v: QueryResult) => void) => void }).then = (resolve) =>
      resolve(tableResults[table] ?? { data: [], error: null });
    return c;
  };
  return {
    supabase: {
      from: vi.fn((table: string) => {
        const chain = makeChain(table);
        // insert resolves directly (not chained) for useRecordKbView
        (chain as Record<string, unknown>).insert = insertSpy;
        return chain;
      }),
      rpc: vi.fn(() => rpcResult.current),
      functions: { invoke: vi.fn(() => Promise.resolve(invokeResult.current)) },
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'u1' } }, error: null }) },
    },
  };
});

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

vi.mock('@/lib/logger', () => ({
  logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn(), create: () => ({ debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() }) },
}));

import {
  useKbCategories,
  useKbArticles,
  useKbArticle,
  useUpsertArticle,
  useRecordKbView,
  useReindexKbEmbeddings,
} from '@/hooks/useKnowledgeBase';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const wrapper = ({ children }: { children: React.ReactNode }) => {
  const c = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return <QueryClientProvider client={c}>{children}</QueryClientProvider>;
};

beforeEach(() => {
  vi.clearAllMocks();
  for (const k of Object.keys(tableResults)) delete tableResults[k];
  rpcResult.current = { data: [], error: null };
  invokeResult.current = { data: { embedding: [0.1, 0.2] }, error: null };
  insertResult.current = { data: null, error: null };
  // Re-attach implementation because vitest's mockReset/restoreMocks wipe it.
  insertSpy.mockImplementation(() => insertResult.current);
});

describe('useKbCategories', () => {
  it('returns published categories', async () => {
    tableResults['kb_categories'] = { data: [{ id: 'c1', name: 'Geral' }], error: null };
    const { result } = renderHook(() => useKbCategories(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(1);
  });

  it('surfaces a query error', async () => {
    tableResults['kb_categories'] = { data: null, error: { message: 'boom' } };
    const { result } = renderHook(() => useKbCategories(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('useKbArticles', () => {
  it('runs keyword fallback with no params (defaults to published)', async () => {
    tableResults['kb_articles'] = { data: [{ id: 'a1', title: 'Hello' }], error: null };
    const { result } = renderHook(() => useKbArticles(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(1);
  });

  it('applies status, category and search filters', async () => {
    tableResults['kb_articles'] = { data: [], error: null };
    const { result } = renderHook(
      () => useKbArticles({ status: 'draft', categoryId: 'c1', search: 'pagamento' }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(supabase.from).toHaveBeenCalledWith('kb_articles');
  });

  it('ignores the "all" category sentinel', async () => {
    tableResults['kb_articles'] = { data: [], error: null };
    const { result } = renderHook(() => useKbArticles({ categoryId: 'all', search: 'x' }), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });

  it('performs semantic search via embedding + rpc', async () => {
    rpcResult.current = { data: [{ id: 'sem1', title: 'Semantic' }], error: null };
    const { result } = renderHook(
      () => useKbArticles({ useSemantic: true, search: 'como faturar', categoryId: 'c2' }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(supabase.rpc).toHaveBeenCalled();
    expect(result.current.data).toEqual([{ id: 'sem1', title: 'Semantic' }]);
  });

  it('falls back to keyword search when semantic embedding fails', async () => {
    invokeResult.current = { data: null, error: { message: 'embed-fail' } };
    tableResults['kb_articles'] = { data: [{ id: 'fb1', title: 'Fallback' }], error: null };
    const { result } = renderHook(
      () => useKbArticles({ useSemantic: true, search: 'consulta longa' }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([{ id: 'fb1', title: 'Fallback' }]);
  });

  it('surfaces a keyword query error', async () => {
    tableResults['kb_articles'] = { data: null, error: { message: 'boom' } };
    const { result } = renderHook(() => useKbArticles(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it('status "all" nao filtra status: o editor acha o proprio rascunho', async () => {
    tableResults['kb_articles'] = { data: [{ id: 'd1', status: 'draft' }], error: null };
    const fromMock = supabase.from as unknown as {
      mock: { results: { value?: { eq: { mock: { calls: unknown[][] } } } }[] };
    };
    const { result } = renderHook(() => useKbArticles({ status: 'all', search: 'politica' }), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const filtrouStatus = fromMock.mock.results
      .map((r) => r.value)
      .filter((chain): chain is { eq: { mock: { calls: unknown[][] } } } => !!chain)
      .some((chain) => chain.eq.mock.calls.some((call) => call[0] === 'status'));

    expect(filtrouStatus).toBe(false);
    expect(result.current.data).toEqual([{ id: 'd1', status: 'draft' }]);
  });

  it('sem status mantem o filtro historico de publicados', async () => {
    tableResults['kb_articles'] = { data: [], error: null };
    const fromMock = supabase.from as unknown as {
      mock: { results: { value?: { eq: { mock: { calls: unknown[][] } } } }[] };
    };
    const { result } = renderHook(() => useKbArticles({ search: 'politica' }), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const filtrouPublicados = fromMock.mock.results
      .map((r) => r.value)
      .filter((chain): chain is { eq: { mock: { calls: unknown[][] } } } => !!chain)
      .some((chain) => chain.eq.mock.calls.some((call) => call[0] === 'status' && call[1] === 'published'));

    expect(filtrouPublicados).toBe(true);
  });

  it('status "all" completa a busca semantica com rascunhos por palavra-chave', async () => {
    rpcResult.current = { data: [{ id: 'pub1', status: 'published' }], error: null };
    tableResults['kb_articles'] = {
      data: [{ id: 'pub1', status: 'published' }, { id: 'd1', status: 'draft' }],
      error: null,
    };
    const { result } = renderHook(
      () => useKbArticles({ useSemantic: true, status: 'all', search: 'como faturar' }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([
      { id: 'pub1', status: 'published' },
      { id: 'd1', status: 'draft' },
    ]);
  });
});

describe('useKbArticle', () => {
  it('is disabled when id is null', async () => {
    const { result } = renderHook(() => useKbArticle(null), { wrapper });
    expect(result.current.fetchStatus).toBe('idle');
  });

  it('fetches a single article by id', async () => {
    tableResults['kb_articles'] = { data: { id: 'a1', title: 'Single' }, error: null };
    const { result } = renderHook(() => useKbArticle('a1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect((result.current.data as { id: string }).id).toBe('a1');
  });

  it('surfaces a fetch error', async () => {
    tableResults['kb_articles'] = { data: null, error: { message: 'boom' } };
    const { result } = renderHook(() => useKbArticle('a1'), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('useUpsertArticle', () => {
  it('saves an article and adds published_at when publishing', async () => {
    tableResults['kb_articles'] = { data: { id: 'a1' }, error: null };
    const { result } = renderHook(() => useUpsertArticle(), { wrapper });
    result.current.mutate({ title: 'T', slug: 's', content: 'c', status: 'published' });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(toast.success).toHaveBeenCalledWith('Artigo salvo');
  });

  it('keeps an existing published_at', async () => {
    tableResults['kb_articles'] = { data: { id: 'a2' }, error: null };
    const { result } = renderHook(() => useUpsertArticle(), { wrapper });
    result.current.mutate({ title: 'T', slug: 's', content: 'c', status: 'published', published_at: '2024-01-01' });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });

  it('handles an upsert error', async () => {
    tableResults['kb_articles'] = { data: null, error: { message: 'boom' } };
    const { result } = renderHook(() => useUpsertArticle(), { wrapper });
    result.current.mutate({ title: 'T', slug: 's', content: 'c' });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(toast.error).toHaveBeenCalledWith('Falha ao salvar artigo');
  });

  it('invalida a lista e o artigo aberto depois de salvar', async () => {
    tableResults['kb_articles'] = { data: { id: 'a1' }, error: null };
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const invalidateSpy = vi.spyOn(client, 'invalidateQueries');
    const localWrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useUpsertArticle(), { wrapper: localWrapper });
    result.current.mutate({ title: 'T', slug: 's', content: 'c' });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const keys = invalidateSpy.mock.calls.map((c) => JSON.stringify((c[0] as { queryKey?: unknown })?.queryKey));
    expect(keys).toContain(JSON.stringify(['kb-articles']));
    // prefix match: invalida ['kb-article', id] de useKbArticle
    expect(keys).toContain(JSON.stringify(['kb-article']));
    // o trigger grava a versao nova; sem isso o historico fica velho na tela
    expect(keys).toContain(JSON.stringify(['kb-article-history']));
  });
});

describe('useRecordKbView', () => {
  it('records a view with helpful flag and conversation id', async () => {
    const { result } = renderHook(() => useRecordKbView(), { wrapper });
    result.current.mutate({ articleId: 'a1', conversationId: 'conv1', wasHelpful: true });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(insertSpy).toHaveBeenCalled();
  });

  it('records a view with defaults and tolerates insert error', async () => {
    insertResult.current = { data: null, error: { message: 'boom' } };
    const { result } = renderHook(() => useRecordKbView(), { wrapper });
    result.current.mutate({ articleId: 'a2' });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useReindexKbEmbeddings', () => {
  it('gera o embedding dos artigos publicados sem vetor', async () => {
    tableResults['kb_articles'] = {
      data: [
        { id: 'a1', title: 'Um', excerpt: null, content: 'c1' },
        { id: 'a2', title: 'Dois', excerpt: 'e', content: 'c2' },
      ],
      error: null,
    };
    const { result } = renderHook(() => useReindexKbEmbeddings(), { wrapper });
    result.current.mutate();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ pendentes: 2, ok: 2, falhas: [] });
    expect(supabase.functions.invoke).toHaveBeenCalledWith('embed-kb-article', {
      body: { record: { id: 'a1', title: 'Um', excerpt: null, content: 'c1' } },
    });
    expect(toast.success).toHaveBeenCalledWith('Busca semântica reindexada: 2 artigo(s)');
  });

  it('reporta os artigos que falharam sem impedir os demais', async () => {
    tableResults['kb_articles'] = {
      data: [
        { id: 'a1', title: 'Um', excerpt: null, content: 'c1' },
        { id: 'a2', title: 'Dois', excerpt: null, content: 'c2' },
      ],
      error: null,
    };
    vi.mocked(supabase.functions.invoke)
      .mockResolvedValueOnce({ data: { success: true }, error: null } as never)
      .mockResolvedValueOnce({ data: null, error: { message: 'gateway' } } as never);

    const { result } = renderHook(() => useReindexKbEmbeddings(), { wrapper });
    result.current.mutate();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ pendentes: 2, ok: 1, falhas: ['Dois'] });
    expect(toast.warning).toHaveBeenCalledWith('1 de 2 artigos reindexados; 1 falharam');
  });

  it('avisa quando todos os artigos já estão indexados', async () => {
    tableResults['kb_articles'] = { data: [], error: null };
    const { result } = renderHook(() => useReindexKbEmbeddings(), { wrapper });
    result.current.mutate();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(supabase.functions.invoke).not.toHaveBeenCalled();
    expect(toast.info).toHaveBeenCalledWith('Todos os artigos publicados já estão indexados');
  });

  it('mostra erro quando a listagem falha', async () => {
    tableResults['kb_articles'] = { data: null, error: { message: 'boom' } };
    const { result } = renderHook(() => useReindexKbEmbeddings(), { wrapper });
    result.current.mutate();

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(toast.error).toHaveBeenCalledWith('Falha ao reindexar a busca semântica');
  });

  it('invalida a lista depois de reindexar', async () => {
    tableResults['kb_articles'] = {
      data: [{ id: 'a1', title: 'Um', excerpt: null, content: 'c1' }],
      error: null,
    };
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const invalidateSpy = vi.spyOn(client, 'invalidateQueries');
    const localWrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useReindexKbEmbeddings(), { wrapper: localWrapper });
    result.current.mutate();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const keys = invalidateSpy.mock.calls.map((c) => JSON.stringify((c[0] as { queryKey?: unknown })?.queryKey));
    expect(keys).toContain(JSON.stringify(['kb-articles']));
  });
});
