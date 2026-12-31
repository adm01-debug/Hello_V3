import { AvisoDeEquipe } from '@/components/calls/AvisoDeEquipe';
import { Play, Pause, Disc, Volume2, VolumeX, SkipBack, SkipForward, Loader2, Clock, FileText, ChevronDown, Phone, User, Headphones } from 'lucide-react';
import { NeonPageHeader } from '@/components/layout/NeonPageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SearchInput } from '@/components/ui/search-input';
import { Slider } from '@/components/ui/slider';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
 import { formatDuration } from '@/lib/utils';
import { useRecordings, podeOuvir, type Recording } from '@/hooks/useRecordings';
import { useAuthState } from '@/hooks/auth/useAuthState';
import { podeEscutarGravacao } from '@/lib/recordings/escuta';
import { TranscriptionDialog } from '@/components/recordings/TranscriptionDialog';
import { MarcaDaTranscricao } from '@/components/recordings/MarcaDaTranscricao';
import { useSituacaoDaTranscricao } from '@/hooks/useSituacaoDaTranscricao';
import { TextoAntigo, useLigacoesComTexto } from '@/components/recordings/TextoAntigo';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useEffect, useState } from 'react';
import { safeFormatDatePtBR } from "@/lib/safe-date";
import { EmptyState } from '@/components/ui/empty-state';

const duracaoDa = (r: Recording) => (r.duracao_segundos ? formatDuration(r.duracao_segundos) : '-');

const origemDa = (r: Recording) => (
  <>
    {r.origem && <Badge variant="secondary" className="text-xs">{r.origem}</Badge>}
    {r.direcao && <Badge variant="outline" className="text-xs">{r.direcao === 'outbound' ? 'Ativa' : 'Receptiva'}</Badge>}
    {!r.origem && !r.direcao && <span className="text-muted-foreground">-</span>}
  </>
);

/** Data/hora que identifica a linha para quem usa leitor de tela. */
const quandoDa = (r: Recording) => safeFormatDatePtBR(r.iniciada_em, "dd/MM/yyyy 'às' HH:mm");

