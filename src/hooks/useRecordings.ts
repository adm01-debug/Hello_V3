import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

import { useAuditLog } from '@/hooks/useAuditLog';
import { useAuth } from '@/hooks/useAuth';
import { logger } from '@/lib/logger';
import { safeFormatDate } from "@/lib/safe-date";
import { podeEscutar, type AtendenteGravacao, type IdentidadeEscuta } from '@/lib/recordings/escuta';

/** Linha da ligação embutida na gravação; define os campos da tabela e o escopo da escuta. */
type SessaoDaGravacao = {
  caller_phone: string | null; caller_name: string | null; agent_name: string | null;
  started_at: string; duration_seconds: number | null; direction: string | null; origem_sistema: string | null;
};

export interface Recording {
  id: string; file_path: string; conference_id: string | null;
  call_session_id: string | null; duration_seconds: number | null;
  file_size_bytes: number | null; participant_count: number | null;
  recorded_at: string; created_at: string;
  /** Presente quando o `call_session_id` da gravação aponta para uma ligação existente. */
  call_sessions?: SessaoDaGravacao | null;
}

export interface TranscriptionSegment {
  speaker: string; text: string; start_time: number | null; end_time: number | null;
}

export interface SentimentAnalysis {
  overall_sentiment: 'positive' | 'negative' | 'neutral' | 'mixed';
  sentiment_score: number;
  emotions: { joy: number; sadness: number; anger: number; fear: number; surprise: number };
  key_moments: { text: string; sentiment: string; emotion: string }[];
  summary: string;
  customer_satisfaction_estimate: number;
}

