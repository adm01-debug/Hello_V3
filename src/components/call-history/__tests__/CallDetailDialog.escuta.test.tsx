// Abrir o detalhe da chamada não é ouvir: a escuta só é pedida (e registrada) no botão.
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { linha, carregar, liberar, erro } = vi.hoisted(() => ({ linha: vi.fn(), carregar: vi.fn(), liberar: vi.fn(), erro: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: erro } }));
vi.mock('@/lib/recordings/ouvirGravacao', () => ({ carregarGravacao: carregar }));
vi.mock('@/integrations/supabase/client', () => {
  const pedido = (tabela: string) => {
    const p: Record<string, unknown> = {};
    for (const f of ['select', 'eq', 'limit']) p[f] = () => p;
    p.maybeSingle = () => Promise.resolve(linha());
    p.order = () => Promise.resolve({ data: [], error: null });
    p.tabela = tabela;
    return p;
  };
  return { supabase: { from: pedido, storage: { from: () => { throw new Error('storage direto'); } } } };
});
vi.mock('@/hooks/useTalkRatio', () => ({ useTalkRatio: () => ({ data: null, analyze: vi.fn(), loading: false }) }));
vi.mock('@/hooks/useKeyMoments', () => ({ useKeyMoments: () => ({ moments: [] }) }));
vi.mock('@/hooks/useLiveSentiment', () => ({ useLiveSentiment: () => ({ snapshots: [] }) }));
vi.mock('@/components/calls/MeetingSummaryCard', () => ({ MeetingSummaryCard: () => null }));

import { CallDetailDialog } from '../CallDetailDialog';

(globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };

type Props = Parameters<typeof CallDetailDialog>[0];
const sessao = { id: 's1', caller_name: 'Cliente', started_at: '2024-01-01T10:00:00Z', duration_seconds: 30 } as Props['selectedSession'];
const montar = (selectedSession: Props['selectedSession'] = sessao, sessionTranscripts: Props['sessionTranscripts'] = []) => (
  <CallDetailDialog selectedSession={selectedSession} onClose={vi.fn()} isLoadingDetails={false}
    sessionTranscripts={sessionTranscripts} sessionAnalyses={[]} sessionSummary={null} />
);

describe('CallDetailDialog: escuta', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    linha.mockReturnValue({ data: { gravacao_id: 'g1' }, error: null });
    carregar.mockResolvedValue({ ok: true, url: 'blob:audio', liberar });
    window.HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  });

  it('abrir não pede a escuta; o botão pede uma vez, toca e fechar libera', async () => {
    const tela = render(montar());
    const botao = await screen.findByRole('button', { name: 'Ouvir a gravação' });
    expect(carregar).not.toHaveBeenCalled();
    await act(async () => { fireEvent.click(botao); });
    expect(carregar).toHaveBeenCalledTimes(1);
    expect(carregar).toHaveBeenCalledWith('g1');
    await waitFor(() => expect(window.HTMLMediaElement.prototype.play).toHaveBeenCalled());
    expect(liberar).not.toHaveBeenCalled();
    tela.rerender(montar(null));
    expect(liberar).toHaveBeenCalledTimes(1);
  });

  it('sem gravação que a pessoa possa ouvir, não oferece o botão', async () => {
    linha.mockReturnValue({ data: null, error: null });
    render(montar());
    expect(await screen.findByText(/Áudio indisponível/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Ouvir a gravação' })).toBeNull();
  });

  it('com transcrição, não oferece exportar, baixar nem copiar o texto', async () => {
    render(montar(sessao, [{ id: 't1', speaker: 'agent', text: 'bom dia', start_time: 0, end_time: 1, created_at: '' }] as unknown as Props['sessionTranscripts']));
    await screen.findByRole('button', { name: 'Ouvir a gravação' });
    expect(screen.queryByRole('button', { name: /exportar|baixar|copiar/i })).toBeNull();
  });

  it('escuta recusada mostra o motivo', async () => {
    carregar.mockResolvedValue({ ok: false, erro: { codigo: 'SEM_PERMISSAO', mensagem: 'Sua função não dá acesso a esta gravação.', status: 403 } });
    render(montar());
    const botao = await screen.findByRole('button', { name: 'Ouvir a gravação' });
    await act(async () => { fireEvent.click(botao); });
    expect(erro).toHaveBeenCalledWith('Sua função não dá acesso a esta gravação.');
  });

  it('o botão de arquivar só aparece para quem pode', async () => {
    const tela = render(montar());
    await screen.findByRole('button', { name: 'Ouvir a gravação' });
    expect(screen.queryByRole('button', { name: 'Arquivar' })).toBeNull();
    tela.rerender(<CallDetailDialog selectedSession={sessao} onClose={vi.fn()} isLoadingDetails={false} podeArquivar
      sessionTranscripts={[]} sessionAnalyses={[]} sessionSummary={null} />);
    expect(screen.getByRole('button', { name: 'Arquivar' })).toBeTruthy();
  });
});
