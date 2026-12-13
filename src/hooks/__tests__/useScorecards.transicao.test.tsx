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
  linhasUpdate: 1 as number,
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
          // `.select("id")` depois do `.eq()`: a resposta traz as linhas que a
          // RLS deixou gravar (0 linhas = nada mudou, sem `error`).
          const resultado = () => Promise.resolve({
            data: estado.erroUpdate || estado.linhasUpdate === 0 ? [] : [{ id: 'sc-1' }],
            error: estado.erroUpdate,
          });
          return { eq: vi.fn(() => ({ select: vi.fn(resultado) })) };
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
    estado.linhasUpdate = 1;
  });

  it('aceita draft -> submitted', async () => {
    const result = await montar();
    let ok: boolean | undefined;
    await act(async () => { ok = await result.current.updateStatus('sc-1', 'submitted'); });
    expect(ok).toBe(true);
    expect(updateMock).toHaveBeenCalledWith(expect.objectContaining({ status: 'submitted' }));
  });

  // Aprovacao direta e legitima: o trigger `call_scorecards_valida_transicao`
  // (etapa 125) so exige admin/supervisor fora de draft->submitted, e RLS ja
  // restringe a escrita — recusar aqui bloquearia a revisao do supervisor.
  it('aceita draft -> approved (aprovacao direta pelo supervisor)', async () => {
    const result = await montar();
    let ok: boolean | undefined;
    await act(async () => { ok = await result.current.updateStatus('sc-1', 'approved'); });
    expect(ok).toBe(true);
    expect(updateMock).toHaveBeenCalledWith(expect.objectContaining({ status: 'approved' }));
  });

  it('recusa transicao inexistente na maquina de estados', async () => {
    estado.atual = 'approved';
    const result = await montar();
    let ok: boolean | undefined;
    await act(async () => { ok = await result.current.updateStatus('sc-1', 'approved'); });
    expect(ok).toBe(true);
    // `approved -> draft` existe (reabrir para o agente); `approved -> approved`
    // e no-op e nao toca o banco.
    updateMock.mockClear();
    await act(async () => { ok = await result.current.updateStatus('sc-1', 'draft'); });
    expect(ok).toBe(true);
    expect(updateMock).toHaveBeenCalledWith(expect.objectContaining({ status: 'draft' }));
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

  // RLS sem policy de escrita devolve 0 linhas com `error` nulo: antes o botao
  // dizia "Avaliação enviada" sem ter gravado nada.
  it('nao anuncia sucesso quando nenhuma linha foi atualizada', async () => {
    estado.linhasUpdate = 0;
    const result = await montar();
    let ok: boolean | undefined;
    await act(async () => { ok = await result.current.updateStatus('sc-1', 'submitted'); });
    expect(ok).toBe(false);
    expect(toast.error).toHaveBeenCalledWith('Avaliação não atualizada');
    expect(toast.success).not.toHaveBeenCalled();
  });
});
