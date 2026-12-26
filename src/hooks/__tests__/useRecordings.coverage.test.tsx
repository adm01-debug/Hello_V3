import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

const { invokeMock, createSignedUrlMock, removeMock, rangeMock, deleteEqMock, agentsMaybeSingleMock } = vi.hoisted(() => ({
  agentsMaybeSingleMock: vi.fn(),
  invokeMock: vi.fn(),
  createSignedUrlMock: vi.fn(),
  removeMock: vi.fn(),
  rangeMock: vi.fn(),
  deleteEqMock: vi.fn(),
}));

vi.mock('@/lib/logger', () => {
  const lvl = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
  return { logger: { create: vi.fn(() => lvl), ...lvl } };
});

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

const { logCallRecordingListenMock } = vi.hoisted(() => ({ logCallRecordingListenMock: vi.fn() }));

vi.mock('@/hooks/useAuditLog', () => ({
  useAuditLog: () => ({
    logCallRecordingListen: logCallRecordingListenMock,
    logCallTranscriptionAccess: vi.fn(),
  }),
}));

const { perfilMock } = vi.hoisted(() => ({
  perfilMock: { current: { id: 'u1', email: 'ana@x.com', full_name: 'Ana Souza', role: 'admin' as string | null, agent_id: null as string | null } },
}));

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ profile: perfilMock.current }),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn((tabela: string) => tabela === 'agents'
      // Departamento do usuário logado: definido por teste em `departamentoUsuarioMock`.
      ? { select: vi.fn(() => ({ eq: vi.fn(() => ({ maybeSingle: agentsMaybeSingleMock })) })) }
      : {
        select: vi.fn(() => ({ order: vi.fn(() => ({ range: rangeMock })) })),
        delete: vi.fn(() => ({ eq: deleteEqMock })),
      }),
    storage: {
      from: vi.fn(() => ({
        createSignedUrl: createSignedUrlMock,
        remove: removeMock,
      })),
    },
    functions: { invoke: invokeMock },
  },
}));

import { useRecordings } from '@/hooks/useRecordings';
import { toast } from 'sonner';

const rows = [
  { id: 'r1', file_path: 'a/b.webm', conference_id: 'CONF1', call_session_id: 'cs1', duration_seconds: 60, file_size_bytes: 100, participant_count: 2, recorded_at: '2024-01-01T10:00:00Z', created_at: '2024-01-01T10:00:00Z' },
  { id: 'r2', file_path: 'a/c.webm', conference_id: null, call_session_id: null, duration_seconds: null, file_size_bytes: null, participant_count: null, recorded_at: '2024-02-02T11:00:00Z', created_at: '2024-02-02T11:00:00Z' },
];

beforeEach(() => {
  logCallRecordingListenMock.mockReset();
  perfilMock.current = { id: 'u1', email: 'ana@x.com', full_name: 'Ana Souza', role: 'admin', agent_id: null };
  agentsMaybeSingleMock.mockResolvedValue({ data: null, error: null });
  rangeMock.mockResolvedValue({ data: rows, error: null, count: rows.length });
  createSignedUrlMock.mockResolvedValue({ data: { signedUrl: 'http://x/file' }, error: null });
  removeMock.mockResolvedValue({ error: null });
  deleteEqMock.mockResolvedValue({ error: null });
  invokeMock.mockResolvedValue({ data: { success: true, text: 'hello', words: [] }, error: null });
  (globalThis as Record<string, unknown>).Audio = class {
    volume = 1; currentTime = 0; duration = 0;
    onloadedmetadata: (() => void) | null = null;
    ontimeupdate: (() => void) | null = null;
    onended: (() => void) | null = null;
    play = vi.fn(); pause = vi.fn();
    constructor(public src: string) {}
  };
  (globalThis as Record<string, unknown>).confirm = vi.fn(() => true);
});

