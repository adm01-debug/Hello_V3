import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';

const { invokeMock, rangeMock, filtrosMock, carregarMock, liberarMock, logTranscricaoMock } = vi.hoisted(() => ({
  invokeMock: vi.fn(),
  rangeMock: vi.fn(),
  filtrosMock: vi.fn(),
  carregarMock: vi.fn(),
  liberarMock: vi.fn(),
  logTranscricaoMock: vi.fn(),
}));

vi.mock('@/lib/logger', () => {
  const lvl = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
  return { logger: { create: vi.fn(() => lvl), ...lvl } };
});

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

// A tela não registra a escuta: quem registra é a função `ouvir-gravacao`.
// Por isso o único gancho de auditoria que o hook pode usar é o de transcrição.
vi.mock('@/hooks/useAuditLog', () => ({
  useAuditLog: () => ({ logCallTranscriptionAccess: logTranscricaoMock }),
}));

vi.mock('@/lib/recordings/ouvirGravacao', () => ({
  carregarGravacao: carregarMock,
}));

vi.mock('@/integrations/supabase/client', () => {
  const pedido: Record<string, unknown> = { range: rangeMock };
  for (const f of ['select', 'order', 'or', 'gte', 'lt']) {
    pedido[f] = (...args: unknown[]) => { if (f !== 'select' && f !== 'order') filtrosMock(f, ...args); return pedido; };
  }
  return { supabase: { from: vi.fn(() => pedido), functions: { invoke: invokeMock } } };
});

import { filtroDaBusca, useRecordings } from '@/hooks/useRecordings';
import { toast } from 'sonner';

const rows = [
  {
    id: 'r1', ligacao_id: 'cs1', gravacao_id: 'g1', tem_audio: true, audio_arquivado: false, telefone: '11999999999',
    cliente_nome: 'Maria', atendente_nome: 'João', iniciada_em: '2024-01-01T10:00:00Z',
    duracao_segundos: 60, direcao: 'inbound', status: 'completed', origem: 'hello',
  },
  {
    id: 'r2', ligacao_id: 'cs2', gravacao_id: null, tem_audio: false, audio_arquivado: false, telefone: '11888888888',
    cliente_nome: null, atendente_nome: 'Ana', iniciada_em: '2024-02-02T11:00:00Z',
    duracao_segundos: null, direcao: 'outbound', status: 'completed', origem: 'bitrix',
  },
];

const wrapper = ({ children }: { children: ReactNode }) => <MemoryRouter>{children}</MemoryRouter>;

const render = () => renderHook(() => useRecordings(), { wrapper });

beforeEach(() => {
  vi.clearAllMocks();
  rangeMock.mockResolvedValue({ data: rows, error: null, count: rows.length });
  carregarMock.mockResolvedValue({ ok: true, url: 'blob:audio', liberar: liberarMock });
  invokeMock.mockResolvedValue({ data: { success: true, text: 'hello', words: [] }, error: null });
  (globalThis as Record<string, unknown>).Audio = class {
    volume = 1; currentTime = 0; duration = 0;
    onloadedmetadata: (() => void) | null = null;
    ontimeupdate: (() => void) | null = null;
    onended: (() => void) | null = null;
    play = vi.fn(); pause = vi.fn();
    constructor(public src: string) {}
  };
});