export default function Recordings() {
  usePageTitle('Gravações');

  const {
    recordings, allRecordingsCount, totalCount, hasMore, loadingMore, loadMore, loading, situacao, recarregar, searchTerm, setSearchTerm,
    playingId, isPlaying, currentTime, duration, volume, setVolume, isMuted, setIsMuted,
    transcribing, analyzingSentiment, transcriptionDialog, setTranscriptionDialog, currentTranscription,
    currentRecording, handlePlay, handleSeek, handleSkip, handleTranscribe, handleAnalyzeSentiment,
  } = useRecordings();
  const { authState } = useAuthState();
  const identidadeEscuta = { role: authState.profile?.role, fullName: authState.profile?.full_name };
  const ouviveis = recordings.filter((r) => podeEscutarGravacao(identidadeEscuta, r));
  const situacoes = useSituacaoDaTranscricao(recordings.flatMap((r) => r.gravacao_id ?? []), transcribing);
  const comTexto = useLigacoesComTexto(recordings);

  // A busca vai ao banco, com um respiro para não consultar a cada tecla.
  const [searchInput, setSearchInput] = useState(searchTerm);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearchTerm(searchInput), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  return (
    <div className="space-y-6 p-6">
      <NeonPageHeader
        title="Gravações"
        description="Ouça as gravações das suas chamadas e da sua equipe"
        actions={situacao === 'ok' && <Badge variant="secondary" className="text-lg px-4 py-2"><Disc className="h-4 w-4 mr-2" />{allRecordingsCount}{totalCount !== null && totalCount !== allRecordingsCount ? ` de ${totalCount}` : ''} ligações</Badge>}
      />

      <AvisoDeEquipe />

      {playingId && currentRecording && (
        <Card className="bg-card border-border" role="region" aria-label="Reprodutor da gravação">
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
                  <span className="text-foreground font-medium">{quandoDa(currentRecording)}</span>
                  <span>{formatDuration(duration)}</span>
                </div>
                <Slider value={[currentTime]} max={duration || 100} step={0.1} onValueChange={handleSeek} className="cursor-pointer"
                  aria-label="Posição na gravação" aria-valuetext={`${formatDuration(currentTime)} de ${formatDuration(duration)}`} />
              </div>
              <div className="flex items-center gap-2">
                <Button aria-label={isMuted ? 'Ativar o som' : 'Silenciar o som'} aria-pressed={isMuted} variant="ghost" size="icon" onClick={() => setIsMuted(!isMuted)}>{isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}</Button>
                <Slider value={[isMuted ? 0 : volume]} max={1} step={0.1} onValueChange={(v) => setVolume(v[0])} className="w-24"
                  aria-label="Volume" aria-valuetext={isMuted ? 'Mudo' : `${Math.round(volume * 100)}%`} />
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
            placeholder="Buscar por dia (dd/mm/aaaa), telefone, cliente ou atendente..."
          />
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader><CardTitle>Lista de Gravações</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
          ) : situacao === 'em_preparo' ? (
            <EmptyState
              icon={<Disc className="h-8 w-8" />}
              title="Gravações em preparação"
              description="A lista de gravações está sendo preparada e ainda não está disponível. Quando estiver pronta, ela aparece aqui sozinha."
            />
          ) : situacao === 'erro' ? (
            <div role="alert">
              <EmptyState
                variant="error"
                icon={<Disc className="h-8 w-8" />}
                title="Não foi possível carregar as gravações"
                description="Isto é uma falha, não uma lista vazia. Tente de novo; se repetir, avise o suporte."
                action={{ label: 'Tentar de novo', onClick: recarregar, variant: 'outline' }}
              />
            </div>
          ) : recordings.length === 0 ? (
            <EmptyState
              icon={<Disc className="h-8 w-8" />}
              title="Nenhuma gravação para você no período"
              description="Só aparecem as gravações que a sua função permite ouvir. Se o ramal está sem gravação ligada, nada fica registrado."
              hint="Filtro de busca ativo também esconde resultado — limpe a busca antes de concluir que não há gravação."
            />
          ) : (
            <Table>
              <TableCaption className="sr-only">Lista de gravações de chamadas que a sua função permite ouvir</TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Data/Hora</TableHead><TableHead scope="col">Telefone</TableHead><TableHead scope="col">Cliente</TableHead>
                  <TableHead scope="col">Atendente</TableHead><TableHead scope="col">Origem</TableHead><TableHead scope="col">Duração</TableHead>
                  <TableHead scope="col" className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ouviveis.map((recording) => {
                  const quando = quandoDa(recording);
                  const ouvindo = playingId === recording.id && isPlaying;
                  const temTexto = !!recording.ligacao_id && comTexto.has(recording.ligacao_id);
                  return (
                    <TableRow key={recording.id} className={playingId === recording.id ? 'bg-muted/50' : ''} aria-current={playingId === recording.id ? true : undefined}>
                      <TableCell>{quando}</TableCell>
                      <TableCell>{recording.telefone ? <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" aria-hidden="true" />{recording.telefone}</div> : <span className="text-muted-foreground">-</span>}</TableCell>
                      <TableCell>{recording.cliente_nome || <span className="text-muted-foreground">-</span>}</TableCell>
                      <TableCell>{recording.atendente_nome ? <div className="flex items-center gap-2"><User className="h-4 w-4 text-muted-foreground" aria-hidden="true" />{recording.atendente_nome}</div> : <span className="text-muted-foreground">-</span>}</TableCell>
                      <TableCell><div className="flex flex-wrap items-center gap-1">{origemDa(recording)}</div></TableCell>
                      <TableCell><div className="flex items-center gap-2"><Clock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />{duracaoDa(recording)}</div></TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-2">
                          {podeOuvir(recording) ? (
                            <>
                              <MarcaDaTranscricao situacao={situacoes[recording.gravacao_id ?? '']} />
                              <Button aria-label={ouvindo ? `Pausar a gravação de ${quando}` : `Ouvir a gravação de ${quando}`} variant="ghost" size="icon" onClick={() => handlePlay(recording)} className={ouvindo ? 'text-primary-text' : ''}>
                                {ouvindo ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Headphones className="h-4 w-4" aria-hidden="true" />}
                              </Button>
                              <Button aria-label={`Transcrever a gravação de ${quando}`} variant="ghost" size="icon" onClick={() => handleTranscribe(recording)} disabled={transcribing === recording.id || situacoes[recording.gravacao_id ?? ''] === 'sem_fala'} title={situacoes[recording.gravacao_id ?? ''] === 'pronta' ? 'Ver transcrição' : 'Transcrever gravação'}>
                                {transcribing === recording.id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <FileText className="h-4 w-4" aria-hidden="true" />}
                              </Button>
                              {temTexto && <TextoAntigo recording={recording} quando={quando} />}
                            </>
                          ) : recording.audio_arquivado ? (
                            <>
                              <Badge variant="outline" className="text-xs" title="O som desta ligação antiga está guardado e ainda não foi trazido para o Hello">
                                Áudio arquivado
                              </Badge>
                              {temTexto && <TextoAntigo recording={recording} quando={quando} />}
                            </>
                          ) : temTexto ? (
                            <TextoAntigo recording={recording} quando={quando} />
                          ) : (
                            <Badge variant="outline" className="text-xs" title="Ligação sem áudio: foi registrada, mas o arquivo não foi gerado (ramal sem gravação ou falha no envio)">
                              Sem áudio
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
          {situacao === 'ok' && recordings.length > 0 && hasMore && (
            <div className="flex flex-col items-center gap-2 pt-4">
              <Button variant="outline" onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : <ChevronDown className="mr-2 h-4 w-4" aria-hidden="true" />}
                Carregar mais ligações
              </Button>
              <p className="text-xs text-muted-foreground">
                {`Mostrando ${allRecordingsCount}${totalCount ? ` de ${totalCount}` : ''} ligações, das mais recentes para as mais antigas.`}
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
