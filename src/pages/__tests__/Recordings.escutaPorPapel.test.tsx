import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

const { useRecordingsMock, handlePlayMock } = vi.hoisted(() => ({
  useRecordingsMock: vi.fn(),
  handlePlayMock: vi.fn(),
}));

vi.mock('@/components/calls/AvisoDeEquipe', () => ({ AvisoDeEquipe: () => null }));
vi.mock('@/hooks/useSituacaoDaTranscricao', () => ({ useSituacaoDaTranscricao: () => ({}) }));
vi.mock('@/hooks/usePageTitle', () => ({ usePageTitle: vi.fn() }));
vi.mock('@/hooks/useRecordings', () => ({
  useRecordings: useRecordingsMock,
  podeOuvir: (r: { tem_audio: boolean; gravacao_id: string | null }) => r.tem_audio && !!r.gravacao_id,
}));
vi.mock('@/components/recordings/TranscriptionDialog', () => ({ TranscriptionDialog: () => <div /> }));
vi.mock('@/hooks/auth/useAuthState', () => ({
  useAuthState: () => ({ authState: { profile: { role: 'admin', full_name: 'Ana Souza' } } }),
}));

import Recordings from '../Recordings';

// O Slider (Radix) mede o elemento ao montar; o jsdom não tem a API.
if (!('ResizeObserver' in globalThis)) {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
    observe() {} unobserve() {} disconnect() {}
  };
}

const baseGravacao = {
  id: 'r1', ligacao_id: 'cs1', gravacao_id: 'g1' as string | null, tem_audio: true, audio_arquivado: false,
  telefone: '11999999999', cliente_nome: 'Maria', atendente_nome: 'João',
  iniciada_em: '2024-01-01T10:00:00Z', duracao_segundos: 95,
  direcao: 'inbound' as const, status: 'completed', origem: 'hello',
};

const base = {
  recordings: [baseGravacao], allRecordingsCount: 1, totalCount: 1, loading: false, situacao: 'ok', recarregar: vi.fn(), loadingMore: false,
  hasMore: false, loadMore: vi.fn(), searchTerm: '', setSearchTerm: vi.fn(),
  playingId: null as string | null, isPlaying: false, currentTime: 0, duration: 0, volume: 1,
  setVolume: vi.fn(), isMuted: false, setIsMuted: vi.fn(), transcribing: null, analyzingSentiment: false,
  transcriptionDialog: false, setTranscriptionDialog: vi.fn(), currentTranscription: null,
  currentRecording: undefined, handlePlay: handlePlayMock, handleSeek: vi.fn(), handleSkip: vi.fn(),
  handleTranscribe: vi.fn(), handleAnalyzeSentiment: vi.fn(),
};

describe('Recordings — escutar por papel, sem baixar', () => {
  beforeEach(() => { vi.clearAllMocks(); useRecordingsMock.mockReturnValue(base); });

  it('toca pelo botão Ouvir, identificado pela data e hora da ligação', () => {
    render(<Recordings />);
    const botao = screen.getByRole('button', { name: /ouvir a gravação de 01\/01\/2024/i });
    fireEvent.click(botao);
    expect(handlePlayMock).toHaveBeenCalledWith(baseGravacao);
  });

  it('mostra os campos das ligações antigas: telefone, cliente, atendente, duração e origem', () => {
    render(<Recordings />);
    expect(screen.getByText('11999999999')).toBeTruthy();
    expect(screen.getByText('Maria')).toBeTruthy();
    expect(screen.getByText('João')).toBeTruthy();
    expect(screen.getByText('hello')).toBeTruthy();
    expect(screen.getByText('Receptiva')).toBeTruthy();
    expect(screen.getByText('1:35')).toBeTruthy();
  });

  it('não oferece baixar nem excluir em lugar nenhum', () => {
    render(<Recordings />);
    expect(screen.queryByRole('button', { name: /baixar/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /excluir/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /baixar/i })).toBeNull();
    expect(screen.queryByText(/baixar/i)).toBeNull();
    expect(screen.queryByText(/download/i)).toBeNull();
  });

  it('ligação sem áudio aparece identificada e sem botão de ouvir', () => {
    useRecordingsMock.mockReturnValue({
      ...base,
      recordings: [{ ...baseGravacao, id: 'r2', gravacao_id: null, tem_audio: false }],
    });
    render(<Recordings />);
    expect(screen.getByText('Sem áudio')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /ouvir a gravação/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /transcrever/i })).toBeNull();
  });

  it('ligação antiga com som ainda não trazido diz que está arquivado', () => {
    useRecordingsMock.mockReturnValue({
      ...base,
      recordings: [{ ...baseGravacao, id: 'r3', gravacao_id: null, tem_audio: false, audio_arquivado: true }],
    });
    render(<Recordings />);
    expect(screen.getByText('Áudio arquivado')).toBeTruthy();
    expect(screen.queryByText('Sem áudio')).toBeNull();
    expect(screen.queryByRole('button', { name: /ouvir a gravação/i })).toBeNull();
  });

  it('enquanto toca, o mesmo botão pausa e continua pedindo a mesma gravação', () => {
    useRecordingsMock.mockReturnValue({ ...base, playingId: 'r1', isPlaying: true, currentRecording: baseGravacao });
    render(<Recordings />);
    const pausar = screen.getByRole('button', { name: /pausar a gravação de 01\/01\/2024/i });
    fireEvent.click(pausar);
    expect(handlePlayMock).toHaveBeenCalledWith(baseGravacao);
  });

  it('lista ainda não criada: diz que está em preparação, sem número e sem culpar a pessoa', () => {
    useRecordingsMock.mockReturnValue({ ...base, situacao: 'em_preparo', recordings: [], allRecordingsCount: 0, totalCount: null });
    render(<Recordings />);
    expect(screen.getByText('Gravações em preparação')).toBeTruthy();
    expect(screen.queryByText(/ligações/)).toBeNull();
    expect(screen.queryByText(/Nenhuma gravação/)).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('falha de verdade aparece como falha e deixa tentar de novo', () => {
    const recarregar = vi.fn();
    useRecordingsMock.mockReturnValue({ ...base, situacao: 'erro', recarregar, recordings: [], allRecordingsCount: 0, totalCount: null });
    render(<Recordings />);
    expect(screen.getByRole('alert').textContent).toContain('Não foi possível carregar as gravações');
    expect(screen.queryByText('Gravações em preparação')).toBeNull();
    expect(screen.queryByText(/Nenhuma gravação/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(recarregar).toHaveBeenCalledTimes(1);
  });

  it('lista vazia diz que o banco não liberou nada, sem inventar número', () => {
    useRecordingsMock.mockReturnValue({ ...base, recordings: [], allRecordingsCount: 0, totalCount: 0 });
    render(<Recordings />);
    expect(screen.getByText(/0 ligações/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /carregar mais/i })).toBeNull();
  });
});
