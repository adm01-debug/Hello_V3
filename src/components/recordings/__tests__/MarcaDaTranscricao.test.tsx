/** A ligação que passou do teto do mês diz por quê, e a falta da marca nunca derruba a lista. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { render, renderHook, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const { pedir } = vi.hoisted(() => ({ pedir: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => ({ select: () => ({ in: pedir }) }) } }));

import { MarcaDaTranscricao } from '../MarcaDaTranscricao';
import { useSituacaoDaTranscricao } from '@/hooks/useSituacaoDaTranscricao';

const dentro = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
beforeEach(() => vi.clearAllMocks());

describe('MarcaDaTranscricao', () => {
  it('teto do mês: explica e diz o que fazer', () => {
    render(<MarcaDaTranscricao situacao="sem_texto" />);
    expect(screen.getByText('Sem texto')).toHaveAttribute('title', expect.stringContaining('No mês que vem'));
  });

  it.each(['pronta', 'enviando', 'falhou', undefined])('%s: sem marca', (situacao) => {
    const { container } = render(<MarcaDaTranscricao situacao={situacao} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('useSituacaoDaTranscricao', () => {
  it('junta os pedidos de 100 em 100', async () => {
    pedir.mockImplementation((_c: string, ids: string[]) => Promise.resolve({ data: ids.map((id) => ({ gravacao_id: id, situacao: 'pronta' })), error: null }));
    const ids = Array.from({ length: 150 }, (_, n) => `g${n}`);
    const { result } = renderHook(() => useSituacaoDaTranscricao(ids, null), { wrapper: dentro });
    await waitFor(() => expect(Object.keys(result.current)).toHaveLength(150));
    expect(pedir.mock.calls.map(([, lote]) => lote.length)).toEqual([100, 50]);
  });

  it('banco sem a tabela liberada: a lista segue sem marca', async () => {
    pedir.mockResolvedValue({ data: null, error: { code: '42501', message: 'permission denied' } });
    const { result } = renderHook(() => useSituacaoDaTranscricao(['g1'], null), { wrapper: dentro });
    await waitFor(() => expect(pedir).toHaveBeenCalled());
    expect(result.current).toEqual({});
  });
});