describe('useRecordings', () => {
  it('fetches recordings and filters', async () => {
    const { result } = renderHook(() => useRecordings());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.allRecordingsCount).toBe(2);

    act(() => result.current.setSearchTerm('conf1'));
    await waitFor(() => expect(result.current.recordings.length).toBe(1));

    act(() => result.current.setSearchTerm('01/01/2024'));
    await waitFor(() => expect(result.current.recordings.length).toBeGreaterThanOrEqual(1));
  });

  it('handles fetch error', async () => {
    rangeMock.mockResolvedValueOnce({ data: null, error: { message: 'boom' } });
    const { result } = renderHook(() => useRecordings());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(toast.error).toHaveBeenCalledWith('Erro ao carregar gravações');
  });

  it('pagina as gravacoes em blocos de 50 e carrega a proxima pagina', async () => {
    const page1 = Array.from({ length: 50 }, (_, i) => ({ ...rows[0], id: `p1-${i}` }));
    rangeMock.mockResolvedValueOnce({ data: page1, error: null, count: 120 });

    const { result } = renderHook(() => useRecordings());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(rangeMock).toHaveBeenCalledWith(0, 49);
    expect(result.current.allRecordingsCount).toBe(50);
    expect(result.current.totalCount).toBe(120);
    expect(result.current.hasMore).toBe(true);

    rangeMock.mockResolvedValueOnce({ data: [{ ...rows[1], id: 'p2-0' }], error: null, count: null });
    await act(async () => { await result.current.loadMore(); });
    expect(rangeMock).toHaveBeenLastCalledWith(50, 99);
    expect(result.current.allRecordingsCount).toBe(51);
    expect(result.current.hasMore).toBe(false);

    // Sem mais paginas, loadMore nao volta a consultar o banco.
    const calls = rangeMock.mock.calls.length;
    await act(async () => { await result.current.loadMore(); });
    expect(rangeMock.mock.calls.length).toBe(calls);
  });

  it('plays, toggles pause/play, seeks, skips', async () => {
    const { result } = renderHook(() => useRecordings());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => { await result.current.handlePlay(rows[0]); });
    await waitFor(() => expect(result.current.playingId).toBe('r1'));
    expect(result.current.isPlaying).toBe(true);

    // toggle pause
    await act(async () => { await result.current.handlePlay(rows[0]); });
    expect(result.current.isPlaying).toBe(false);
    // toggle play again
    await act(async () => { await result.current.handlePlay(rows[0]); });
    expect(result.current.isPlaying).toBe(true);

    // play a different one (replaces audio)
    await act(async () => { await result.current.handlePlay(rows[1]); });
    await waitFor(() => expect(result.current.playingId).toBe('r2'));

    act(() => result.current.handleSeek([5]));
    act(() => result.current.handleSkip(10));
    act(() => result.current.handleSkip(-100));
    act(() => result.current.setVolume(0.5));
    act(() => result.current.setIsMuted(true));
  });

  it('handlePlay error when no signed url', async () => {
    createSignedUrlMock.mockResolvedValueOnce({ data: null, error: { message: 'x' } });
    const { result } = renderHook(() => useRecordings());
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => { await result.current.handlePlay(rows[0]); });
    expect(toast.error).toHaveBeenCalledWith('Erro ao carregar áudio');
  });


  // Registro da escuta: quem ouviu, qual gravação e quando ficam em audit_logs.
  it('registra a escuta com link curto, sem download', async () => {
    const { result } = renderHook(() => useRecordings());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => { await result.current.handlePlay(rows[0]); });

    expect(createSignedUrlMock).toHaveBeenCalledWith('a/b.webm', 60);
    expect(logCallRecordingListenMock).toHaveBeenCalledTimes(1);
    expect(logCallRecordingListenMock).toHaveBeenCalledWith('r1', 'cs1');
    // Não existe mais caminho de download na tela.
    expect(result.current).not.toHaveProperty('handleDownload');
  });

  it('pausar e retomar a mesma gravação não conta como nova escuta', async () => {
    const { result } = renderHook(() => useRecordings());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => { await result.current.handlePlay(rows[0]); });
    await act(async () => { await result.current.handlePlay(rows[0]); });
    await act(async () => { await result.current.handlePlay(rows[0]); });

    expect(logCallRecordingListenMock).toHaveBeenCalledTimes(1);
  });

  it('não registra escuta quando a gravação nem carrega', async () => {
    createSignedUrlMock.mockResolvedValueOnce({ data: null, error: { message: 'x' } });
    const { result } = renderHook(() => useRecordings());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => { await result.current.handlePlay(rows[0]); });

    expect(logCallRecordingListenMock).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith('Erro ao carregar áudio');
  });

  it('deletes recording (success, cancel and error)', async () => {
    const { result } = renderHook(() => useRecordings());
    await waitFor(() => expect(result.current.loading).toBe(false));

    // play then delete the playing one
    await act(async () => { await result.current.handlePlay(rows[0]); });
    await act(async () => { await result.current.handleDelete(rows[0]); });
    expect(toast.success).toHaveBeenCalledWith('Gravação excluída');

    // cancel
    (globalThis as Record<string, unknown>).confirm = vi.fn(() => false);
    await act(async () => { await result.current.handleDelete(rows[1]); });

    // error path
    (globalThis as Record<string, unknown>).confirm = vi.fn(() => true);
    removeMock.mockResolvedValueOnce({ error: { message: 'storage err' } });
    await act(async () => { await result.current.handleDelete(rows[1]); });
    expect(toast.error).toHaveBeenCalledWith('Erro ao excluir gravação');
  });

  it('transcribes with words building segments + sentiment', async () => {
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
    const { result } = renderHook(() => useRecordings());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => { await result.current.handleTranscribe(rows[0]); });
    await waitFor(() => expect(result.current.transcriptionDialog).toBe(true));
    expect(result.current.currentTranscription?.segments.length).toBeGreaterThan(0);

    // analyze sentiment success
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

  it('transcribe error and unsuccessful response', async () => {
    invokeMock.mockResolvedValueOnce({ data: null, error: { message: 'fail' } });
    const { result } = renderHook(() => useRecordings());
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => { await result.current.handleTranscribe(rows[0]); });
    expect(toast.error).toHaveBeenCalledWith('Erro ao transcrever gravação');

    invokeMock.mockResolvedValueOnce({ data: { success: false, error: 'nope' }, error: null });
    await act(async () => { await result.current.handleTranscribe(rows[0]); });

    // analyze sentiment with no transcription returns early
    await act(async () => { await result.current.handleAnalyzeSentiment(); });

    // set a transcription then trigger sentiment error
    invokeMock.mockResolvedValueOnce({
      data: { success: true, text: 't', words: [{ speaker: 'A', text: 'x', start: 0, end: 1 }] },
      error: null,
    });
    await act(async () => { await result.current.handleTranscribe(rows[0]); });
    invokeMock.mockResolvedValueOnce({ data: null, error: { message: 'err' } });
    await act(async () => { await result.current.handleAnalyzeSentiment(); });
    expect(toast.error).toHaveBeenCalledWith('Erro ao analisar sentimento');
  });
});