export function useRecordings() {
  const { logCallRecordingListen, logCallTranscriptionAccess } = useAuditLog();
  const { profile } = useAuth();
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const pageRef = useRef(0);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [transcribing, setTranscribing] = useState<string | null>(null);
  const [analyzingSentiment, setAnalyzingSentiment] = useState(false);
  const [transcriptionDialog, setTranscriptionDialog] = useState(false);
  const [currentTranscription, setCurrentTranscription] = useState<{
    text: string; segments: TranscriptionSegment[]; recording: Recording | null; sentiment?: SentimentAnalysis | null;
  } | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Departamento do usuário: é `agents.department` do ramo de atendimento
  // vinculado ao login (`user_profiles.agent_id`). Define a equipe do gestor.
  const departamentoUsuario = useRef<string | null>(null);
  useEffect(() => {
    const agentId = profile?.agent_id;
    if (!agentId) return;
    void supabase
      .from('agents')
      .select('department')
      .eq('id', agentId)
      .maybeSingle()
      .then(({ data }) => { departamentoUsuario.current = data?.department ?? null; });
  }, [profile?.agent_id]);

  const identidadeEscuta = (): IdentidadeEscuta => ({
    role: profile?.role,
    fullName: profile?.full_name,
    department: departamentoUsuario.current,
  });

  useEffect(() => { fetchRecordings(); }, []);
  useEffect(() => { if (audioRef.current) audioRef.current.volume = isMuted ? 0 : volume; }, [volume, isMuted]);

  // Paginas de 50: sem .range() o PostgREST corta em 1000 linhas e a tela mostra
  // "X gravacoes" mentindo sobre o que existe de fato.
  const PAGE_SIZE = 50;

  const fetchRecordings = async (pageToFetch = 0) => {
    try {
      const from = pageToFetch * PAGE_SIZE;
      // A ligação vem embutida na gravação para a tabela mostrar telefone, cliente,
      // atendente, data, duração e origem sem quebrar quando a ligação antiga não
      // tem linha em `call_sessions` (aí o embed vem nulo e a gravação continua).
      const { data, error, count } = await supabase
        .from('call_recordings')
        .select('*, call_sessions(caller_phone, caller_name, agent_name, started_at, duration_seconds, direction, origem_sistema)', pageToFetch === 0 ? { count: 'exact' } : undefined)
        .order('recorded_at', { ascending: false })
        .range(from, from + PAGE_SIZE - 1);
      if (error) throw error;
      const rows = (data || []) as Recording[];
      if (pageToFetch === 0 && typeof count === 'number') setTotalCount(count);
      setHasMore(rows.length === PAGE_SIZE);
      setRecordings(prev => (pageToFetch === 0 ? rows : [...prev, ...rows]));
    } catch (error) { logger.error('Error fetching recordings:', error); toast.error('Erro ao carregar gravações'); }
    finally { if (pageToFetch === 0) setLoading(false); }
  };

  const loadMore = async () => {
    if (!hasMore || loadingMore) return;
    setLoadingMore(true);
    try { await fetchRecordings(pageRef.current + 1); pageRef.current += 1; }
    finally { setLoadingMore(false); }
  };

  const getSignedUrl = async (filePath: string): Promise<string | null> => {
    // 60s: janela curta, só para o player começar a tocar; não serve para guardar
    // nem baixar a gravação depois.
    const { data, error } = await supabase.storage.from('call-recordings').createSignedUrl(filePath, 60);
    if (error) { logger.error('Error getting signed URL:', error); return null; }
    return data.signedUrl;
  };

  const handlePlay = async (recording: Recording) => {
    if (playingId === recording.id) {
      if (isPlaying) { audioRef.current?.pause(); setIsPlaying(false); } else { audioRef.current?.play(); setIsPlaying(true); }
      return;
    }
    if (!podeEscutar(identidadeEscuta(), atendenteDa(recording))) {
      toast.error('Sua função não dá acesso a esta gravação');
      return;
    }
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    // Decisão do dono (26/12/2026): gravação se escuta, não se baixa. A URL curta
    // (60s) só serve para o player e cada escuta deixa quem ouviu, qual e quando.
    const url = await getSignedUrl(recording.file_path);
    if (!url) { toast.error('Erro ao carregar áudio'); return; }
    void logCallRecordingListen(recording.id, recording.call_session_id);
    setPlayingId(recording.id); setCurrentTime(0);
    const audio = new Audio(url);
    audioRef.current = audio;
    audio.volume = isMuted ? 0 : volume;
    audio.onloadedmetadata = () => setDuration(audio.duration);
    audio.ontimeupdate = () => setCurrentTime(audio.currentTime);
    audio.onended = () => { setIsPlaying(false); setCurrentTime(0); };
    audio.play(); setIsPlaying(true);
  };

  const handleSeek = (value: number[]) => { if (audioRef.current) { audioRef.current.currentTime = value[0]; setCurrentTime(value[0]); } };
  const handleSkip = (seconds: number) => { if (audioRef.current) audioRef.current.currentTime = Math.max(0, Math.min(duration, audioRef.current.currentTime + seconds)); };

  const handleDelete = async (recording: Recording) => {
    if (!confirm('Tem certeza que deseja excluir esta gravação?')) return;
    try {
      const { error: storageError } = await supabase.storage.from('call-recordings').remove([recording.file_path]);
      if (storageError) throw storageError;
      const { error: dbError } = await supabase.from('call_recordings').delete().eq('id', recording.id);
      if (dbError) throw dbError;
      setRecordings(prev => prev.filter(r => r.id !== recording.id));
      if (playingId === recording.id) { audioRef.current?.pause(); setPlayingId(null); setIsPlaying(false); }
      toast.success('Gravação excluída');
    } catch (error) { logger.error('Error deleting recording:', error); toast.error('Erro ao excluir gravação'); }
  };

  const handleTranscribe = async (recording: Recording) => {
    setTranscribing(recording.id);
    logCallTranscriptionAccess(recording.call_session_id || recording.id);
    try {
      toast.info('Iniciando transcrição...', { duration: 3000 });
      const { data, error } = await supabase.functions.invoke('transcribe-recording', { body: { recordingId: recording.id, filePath: recording.file_path } });
      if (error) throw error;
      if (data.success) {
        const segments: TranscriptionSegment[] = [];
        if (data.words?.length > 0) {
          let currentSpeaker = '', currentText = '', startTime = 0;
          for (const word of data.words) {
            const speaker = word.speaker || 'Speaker';
            if (speaker !== currentSpeaker && currentText) { segments.push({ speaker: currentSpeaker, text: currentText.trim(), start_time: startTime, end_time: word.start }); currentText = ''; startTime = word.start; }
            currentSpeaker = speaker; currentText += word.text + ' ';
          }
          if (currentText) segments.push({ speaker: currentSpeaker, text: currentText.trim(), start_time: startTime, end_time: data.words[data.words.length - 1]?.end || 0 });
        }
        setCurrentTranscription({ text: data.text, segments, recording }); setTranscriptionDialog(true);
        toast.success('Transcrição concluída!');
      } else throw new Error(data.error || 'Erro desconhecido');
    } catch (error) { logger.error('Transcription error:', error); toast.error('Erro ao transcrever gravação'); }
    finally { setTranscribing(null); }
  };

  const handleAnalyzeSentiment = async () => {
    if (!currentTranscription?.text) return;
    setAnalyzingSentiment(true);
    try {
      toast.info('Analisando sentimento...', { duration: 3000 });
      const { data, error } = await supabase.functions.invoke('analyze-sentiment', { body: { transcription: currentTranscription.text, callSessionId: currentTranscription.recording?.call_session_id } });
      if (error) throw error;
      if (data.success) {
        setCurrentTranscription(prev => prev ? { ...prev, sentiment: { overall_sentiment: data.overall_sentiment, sentiment_score: data.sentiment_score, emotions: data.emotions, key_moments: data.key_moments, summary: data.summary, customer_satisfaction_estimate: data.customer_satisfaction_estimate } } : null);
        toast.success('Análise de sentimento concluída!');
      } else throw new Error(data.error || 'Erro desconhecido');
    } catch (error) { logger.error('Sentiment analysis error:', error); toast.error('Erro ao analisar sentimento'); }
    finally { setAnalyzingSentiment(false); }
  };

  // Decisão do dono (26/12/2026): atendente ouve as próprias, gestor as da equipe,
  // diretoria e administrador todas. O que está fora do escopo nem aparece.
  const visiveis = recordings.filter(r => podeEscutar(identidadeEscuta(), atendenteDa(r)));

  const filteredRecordings = visiveis.filter(r => {
    const s = searchTerm.toLowerCase();
    return r.conference_id?.toLowerCase().includes(s) || r.call_session_id?.toLowerCase().includes(s) || safeFormatDate(r.recorded_at, 'dd/MM/yyyy HH:mm').includes(s);
  });

  const currentRecording = visiveis.find(r => r.id === playingId);

  return {
    recordings: filteredRecordings, allRecordingsCount: visiveis.length, totalCount, hasMore, loadingMore, loadMore,
    loading, searchTerm, setSearchTerm,
    playingId, isPlaying, currentTime, duration, volume, setVolume, isMuted, setIsMuted, transcribing,
    analyzingSentiment, transcriptionDialog, setTranscriptionDialog, currentTranscription, currentRecording,
    handlePlay, handleSeek, handleSkip, handleDelete, handleTranscribe, handleAnalyzeSentiment,
  };
}

/**
 * Quem atendeu a gravação. `agent_name` é o que o softphone grava (o nome do
 * perfil); o departamento vem do ramo de atendimento com esse mesmo nome.
 * Gravação antiga sem ligação registrada fica com os dois nulos e só aparece
 * para diretoria/administração.
 */
export function atendenteDa(recording: Recording): AtendenteGravacao {
  return {
    agentName: recording.call_sessions?.agent_name ?? null,
    department: null,
  };
}
