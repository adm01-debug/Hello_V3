import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Knowledge from '../Knowledge';

const article = {
  id: 'a1',
  title: 'Como faturar',
  slug: 'como-faturar',
  excerpt: 'Resumo',
  content: 'Conteudo',
  status: 'published',
  view_count: 0,
  helpful_count: 0,
  tags: [],
  updated_at: '2026-11-20T10:00:00Z',
  category_id: null,
};

const articleParams = vi.hoisted(() => ({ calls: [] as Array<Record<string, unknown>> }));

vi.mock('@/contexts/AuthContext', () => ({ useAuthContext: () => ({ profile: { role: 'agent' } }) }));
vi.mock('@/hooks/usePageTitle', () => ({ usePageTitle: () => {} }));
vi.mock('@/hooks/useKnowledgeBase', () => ({
  useKbCategories: () => ({ data: [] }),
  useKbArticles: (params: Record<string, unknown>) => {
    articleParams.calls.push(params);
    return { data: [article], isLoading: false };
  },
  useKbArticle: () => ({ data: null, isLoading: false, isError: false, refetch: vi.fn() }),
  useUpsertArticle: () => ({ mutate: vi.fn(), isPending: false }),
  useReindexKbEmbeddings: () => ({ mutate: vi.fn(), isPending: false }),
  useRecordKbView: () => ({ mutate: vi.fn() }),
}));
vi.mock('@/hooks/useKbArticleHistory', () => ({
  useKbArticleHistory: () => ({ data: [], isLoading: false, isError: false, refetch: vi.fn() }),
}));

describe('Knowledge - busca semantica ligada na tela', () => {
  beforeEach(() => { articleParams.calls = []; });

  it('nao pede busca semantica para termo curto', () => {
    render(<Knowledge />);
    const input = screen.getByPlaceholderText(/buscar/i);
    fireEvent.change(input, { target: { value: 'ab' } });
    const ultima = articleParams.calls.at(-1) ?? {};
    expect(ultima.useSemantic).toBe(false);
  });

  it('liga a busca semantica acima de 2 caracteres', () => {
    render(<Knowledge />);
    const input = screen.getByPlaceholderText(/buscar/i);
    fireEvent.change(input, { target: { value: 'faturamento' } });
    const ultima = articleParams.calls.at(-1) ?? {};
    expect(ultima.useSemantic).toBe(true);
    expect(ultima.search).toBe('faturamento');
  });
});
