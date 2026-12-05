/**
 * Etapa 125 (A-126): a transicao de status do scorecard e draft -> submitted ->
 * approved. Antes o hook mandava qualquer valor para o banco e o fluxo pulava
 * etapa ou voltava sem aviso.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

const estado = {
  atual: 'draft' as string | null,
  erroLeitura: null as { message: string } | null,
  erroUpdate: null as { message: string } | null,
};
const updateMock = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn((tabela: string) => {
      const builder: Record<string, unknown> = {};
      builder.select = vi.fn(() => builder);
      if (tabela === 'call_scorecards') {
        builder.maybeSingle = vi.fn(() => Promise.resolve({
          data: estado.atual ? { status: estado.atual } : null,
          error: estado.erroLeitura,
        }));

        builder.update = vi.fn((valores: Record<string, unknown>) => {
          updateMock(valores);
          return { eq: vi.fn(() => Promise.resolve({ error: estado.erroUpdate })) };
        });
        // O mesmo builder atende leitura e escrita: eq encadeia e quem resolve
        // e o metodo final (maybeSingle, in, then).
        builder.eq = vi.fn(() => builder);
        builder.in = vi.fn(() => Promise.resolve({ data: [], error: null }));
        builder.then = (ok: (v: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(ok);
      } else if (tabela === 'scorecard_criteria') {
        builder.order = vi.fn(() => Promise.resolve({ data: [], error: null }));
      } else if (tabela === 'scorecard_templates') {
        builder.eq = vi.fn(() => builder);
        builder.then = (ok: (v: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(ok);
      } else {
        builder.in = vi.fn(() => Promise.resolve({ data: [], error: null }));
      }
      return builder;
    }),
  },
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn(), warn: vi.fn() } }));

import { useScorecards } from '../useScorecards';
import { toast } from 'sonner';

async function montar() {
  const { result } = renderHook(() => useScorecards());
  await waitFor(() => expect(result.current.loading).toBe(false));
  return result;
}

describe('useScorecards.updateStatus', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    estado.atual = 'draft';
    estado.erroLeitura = null;
    estado.erroUpdate = null;
  });

  it('aceita draft -> submitted', async () => {
    const result = await montar();
    let ok: boolean | undefined;
    await act(async () => { ok = await result.current.updateStatus('sc-1', 'submitted'); });
    expect(ok).toBe(true);
    expect(updateMock).toHaveBeenCalledWith(expect.objectContaining({ status: 'submitted' }));
  });

  it('recusa pular etapa (draft -> approved) sem tocar o banco', async () => {
    const result = await montar();
    let ok: boolean | undefined;
    await act(async () => { ok = await result.current.updateStatus('sc-1', 'approved'); });
    expect(ok).toBe(false);
    expect(updateMock).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith('Transição de status não permitida');
  });

  it('recusa reabrir scorecard aprovado', async () => {
    estado.atual = 'approved';
    const result = await montar();
    let ok: boolean | undefined;
    await act(async () => { ok = await result.current.updateStatus('sc-1', 'submitted'); });
    expect(ok).toBe(false);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('recusa quando a avaliacao nao existe', async () => {
    estado.atual = null;
    const result = await montar();
    let ok: boolean | undefined;
    await act(async () => { ok = await result.current.updateStatus('sc-x', 'submitted'); });
    expect(ok).toBe(false);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('nao trava quando o banco recusa a gravacao', async () => {
    estado.erroUpdate = { message: 'rls' };
    const result = await montar();
    let ok: boolean | undefined;
    await act(async () => { ok = await result.current.updateStatus('sc-1', 'submitted'); });
    expect(ok).toBe(false);
    expect(toast.error).toHaveBeenCalledWith('Erro ao atualizar a avaliação');
  });
});