describe('useRecordings (view gravacoes_lista)', () => {
  it('lê a view sem filtro de papel e busca no banco, não só no que está na tela', async () => {
    const { result } = render();
    await waitFor(() => expect(result.current.loading).toBe(false));
    // O banco já devolve o que a pessoa pode ouvir: nada de filtro por papel aqui.
    expect(result.current.recordings.map(r => r.id)).toEqual(['r1', 'r2']);
    expect(filtrosMock).not.toHaveBeenCalled();

    rangeMock.mockResolvedValueOnce({ data: [rows[0]], error: null, count: 1 });
    act(() => result.current.setSearchTerm('maria'));
    await waitFor(() => expect(result.current.recordings.map(r => r.id)).toEqual(['r1']));
    expect(filtrosMock).toHaveBeenCalledWith('or', 'telefone.ilike."*maria*",cliente_nome.ilike."*maria*",atendente_nome.ilike."*maria*"');
    expect(result.current.totalCount).toBe(1);

    act(() => result.current.setSearchTerm('01/02/2024'));
    await waitFor(() => expect(filtrosMock).toHaveBeenCalledWith('lt', 'iniciada_em', new Date(2024, 1, 2).toISOString()));
    expect(filtrosMock).toHaveBeenCalledWith('gte', 'iniciada_em', new Date(2024, 1, 1).toISOString());
  });

  it('resposta atrasada de uma busca antiga não substitui a atual', async () => {
    const { result } = render();
    await waitFor(() => expect(result.current.loading).toBe(false));
    let soltar: (v: unknown) => void = () => {};
    rangeMock.mockReturnValueOnce(new Promise((ok) => { soltar = ok; }));
    act(() => result.current.setSearchTerm('lenta'));
    rangeMock.mockResolvedValueOnce({ data: [rows[1]], error: null, count: 1 });
    act(() => result.current.setSearchTerm('atual'));
    await waitFor(() => expect(result.current.recordings.map(r => r.id)).toEqual(['r2']));
    await act(async () => { soltar({ data: [rows[0]], error: null, count: 1 }); });
    expect(result.current.recordings.map(r => r.id)).toEqual(['r2']);
  });

  it.each([
    ['', null], ['   ', null], ['()', null],
    ['(11) 98888-7777', '*11988887777*'],
    ['a,b") or (1', '*a b   or  1*'],
    ['100%*', '*100*'],
  ])('busca %j vira filtro seguro', (busca, trecho) => {
    const filtro = filtroDaBusca(busca);
    if (trecho === null) expect(filtro).toBeNull();
    else expect(filtro).toEqual({ ou: `telefone.ilike."${trecho}",cliente_nome.ilike."${trecho}",atendente_nome.ilike."${trecho}"` });
  });

  it('traz telefone, cliente, atendente, data, duração e origem, inclusive sem áudio', async () => {
    const { result } = render();
    await waitFor(() => expect(result.current.loading).toBe(false));
    const [comAudio, semAudio] = result.current.recordings;
    expect(comAudio).toMatchObject({
      telefone: '11999999999', cliente_nome: 'Maria', atendente_nome: 'João',
      iniciada_em: '2024-01-01T10:00:00Z', duracao_segundos: 60, origem: 'hello',
    });
    expect(semAudio.tem_audio).toBe(false);
    expect(semAudio.gravacao_id).toBeNull();
  });

  it.each(['PGRST205', '42P01'])('lista ainda não criada (%s): em preparação, sem aviso de erro, e volta sozinha', async (code) => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      rangeMock.mockResolvedValue({ data: null, error: { code, message: 'lista ausente' }, count: null });
      const { result } = render();
      await waitFor(() => expect(result.current.situacao).toBe('em_preparo'));
      expect(result.current.loading).toBe(false);
      expect(toast.error).not.toHaveBeenCalled();

      // A lista passou a existir: a tela aberta descobre sem ninguém recarregar.
      rangeMock.mockResolvedValue({ data: rows, error: null, count: rows.length });
      await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
      await waitFor(() => expect(result.current.situacao).toBe('ok'));
      expect(result.current.recordings.map(r => r.id)).toEqual(['r1', 'r2']);

      const consultas = rangeMock.mock.calls.length;
      await act(async () => { await vi.advanceTimersByTimeAsync(180_000); });
      expect(rangeMock.mock.calls.length).toBe(consultas);
    } finally { vi.useRealTimers(); }
  });

  it.each([
    ['sem permissão', { code: '42501', message: 'permission denied' }],
    ['coluna errada', { code: '42703', message: 'column does not exist' }],
    ['rede', new TypeError('Failed to fetch')],
    ['sem código', { message: "Could not find the table 'x' in the schema cache" }],
  ])('outra falha (%s) continua sendo erro, nunca "em preparação"', async (_nome, error) => {
    rangeMock.mockResolvedValue({ data: null, error, count: null });
    const { result } = render();
    await waitFor(() => expect(result.current.situacao).toBe('erro'));
    expect(toast.error).toHaveBeenCalledWith('Erro ao carregar gravações');

    rangeMock.mockResolvedValue({ data: rows, error: null, count: rows.length });
    await act(async () => { result.current.recarregar(); });
    await waitFor(() => expect(result.current.situacao).toBe('ok'));
  });

  it('erro ao carregar a lista avisa em vez de mostrar lista vazia', async () => {
    rangeMock.mockResolvedValueOnce({ data: null, error: { message: 'boom' } });
    const { result } = render();
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(toast.error).toHaveBeenCalledWith('Erro ao carregar gravações');
  });

  it('pagina em blocos de 50 e para quando acaba', async () => {
    const page1 = Array.from({ length: 50 }, (_, i) => ({ ...rows[0], id: `p1-${i}` }));
    rangeMock.mockResolvedValueOnce({ data: page1, error: null, count: 120 });
    const { result } = render();
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(rangeMock).toHaveBeenCalledWith(0, 49);
    expect(result.current.totalCount).toBe(120);
    expect(result.current.hasMore).toBe(true);

    rangeMock.mockResolvedValueOnce({ data: [{ ...rows[1], id: 'p2-0' }], error: null, count: null });
    await act(async () => { await result.current.loadMore(); });
    expect(rangeMock).toHaveBeenLastCalledWith(50, 99);
    expect(result.current.allRecordingsCount).toBe(51);
    expect(result.current.hasMore).toBe(false);

    const chamadas = rangeMock.mock.calls.length;
    await act(async () => { await result.current.loadMore(); });
    expect(rangeMock.mock.calls.length).toBe(chamadas);
  });

  it('ligação sem áudio não chama a função e avisa', async () => {
    const { result } = render();
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => { await result.current.handlePlay(result.current.recordings[1]); });
    expect(carregarMock).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith('Esta ligação não tem áudio gravado.');
  });

  it('toca do blob; pausar e retomar pede a função uma vez só', async () => {
    const { result } = render();
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => { await result.current.handlePlay(result.current.recordings[0]); });
    expect(carregarMock).toHaveBeenCalledTimes(1);
    expect(carregarMock).toHaveBeenCalledWith('g1');
    expect(result.current.playingId).toBe('r1');
    expect(result.current.isPlaying).toBe(true);

    await act(async () => { await result.current.handlePlay(result.current.recordings[0]); });
    expect(result.current.isPlaying).toBe(false);
    await act(async () => { await result.current.handlePlay(result.current.recordings[0]); });
    expect(result.current.isPlaying).toBe(true);
    expect(carregarMock).toHaveBeenCalledTimes(1);

    act(() => result.current.handleSeek([5]));
    act(() => result.current.handleSkip(10));
    act(() => result.current.handleSkip(-100));
    act(() => result.current.setVolume(0.5));
    act(() => result.current.setIsMuted(true));
  });

  it('troca de gravação libera o blob anterior', async () => {
    const outra = { ...rows[0], id: 'r3', gravacao_id: 'g3' };
    rangeMock.mockResolvedValue({ data: [...rows, outra], error: null, count: 3 });
    const { result } = render();
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => { await result.current.handlePlay(result.current.recordings[0]); });
    await act(async () => { await result.current.handlePlay(result.current.recordings[2]); });
    expect(liberarMock).toHaveBeenCalledTimes(1);
    expect(carregarMock).toHaveBeenCalledTimes(2);
  });

  it('sair da tela libera o áudio, inclusive o que ainda estava chegando', async () => {
    let soltar: (v: unknown) => void = () => {};
    carregarMock.mockReturnValueOnce(new Promise((ok) => { soltar = ok; }));
    const { result, unmount } = render();
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => { void result.current.handlePlay(result.current.recordings[0]); });
    unmount();
    await act(async () => { soltar({ ok: true, url: 'blob:tarde', liberar: liberarMock }); });
    expect(liberarMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['UNAUTHORIZED', 'Sua sessão expirou. Entre de novo para ouvir a gravação.'],
    ['SEM_PERMISSAO', 'Sua função não dá acesso a esta gravação.'],
    ['NAO_ENCONTRADA', 'Gravação não encontrada.'],
  ])('erro %s chega à tela como mensagem clara e não toca', async (codigo, mensagem) => {
    carregarMock.mockResolvedValueOnce({ ok: false, erro: { codigo, mensagem } });
    const { result } = render();
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => { await result.current.handlePlay(result.current.recordings[0]); });
    expect(toast.error).toHaveBeenCalledWith(mensagem);
    expect(result.current.playingId).toBeNull();
  });

  it('transcreve pelo id da gravação e abre o diálogo', async () => {
    invokeMock.mockResolvedValueOnce({
      data: {
        success: true,
        text: 'full text',
        words: [
          { speaker: 'A', text: 'hi', start: 0, end: 1 },
          { speaker: 'A', text: 'there', start: 1, end: 2 },
          { speaker: 'B', text: 'hello', start: 2, end: 3 },
        ],
      },
      error: null,
    });
    const { result } = render();
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => { await result.current.handleTranscribe(result.current.recordings[0]); });
    expect(invokeMock).toHaveBeenCalledWith('transcribe-recording', { body: { recordingId: 'g1' } });
    await waitFor(() => expect(result.current.transcriptionDialog).toBe(true));
    expect(result.current.currentTranscription?.segments.length).toBeGreaterThan(0);
    expect(logTranscricaoMock).toHaveBeenCalledWith('cs1');

    invokeMock.mockResolvedValueOnce({
      data: {
        success: true, overall_sentiment: 'positive', sentiment_score: 0.8,
        emotions: {}, key_moments: [], summary: 's', customer_satisfaction_estimate: 90,
      },
      error: null,
    });
    await act(async () => { await result.current.handleAnalyzeSentiment(); });
    await waitFor(() => expect(result.current.currentTranscription?.sentiment).toBeTruthy());
  });

  it.each([
    [403, 'SEM_PERMISSAO', 'Seu acesso não inclui esta gravação'],
    [404, 'NAO_ENCONTRADA', 'Gravação não encontrada'],
    [503, 'UPSTREAM_UNAVAILABLE', 'Serviço não configurado'],
  ])('transcrição recusada com %i mostra o motivo', async (status, code, error) => {
    invokeMock.mockResolvedValueOnce({ data: null, error: { context: new Response(JSON.stringify({ code, error }), { status, headers: { 'Content-Type': 'application/json' } }) } });
    const { result } = render();
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => { await result.current.handleTranscribe(result.current.recordings[0]); });
    expect(toast.error).toHaveBeenCalledWith(error);
    expect(result.current.transcriptionDialog).toBe(false);
    expect(result.current.transcribing).toBeNull();
  });

  it('erros de transcrição e de sentimento viram aviso', async () => {
    invokeMock.mockResolvedValueOnce({ data: null, error: { message: 'fail' } });
    const { result } = render();
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => { await result.current.handleTranscribe(result.current.recordings[0]); });
    expect(toast.error).toHaveBeenCalledWith('Erro ao transcrever gravação');

    invokeMock.mockResolvedValueOnce({ data: { success: false, error: 'nope' }, error: null });
    await act(async () => { await result.current.handleTranscribe(result.current.recordings[0]); });

    await act(async () => { await result.current.handleAnalyzeSentiment(); });

    invokeMock.mockResolvedValueOnce({
      data: { success: true, text: 't', words: [{ speaker: 'A', text: 'x', start: 0, end: 1 }] },
      error: null,
    });
    await act(async () => { await result.current.handleTranscribe(result.current.recordings[0]); });
    invokeMock.mockResolvedValueOnce({ data: null, error: { message: 'err' } });
    await act(async () => { await result.current.handleAnalyzeSentiment(); });
    expect(toast.error).toHaveBeenCalledWith('Erro ao analisar sentimento');
  });

  it('não expõe nada de baixar nem de excluir', async () => {
    const { result } = render();
    await waitFor(() => expect(result.current.loading).toBe(false));
    const api = result.current as unknown as Record<string, unknown>;
    expect(api.handleDownload).toBeUndefined();
    expect(api.handleDelete).toBeUndefined();
  });
});
