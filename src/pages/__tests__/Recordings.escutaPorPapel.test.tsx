import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

const { useRecordingsMock, playMock } = vi.hoisted(() => ({
  useRecordingsMock: vi.fn(),
  playMock: vi.fn(),
}));

vi.mock('@/hooks/usePageTitle', () => ({ usePageTitle: vi.fn() }));
vi.mock('@/hooks/useDebouncedSearchParam', () => ({
  useDebouncedSearchParam: () => ({ inputValue: '', debouncedValue: '', setValue: vi.fn(), clear: vi.fn() }),
}));
vi.mock('@/hooks/useRecordings', () => ({ useRecordings: useRecordingsMock }));
vi.mock('@/components/recordings/TranscriptionDialog', () => ({ TranscriptionDialog: () => <div /> }));

import Recordings from '../Recordings';

const daEquipe = {
  id: 'r1', file_path: 'recordings/cs1/a.webm', conference_id: null, call_session_id: 'cs1',
  duration_seconds: 45, file_size_bytes: 2048, participant_count: 2,
  recorded_at: '2024-01-01T10:05:00Z', created_at: '2024-01-01T10:05:00Z',
  call_sessions: {
    caller_phone: '+55 11 98888-7777', caller_name: 'Cliente Maria', agent_name: 'Bruno Lima',
    started_at: '2024-01-01T10:00:00Z', duration_seconds: 48, direction: 'outbound',
    origem_sistema: 'Bitrix',
  },
};

const antigaSemAudio = {
  id: 'r2', file_path: '', conference_id: null, call_session_id: null,
  duration_seconds: 30, file_size_bytes: null, participant_count: null,
  recorded_at: '2023-05-02T09:00:00Z', created_at: '2023-05-02T09:00:00Z',
  call_sessions: null,
};

const base = {
  allRecordingsCount: 2, totalCount: 2, loading: false, loadingMore: false, hasMore: false,
  loadMore: vi.fn(), searchTerm: '', setSearchTerm: vi.fn(),
  playingId: null, isPlaying: false, currentTime: 0, duration: 0, volume: 1, setVolume: vi.fn(),
  isMuted: false, setIsMuted: vi.fn(), transcribing: null, analyzingSentiment: false,
  transcriptionDialog: false, setTranscriptionDialog: vi.fn(), currentTranscription: null,
  currentRecording: undefined, handlePlay: playMock, handleSeek: vi.fn(), handleSkip: vi.fn(),
  handleDelete: vi.fn(), handleTranscribe: vi.fn(), handleAnalyzeSentiment: vi.fn(),
};

// Três papéis já filtrados pelo hook; a tela só recebe o que o papel pode escutar.
const porPapel: Record<string, (typeof daEquipe | typeof antigaSemAudio)[]> = {
  atendente: [daEquipe],
  gestor: [daEquipe],
  diretoria: [daEquipe, antigaSemAudio],
};

const renderPara = (papel: keyof typeof porPapel) => {
  useRecordingsMock.mockReturnValue({
    ...base,
    recordings: porPapel[papel],
    allRecordingsCount: porPapel[papel].length,
    totalCount: porPapel[papel].length,
  });
  return render(<Recordings />);
};

describe('Recordings: escutar por papel, sem baixar', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('atendente vê só a gravação que pode ouvir', () => {
    renderPara('atendente');
    expect(screen.getAllByRole('button', { name: 'Ouvir a gravação' })).toHaveLength(1);
  });

  it('gestor vê a gravação da equipe', () => {
    renderPara('gestor');
    expect(screen.getAllByRole('button', { name: 'Ouvir a gravação' })).toHaveLength(1);
    expect(screen.getByText('Bruno Lima')).toBeTruthy();
  });

  it('diretoria vê todas, inclusive a ligação antiga sem áudio', () => {
    renderPara('diretoria');
    expect(screen.getAllByRole('button', { name: 'Ouvir a gravação' })).toHaveLength(1);
    expect(screen.getByText('Sem áudio')).toBeTruthy();
  });

  it('tocar a gravação pede a escuta pelo player', () => {
    renderPara('atendente');
    fireEvent.click(screen.getByRole('button', { name: 'Ouvir a gravação' }));
    expect(playMock).toHaveBeenCalledWith(daEquipe);
  });

  it('não existe botão nem link de baixar', () => {
    renderPara('diretoria');
    expect(screen.queryByRole('button', { name: /baixar/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /baixar/i })).toBeNull();
  });

  it('mostra os campos da ligação: telefone, cliente, atendente, data, duração e origem', () => {
    renderPara('gestor');
    expect(screen.getByText('+55 11 98888-7777')).toBeTruthy();
    expect(screen.getByText('Cliente Maria')).toBeTruthy();
    expect(screen.getByText('Bruno Lima')).toBeTruthy();
    // started_at da ligação (10:00Z) no fuso do ambiente (UTC-3).
    expect(screen.getByText("01/01/2024 às 07:00")).toBeTruthy();
    expect(screen.getByText(/^\d+:\d{2}$/)).toBeTruthy();
    // Origem: a ligação tem origem no Bitrix e é ativa (outbound).
    expect(screen.getByText('Bitrix')).toBeTruthy();
  });
});
