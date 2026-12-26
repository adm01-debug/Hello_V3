import { Play, Pause, Disc, Volume2, VolumeX, SkipBack, SkipForward, Loader2, Clock, Users, Trash2, FileText, ChevronDown, Phone, User } from 'lucide-react';
import { NeonPageHeader } from '@/components/layout/NeonPageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SearchInput } from '@/components/ui/search-input';
import { Slider } from '@/components/ui/slider';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
 import { formatDuration } from '@/lib/utils';
import { useRecordings, type Recording } from '@/hooks/useRecordings';
import { TranscriptionDialog } from '@/components/recordings/TranscriptionDialog';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useDebouncedSearchParam } from '@/hooks/useDebouncedSearchParam';
import { useEffect } from 'react';
import { safeFormatDatePtBR } from "@/lib/safe-date";
import { EmptyState } from '@/components/ui/empty-state';

/** Gravação da ligação antiga: a linha existe, mas o arquivo de áudio não. */
const semAudio = (r: Recording) => !r.file_path;

const duracaoDa = (r: Recording) => {
  const segundos = r.duration_seconds ?? r.call_sessions?.duration_seconds ?? null;
  return segundos ? formatDuration(segundos) : '-';
};

const origemDa = (r: Recording) => {
  const s = r.call_sessions;
  if (s?.origem_sistema) return <Badge variant="secondary" className="text-xs">{s.origem_sistema}</Badge>;
  if (s?.direction) return <Badge variant="outline" className="text-xs">{s.direction === 'outbound' ? 'Ativa' : 'Receptiva'}</Badge>;
  return <span className="text-muted-foreground">-</span>;
};

