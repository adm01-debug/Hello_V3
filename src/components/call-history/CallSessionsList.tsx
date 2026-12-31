import { Phone, Clock, Calendar, User, Tag, ChevronRight, Loader2, TrendingUp, TrendingDown, Minus, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn, formatDuration } from '@/lib/utils';
import { EmptyErrorState, EmptyState } from '@/components/ui/empty-state';

import { SessionWithSummary } from '@/hooks/useCallHistory';
import { VirtualList } from '@/components/ui/VirtualList';
import { safeFormatDatePtBR } from "@/lib/safe-date";
import { activateOnKey } from "../../lib/a11y-clickable";

interface Props {
  sessions: SessionWithSummary[];
  isLoading: boolean;
  error?: string | null;
  activeFiltersCount: number;
  onSessionClick: (session: SessionWithSummary) => void;
  onClearFilters: () => void;
  onLoadMore?: () => void;
  hasMore?: boolean;
}

const getSentimentBadge = (sentiment: string | null | undefined) => {
  if (!sentiment) return null;
  return (
    <Badge variant="outline" className={cn('text-xs',
      sentiment === 'positive' ? 'text-success-text border-success/50' :
      sentiment === 'negative' ? 'text-destructive border-destructive/50' : 'text-warning-text border-warning/50'
    )}>
      {sentiment === 'positive' ? <TrendingUp className="h-3 w-3 mr-1" /> :
       sentiment === 'negative' ? <TrendingDown className="h-3 w-3 mr-1" /> :
       <Minus className="h-3 w-3 mr-1" />}
      {sentiment === 'positive' ? 'Positivo' : sentiment === 'negative' ? 'Negativo' : 'Neutro'}
    </Badge>
  );
};

export function CallSessionsList({ sessions, isLoading, error, activeFiltersCount, onSessionClick, onClearFilters, onLoadMore, hasMore }: Props) {
  const renderSessionItem = (session: SessionWithSummary) => (
<div
      role="button"
      tabIndex={0}
      onKeyDown={activateOnKey}
      className="flex items-center justify-between rounded-lg border border-border p-4 hover:bg-accent/50 cursor-pointer transition-colors mb-2 bg-card" 
      onClick={() => onSessionClick(session)}
    >
      <div className="flex items-center gap-4">
        <div className={cn(
          'flex h-10 w-10 items-center justify-center rounded-full relative',
          session.status === 'completed' ? 'bg-success/10 text-success-text' : 'bg-warning/10 text-warning-text'
        )}>
          <Phone className="h-5 w-5" />
          <div className="absolute -top-1 -right-1 bg-background rounded-full border border-border p-0.5">
            {session.direction === 'outbound' ? (
              <ArrowUpRight className="h-3 w-3 text-primary-text" />
            ) : (
              <ArrowDownLeft className="h-3 w-3 text-success-text" />
            )}
          </div>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-medium">{session.caller_name || 'Desconhecido'}</span>
            <Badge variant="outline" className="text-xs">{session.status === 'completed' ? 'Concluída' : 'Em andamento'}</Badge>
            {getSentimentBadge(session.summary?.overall_sentiment)}
          </div>
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span>{session.caller_phone || 'Sem número'}</span>
            <span>•</span>
            <span className="flex items-center gap-1"><User className="h-3 w-3" />{session.agent_name || 'N/A'}</span>
            {session.summary?.main_topics && session.summary.main_topics.length > 0 && (
              <><span>•</span><span className="flex items-center gap-1"><Tag className="h-3 w-3" />{session.summary.main_topics.slice(0, 2).join(', ')}</span></>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-6">
        <div className="text-right">
          <div className="flex items-center gap-1 text-sm"><Calendar className="h-3 w-3 text-muted-foreground" />{safeFormatDatePtBR(session.started_at, "dd/MM/yyyy 'às' HH:mm")}</div>
          <div className="flex items-center gap-1 text-sm text-muted-foreground"><Clock className="h-3 w-3" />{formatDuration(session.duration_seconds)}</div>
        </div>
        <ChevronRight className="h-5 w-5 text-muted-foreground" />
      </div>
    </div>
  );

  const carregarMais = hasMore && (
    <div className="flex justify-center pt-2">
      <Button 
        variant="outline" 
        size="sm" 
        onClick={onLoadMore} 
        disabled={isLoading}
        className="w-full max-w-xs"
      >
        {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
        Carregar mais chamadas
      </Button>
    </div>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Phone className="h-5 w-5" /> Chamadas Recentes
          <Badge variant="secondary" className="ml-2">{sessions.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
        ) : error ? (
          <EmptyErrorState
            title="Não foi possível carregar as chamadas"
            description="A leitura do histórico falhou — não é o mesmo que não haver chamada."
            hint={error}
            size="sm"
          />
        ) : sessions.length === 0 ? (
          activeFiltersCount > 0 ? (
            <div className="space-y-2">
              <EmptyState
                iconType="calls"
                title="Nenhuma chamada com esses filtros"
                description={hasMore
                  ? "Nenhuma das chamadas já carregadas bate com os filtros. Carregue mais para procurar nas mais antigas."
                  : "Não há atendimento no período e nos filtros selecionados. O histórico completo continua disponível."}
                action={{ label: "Limpar filtros", onClick: onClearFilters, variant: "outline" }}
              />
              {/* Periodo, duracao e topico filtram so o que ja foi carregado: sem este botao as mais antigas ficavam fora de alcance. */}
              {carregarMais}
            </div>
          ) : (
            <EmptyState
              iconType="calls"
              title="Nenhuma chamada no período"
              description="As chamadas aparecem aqui assim que a primeira ligação termina — o histórico é gravado no fim do atendimento."
              hint="Se você já atendeu, confira o período selecionado acima."
            />
          )
        ) : (
          <div className="space-y-4">
            <VirtualList
              items={sessions}
              renderItem={renderSessionItem}
              estimateSize={85}
              height={500}
              className="pr-4"
              keyExtractor={(session) => session.id}
            />
            {carregarMais}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
