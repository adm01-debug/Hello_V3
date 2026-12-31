import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

import { useAuditLog } from '@/hooks/useAuditLog';
import { logger } from '@/lib/logger';
import { carregarGravacao } from '@/lib/recordings/ouvirGravacao';
import { motivoDaEdge, parseEdgeErrorFromContext } from '@/lib/edgeError';

/**
 * Linha da view `gravacoes_lista` (contrato da tarefa 151). O banco já devolve
 * só o que a pessoa pode ouvir: atendente as dele, gestor as da equipe,
 * diretoria e administrador todas. A tela não filtra por papel.
 */
export interface Recording {
  /** Chave da linha. */
  id: string;
  ligacao_id: string | null;
  /** Nulo = ligação sem arquivo de áudio. */
  gravacao_id: string | null;
  tem_audio: boolean;
  /** O som da ligação antiga existe na cópia local, mas ainda não veio para o Hello. */
  audio_arquivado: boolean;
  telefone: string | null;
  cliente_nome: string | null;
  atendente_nome: string | null;
  iniciada_em: string;
  duracao_segundos: number | null;
  direcao: 'inbound' | 'outbound' | null;
  status: string | null;
  /** `hello`, `bitrix` ou o sistema que pediu a ligação. */
  origem: string | null;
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

// Paginas de 50: sem .range() o PostgREST corta em 1000 linhas e a tela mostra
// "X gravacoes" mentindo sobre o que existe de fato.
const PAGE_SIZE = 50;

/** Sem arquivo de áudio não há o que tocar — e o banco recusa a escuta. */
export const podeOuvir = (recording: Recording) => recording.tem_audio && !!recording.gravacao_id;

/** Busca no banco inteiro, não só nas páginas carregadas: dia (dd/mm/aaaa), telefone, cliente ou atendente. */
export function filtroDaBusca(busca: string): { dia: [string, string] } | { ou: string } | null {
  const termo = busca.trim();
  const dia = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(termo);
  if (dia) {
    const [d, m, a] = [Number(dia[1]), Number(dia[2]), Number(dia[3])];
    return { dia: [new Date(a, m - 1, d).toISOString(), new Date(a, m - 1, d + 1).toISOString()] };
  }
  // Telefone é guardado só com dígitos; o resto perde o que tem significado no filtro do PostgREST.
  const limpo = /^[\d\s()+-]+$/.test(termo) ? termo.replace(/\D/g, '') : termo.replace(/[,()"\\*%]/g, ' ').trim();
  if (!limpo) return null;
  return { ou: ['telefone', 'cliente_nome', 'atendente_nome'].map((c) => `${c}.ilike."*${limpo}*"`).join(',') };
}

/**
 * A lista ainda não foi criada no banco: PGRST205 é a API que não a conhece, 42P01 o próprio banco.
 * Só isso é "em preparação"; sem permissão, rede ou qualquer outra falha continua sendo erro.
 */
const listaAindaNaoExiste = (error: unknown): boolean =>
  ['PGRST205', '42P01'].includes((error as { code?: string } | null)?.code ?? '');

const RECONFERIR_PREPARO_MS = 60_000;

export function useRecordings() {
  const { logCallTranscriptionAccess } = useAuditLog();
  const [searchParams, setSearchParams] = useSearchParams();
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const pageRef = useRef(0);
  const [loading, setLoading] = useState(true);
  const [situacao, setSituacao] = useState<'ok' | 'em_preparo' | 'erro'>('ok');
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
  // Só a última consulta e o último pedido de escuta valem: resposta atrasada é descartada.
  const consultaRef = useRef(0);
  const escutaRef = useRef(0);
  const liberarRef = useRef<(() => void) | null>(null);

  const pararAudio = () => {
    escutaRef.current += 1;
    audioRef.current?.pause();
    audioRef.current = null;
    liberarRef.current?.();
    liberarRef.current = null;
  };

  // Busca na URL para o link da lista continuar compartilhável, como antes.
  const searchTerm = searchParams.get('q') ?? '';
  const setSearchTerm = (valor: string) => {
    setSearchParams(prev => {
      const proximo = new URLSearchParams(prev);
      if (valor) proximo.set('q', valor); else proximo.delete('q');
      return proximo;
    }, { replace: true });
  };

  useEffect(() => { pageRef.current = 0; void fetchRecordings(); }, [searchTerm]);
  useEffect(() => { if (audioRef.current) audioRef.current.volume = isMuted ? 0 : volume; }, [volume, isMuted]);
  useEffect(() => pararAudio, []);
  // Em preparação, a tela confere de novo sozinha: quando a lista existir, ela aparece.
  useEffect(() => {
    if (situacao !== 'em_preparo') return;
    const relogio = window.setInterval(() => { pageRef.current = 0; void fetchRecordings(); }, RECONFERIR_PREPARO_MS);
    return () => window.clearInterval(relogio);
  }, [situacao, searchTerm]);

  const fetchRecordings = async (pageToFetch = 0) => {
    const consulta = ++consultaRef.current;
    try {
      const from = pageToFetch * PAGE_SIZE;
      let pedido = supabase
        .from('gravacoes_lista')
        .select('*', pageToFetch === 0 ? { count: 'exact' } : undefined)
        .order('iniciada_em', { ascending: false });
      const filtro = filtroDaBusca(searchTerm);
      if (filtro && 'dia' in filtro) pedido = pedido.gte('iniciada_em', filtro.dia[0]).lt('iniciada_em', filtro.dia[1]);
      else if (filtro) pedido = pedido.or(filtro.ou);
      const { data, error, count } = await pedido.range(from, from + PAGE_SIZE - 1);
      if (consulta !== consultaRef.current) return;
      if (error) throw error;
      const rows = (data || []) as Recording[];
      if (pageToFetch === 0 && typeof count === 'number') setTotalCount(count);
      setHasMore(rows.length === PAGE_SIZE);
      setRecordings(prev => (pageToFetch === 0 ? rows : [...prev, ...rows]));
      setSituacao('ok');
    } catch (error) {
      if (consulta !== consultaRef.current) return;
      if (listaAindaNaoExiste(error)) { setSituacao('em_preparo'); return; }
      if (pageToFetch === 0) setSituacao('erro');
      logger.error('Error fetching recordings:', error);
      toast.error('Erro ao carregar gravações');
    }
    finally { if (pageToFetch === 0) setLoading(false); }
  };

  const loadMore = async () => {
    if (!hasMore || loadingMore) return;
    setLoadingMore(true);
    try { await fetchRecordings(pageRef.current + 1); pageRef.current += 1; }
    finally { setLoadingMore(false); }
  };

  const handlePlay = async (recording: Recording) => {
    // Pausar e retomar não passa pela função: só abrir de novo conta como escuta.
    if (playingId === recording.id) {
      if (isPlaying) { audioRef.current?.pause(); setIsPlaying(false); } else { void audioRef.current?.play(); setIsPlaying(true); }
      return;
    }
    if (!podeOuvir(recording) || !recording.gravacao_id) {
      toast.error('Esta ligação não tem áudio gravado.');
      return;
    }
    pararAudio();
    setPlayingId(null); setIsPlaying(false);
    const pedido = escutaRef.current;

    // Decisão do dono (26/12/2026): gravação se escuta, não se baixa. A função
    // confere o papel, registra quem ouviu e só então libera o áudio.
    const carregado = await carregarGravacao(recording.gravacao_id);
    if (pedido !== escutaRef.current) { if (carregado.ok) carregado.liberar(); return; }
    if (!carregado.ok) { toast.error(carregado.erro.mensagem); return; }

    liberarRef.current = carregado.liberar;
    setPlayingId(recording.id); setCurrentTime(0); setDuration(0);
    const audio = new Audio(carregado.url);
    audioRef.current = audio;
    audio.volume = isMuted ? 0 : volume;
    audio.onloadedmetadata = () => setDuration(audio.duration);
    audio.ontimeupdate = () => setCurrentTime(audio.currentTime);
    audio.onended = () => { setIsPlaying(false); setCurrentTime(0); };
    void audio.play();
    setIsPlaying(true);
  };

  const handleSeek = (value: number[]) => { if (audioRef.current) { audioRef.current.currentTime = value[0]; setCurrentTime(value[0]); } };
  const handleSkip = (seconds: number) => { if (audioRef.current) { audioRef.current.currentTime = Math.max(0, Math.min(duration, audioRef.current.currentTime + seconds)); } };

  const handleTranscribe = async (recording: Recording) => {
    // A função de transcrição confere a mesma permissão pelo id da gravação.
    const recordingId = recording.gravacao_id ?? recording.id;
    setTranscribing(recording.id);
    logCallTranscriptionAccess(recording.ligacao_id || recording.id);
    try {
      toast.info('Iniciando transcrição...', { duration: 3000 });
      const { data, error } = await supabase.functions.invoke('transcribe-recording', { body: { recordingId } });
      if (error?.context) { toast.error((await parseEdgeErrorFromContext(error)).message); return; }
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
      const { data, error } = await supabase.functions.invoke('analyze-sentiment', { body: { transcription: currentTranscription.text, callSessionId: currentTranscription.recording?.ligacao_id } });
      if (error) throw error;
      if (data.success) {
        setCurrentTranscription(prev => prev ? { ...prev, sentiment: { overall_sentiment: data.overall_sentiment, sentiment_score: data.sentiment_score, emotions: data.emotions, key_moments: data.key_moments, summary: data.summary, customer_satisfaction_estimate: data.customer_satisfaction_estimate } } : null);
        toast.success('Análise de sentimento concluída!');
      } else throw new Error(data.error || 'Erro desconhecido');
    } catch (error) { logger.error('Sentiment analysis error:', error); toast.error('Erro ao analisar sentimento', ...(await motivoDaEdge(error))); }
    finally { setAnalyzingSentiment(false); }
  };

  const currentRecording = recordings.find(r => r.id === playingId);

  return {
    recordings, allRecordingsCount: recordings.length, totalCount, hasMore, loadingMore, loadMore,
    loading, situacao, recarregar: () => { pageRef.current = 0; void fetchRecordings(); }, searchTerm, setSearchTerm,
    playingId, isPlaying, currentTime, duration, volume, setVolume, isMuted, setIsMuted, transcribing,
    analyzingSentiment, transcriptionDialog, setTranscriptionDialog, currentTranscription, currentRecording,
    handlePlay, handleSeek, handleSkip, handleTranscribe, handleAnalyzeSentiment,
  };
}