export default function Recordings() {
  usePageTitle('Gravações');

  const {
    recordings, allRecordingsCount, totalCount, hasMore, loadingMore, loadMore, loading, searchTerm, setSearchTerm,
    playingId, isPlaying, currentTime, duration, volume, setVolume, isMuted, setIsMuted,
    transcribing, analyzingSentiment, transcriptionDialog, setTranscriptionDialog, currentTranscription,
    currentRecording, handlePlay, handleSeek, handleSkip, handleDelete, handleTranscribe, handleAnalyzeSentiment,
  } = useRecordings();

  const {
    inputValue: searchInput,
    debouncedValue: debouncedSearch,
    setValue: setSearchInput,
  } = useDebouncedSearchParam({ paramKey: 'q', delay: 300 });

  useEffect(() => {
    if (debouncedSearch !== searchTerm) setSearchTerm(debouncedSearch);
  }, [debouncedSearch, searchTerm, setSearchTerm]);


  return (
    <div className="space-y-6 p-6">
      <NeonPageHeader
        title="Gravações"
        description="Gerencie e reproduza gravações de chamadas"
        actions={<Badge variant="secondary" className="text-lg px-4 py-2"><Disc className="h-4 w-4 mr-2" />{allRecordingsCount}{totalCount !== null && totalCount !== allRecordingsCount ? ` de ${totalCount}` : ''} gravações</Badge>}
      />

      {playingId && currentRecording && (
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Button aria-label="Voltar 10 segundos" variant="ghost" size="icon" onClick={() => handleSkip(-10)}><SkipBack className="h-4 w-4" /></Button>
                <Button aria-label={playingId === currentRecording?.id && isPlaying ? 'Pausar a gravação' : 'Reproduzir a gravação'} variant="default" size="icon" className="h-12 w-12" onClick={() => handlePlay(currentRecording)}>
                  {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                </Button>
                <Button aria-label="Avançar 10 segundos" variant="ghost" size="icon" onClick={() => handleSkip(10)}><SkipForward className="h-4 w-4" /></Button>
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>{formatDuration(currentTime)}</span>
                  <span className="text-foreground font-medium">{safeFormatDatePtBR(currentRecording.recorded_at, "dd/MM/yyyy 'às' HH:mm")}</span>
                  <span>{formatDuration(duration)}</span>
                </div>
                <Slider value={[currentTime]} max={duration || 100} step={0.1} onValueChange={handleSeek} className="cursor-pointer" />
              </div>
              <div className="flex items-center gap-2">
                <Button aria-label={isMuted ? 'Ativar o som' : 'Silenciar o som'} aria-pressed={isMuted} variant="ghost" size="icon" onClick={() => setIsMuted(!isMuted)}>{isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}</Button>
                <Slider value={[isMuted ? 0 : volume]} max={1} step={0.1} onValueChange={(v) => setVolume(v[0])} className="w-24" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="bg-card border-border">
        <CardContent className="p-4">
          <SearchInput
            value={searchInput}
            onValueChange={setSearchInput}
            placeholder="Buscar por data, conferência ou sessão..."
          />
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader><CardTitle>Lista de Gravações</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
          ) : recordings.length === 0 ? (
            <EmptyState
              icon={<Disc className="h-8 w-8" />}
              title="Nenhuma gravação no período"
              description="As gravações aparecem aqui depois da primeira chamada com gravação ligada. Se o ramal está sem gravação, nada será registrado."
              hint="Filtro de busca ativo também esconde resultado — limpe a busca antes de concluir que não há gravação."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data/Hora</TableHead><TableHead>Telefone</TableHead><TableHead>Cliente</TableHead>
                  <TableHead>Atendente</TableHead><TableHead>Origem</TableHead><TableHead>Duração</TableHead>
                  <TableHead>Participantes</TableHead><TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recordings.map((recording) => (
                  <TableRow key={recording.id} className={playingId === recording.id ? 'bg-muted/50' : ''}>
                    <TableCell><div className="flex items-center gap-2">{safeFormatDatePtBR(recording.call_sessions?.started_at ?? recording.recorded_at, "dd/MM/yyyy 'às' HH:mm")}</div></TableCell>
                    <TableCell>{recording.call_sessions?.caller_phone ? <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" />{recording.call_sessions.caller_phone}</div> : <span className="text-muted-foreground">-</span>}</TableCell>
                    <TableCell>{recording.call_sessions?.caller_name || <span className="text-muted-foreground">-</span>}</TableCell>
                    <TableCell>{recording.call_sessions?.agent_name ? <div className="flex items-center gap-2"><User className="h-4 w-4 text-muted-foreground" />{recording.call_sessions.agent_name}</div> : <span className="text-muted-foreground">-</span>}</TableCell>
                    <TableCell>{origemDa(recording)}</TableCell>
                    <TableCell><div className="flex items-center gap-2"><Clock className="h-4 w-4 text-muted-foreground" />{duracaoDa(recording)}</div></TableCell>
                    <TableCell><div className="flex items-center gap-2"><Users className="h-4 w-4 text-muted-foreground" />{recording.participant_count || 1}</div></TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-2">
                        {semAudio(recording) ? (
                          <Badge variant="outline" className="text-xs" title="Gravação sem áudio: a ligação foi registrada, mas o arquivo não foi gerado (ramal sem gravação ou falha no envio)">
                            Sem áudio
                          </Badge>
                        ) : (
                          <Button aria-label={playingId === recording.id && isPlaying ? 'Pausar a gravação' : 'Ouvir a gravação'} variant="ghost" size="icon" onClick={() => handlePlay(recording)} className={playingId === recording.id && isPlaying ? 'text-primary' : ''}>
                            {playingId === recording.id && isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                          </Button>
                        )}
                        <Button aria-label="Transcrever a gravação" variant="ghost" size="icon" onClick={() => handleTranscribe(recording)} disabled={transcribing === recording.id} title="Transcrever gravação">
                          {transcribing === recording.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                        </Button>
                        <Button aria-label="Excluir a gravação" variant="ghost" size="icon" onClick={() => handleDelete(recording)} className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {recordings.length > 0 && hasMore && (
            <div className="flex flex-col items-center gap-2 pt-4">
              <Button variant="outline" onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : <ChevronDown className="mr-2 h-4 w-4" aria-hidden="true" />}
                Carregar mais gravações
              </Button>
              <p className="text-xs text-muted-foreground">
                {searchTerm
                  ? 'A busca considera apenas as gravações já carregadas.'
                  : `Mostrando ${allRecordingsCount}${totalCount ? ` de ${totalCount}` : ''} gravações, das mais recentes para as mais antigas.`}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <TranscriptionDialog open={transcriptionDialog} onOpenChange={setTranscriptionDialog}
        transcription={currentTranscription} onAnalyzeSentiment={handleAnalyzeSentiment} analyzingSentiment={analyzingSentiment} />
    </div>
  );
}
