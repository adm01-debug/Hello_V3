import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle, Calendar, Clock, FileText, Mail, MessageSquare, Phone, PhoneIncoming, PhoneMissed, PhoneOutgoing,
  Star, Timer, User, type LucideIcon,
} from 'lucide-react';
import { isSameDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';
import { safeFormatDatePtBR, safeFormatDistanceToNow } from '@/lib/safe-date';
import { cn, formatDuration } from '@/lib/utils';

interface Interaction {
  id: string;
  interaction_type: string;
  created_at: string;
  summary?: string | null;
  sentiment?: string | null;
  direction?: string | null;
  duration_seconds?: number | null;
  agent_name?: string | null;
  topics?: string[] | null;
}

interface AlertaDoContato {
  id: string;
  title: string;
  message: string;
  severity: string;
  created_at: string;
}

interface CustomerJourneyTimelineProps {
  contactId: string;
  interactions: Interaction[];
  contactCreatedAt?: string;
}

interface Evento {
  id: string;
  quando: string;
  titulo: string;
  icone: LucideIcon;
  cor: string;
  texto?: string | null;
  sentimento?: string | null;
  duracao?: number | null;
  agente?: string | null;
  assuntos?: string[] | null;
}

const LIMITE_DE_ALERTAS = 100;

const SENTIMENTOS: Record<string, { rotulo: string; cor: string }> = {
  positive: { rotulo: 'Positivo', cor: 'bg-success/10 text-success-text border-success/20' },
  neutral: { rotulo: 'Neutro', cor: 'bg-warning/10 text-warning-text border-warning/20' },
  negative: { rotulo: 'Negativo', cor: 'bg-destructive/10 text-destructive border-destructive/20' },
};
const SENTIMENTO_EM_PORTUGUES: Record<string, string> = { positivo: 'positive', neutro: 'neutral', negativo: 'negative' };

function lerSentimento(bruto: string | null | undefined) {
  if (!bruto) return null;
  const chave = bruto.toLowerCase();
  return SENTIMENTOS[SENTIMENTO_EM_PORTUGUES[chave] ?? chave] ?? { rotulo: bruto, cor: '' };
}

const COR_NEUTRA = 'bg-primary/10 text-primary-text';
const COR_RUIM = 'bg-destructive/10 text-destructive';

function eventoDaInteracao(i: Interaction): Evento {
  const base = {
    id: i.id, quando: i.created_at, texto: i.summary, sentimento: i.sentiment,
    duracao: i.duration_seconds, agente: i.agent_name, assuntos: i.topics,
  };
  const sentido = i.direction === 'inbound' ? ' recebida' : i.direction === 'outbound' ? ' realizada' : '';
  if (i.direction === 'missed') return { ...base, titulo: 'Chamada perdida', icone: PhoneMissed, cor: COR_RUIM };
  switch (i.interaction_type) {
    case 'call':
      return {
        ...base,
        titulo: `Chamada${sentido}`,
        icone: i.direction === 'inbound' ? PhoneIncoming : i.direction === 'outbound' ? PhoneOutgoing : Phone,
        cor: 'bg-success/10 text-success-text',
      };
    case 'email':
      return { ...base, titulo: i.direction === 'inbound' ? 'E-mail recebido' : i.direction === 'outbound' ? 'E-mail enviado' : 'E-mail', icone: Mail, cor: COR_NEUTRA };
    case 'note':
      return { ...base, titulo: 'Nota', icone: FileText, cor: COR_NEUTRA };
    case 'chat':
      return { ...base, titulo: 'Conversa', icone: MessageSquare, cor: COR_NEUTRA };
    default:
      return { ...base, titulo: 'Interação', icone: Calendar, cor: COR_NEUTRA };
  }
}

export function CustomerJourneyTimeline({ contactId, interactions, contactCreatedAt }: CustomerJourneyTimelineProps) {
  const [alertas, setAlertas] = useState<AlertaDoContato[]>([]);
  const [falhaNosAlertas, setFalhaNosAlertas] = useState(false);

  useEffect(() => {
    let ativo = true;
    setAlertas([]);
    setFalhaNosAlertas(false);
    void supabase
      .from('contact_alerts')
      .select('id, title, message, severity, created_at')
      .eq('contact_id', contactId)
      .order('created_at', { ascending: false })
      .limit(LIMITE_DE_ALERTAS)
      .then(({ data, error }) => {
        if (!ativo) return;
        if (error) {
          logger.error('Falha ao ler os alertas do contato', error);
          setFalhaNosAlertas(true);
          return;
        }
        setAlertas(data ?? []);
      });
    return () => { ativo = false; };
  }, [contactId]);

  const dias = useMemo(() => {
    const eventos: Evento[] = [
      ...interactions.map(eventoDaInteracao),
      ...alertas.map((a): Evento => ({
        id: a.id, quando: a.created_at, titulo: a.title, texto: a.message, icone: AlertCircle,
        cor: a.severity === 'critical' ? COR_RUIM : 'bg-warning/10 text-warning-text',
      })),
    ];
    if (contactCreatedAt) {
      eventos.push({
        id: 'contato-criado', quando: contactCreatedAt, titulo: 'Contato criado',
        texto: 'Início do relacionamento', icone: Star, cor: 'bg-primary text-primary-foreground',
      });
    }
    eventos.sort((a, b) => new Date(b.quando).getTime() - new Date(a.quando).getTime());
    const grupos: Array<{ dia: string; eventos: Evento[] }> = [];
    for (const evento of eventos) {
      const ultimo = grupos[grupos.length - 1];
      if (ultimo && isSameDay(new Date(ultimo.dia), new Date(evento.quando))) ultimo.eventos.push(evento);
      else grupos.push({ dia: evento.quando, eventos: [evento] });
    }
    return grupos;
  }, [interactions, alertas, contactCreatedAt]);

  const resumo = useMemo(() => {
    const chamadas = interactions.filter((i) => i.interaction_type === 'call');
    const comDuracao = chamadas.filter((c) => c.duration_seconds);
    const segundos = comDuracao.reduce((soma, c) => soma + (c.duration_seconds ?? 0), 0);
    const sentimentos = interactions.map((i) => lerSentimento(i.sentiment)).filter((s) => s !== null);
    const positivos = sentimentos.filter((s) => s === SENTIMENTOS.positive).length;
    return [
      ['Interações', String(interactions.length)],
      ['Chamadas', String(chamadas.length)],
      ['Tempo médio', comDuracao.length > 0 ? formatDuration(Math.round(segundos / comDuracao.length)) : '—'],
      ['Sentimento positivo', sentimentos.length > 0 ? `${Math.round((positivos / sentimentos.length) * 100)}%` : '—'],
    ];
  }, [interactions]);

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {resumo.map(([rotulo, valor]) => (
          <div key={rotulo} className="flex flex-col-reverse rounded-lg bg-muted/40 p-3 text-center">
            <dt className="text-xs text-muted-foreground">{rotulo}</dt>
            <dd className="text-xl font-bold">{valor}</dd>
          </div>
        ))}
      </dl>

      {falhaNosAlertas && (
        <p role="alert" className="text-sm text-destructive">Não foi possível carregar os alertas deste contato.</p>
      )}

      {dias.length === 0 && (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">Nenhuma interação registrada</CardContent>
        </Card>
      )}

      {dias.map(({ dia, eventos }) => (
        <section key={eventos[0].id} className="space-y-3">
          <h4 className="flex items-center gap-2 text-sm font-semibold">
            <Calendar className="h-4 w-4 text-primary-text" />
            {safeFormatDatePtBR(dia, "d 'de' MMMM 'de' yyyy")}
            <Badge variant="outline" className="ml-auto text-xs">
              {eventos.length} {eventos.length === 1 ? 'evento' : 'eventos'}
            </Badge>
          </h4>
          <ol className="ml-4 space-y-4 border-l pl-6">
            {eventos.map((evento) => {
              const Icone = evento.icone;
              const sentimento = lerSentimento(evento.sentimento);
              return (
                <li key={evento.id} className="relative">
                  <span className={cn('absolute -left-10 top-0 rounded-full p-2', evento.cor)}>
                    <Icone className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium">{evento.titulo}</span>
                      {sentimento && (
                        <Badge variant="outline" className={cn('text-xs', sentimento.cor)}>{sentimento.rotulo}</Badge>
                      )}
                    </div>
                    <span className="whitespace-nowrap text-xs text-muted-foreground">
                      {safeFormatDistanceToNow(evento.quando, { addSuffix: true, locale: ptBR })}
                    </span>
                  </div>
                  {evento.texto && <p className="mt-1 text-sm text-muted-foreground">{evento.texto}</p>}
                  {!!evento.assuntos?.length && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {evento.assuntos.map((assunto) => (
                        <Badge key={assunto} variant="secondary" className="text-xs">{assunto}</Badge>
                      ))}
                    </div>
                  )}
                  <p className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{safeFormatDatePtBR(evento.quando, 'HH:mm')}</span>
                    {!!evento.duracao && <span className="flex items-center gap-1"><Timer className="h-3 w-3" />{formatDuration(evento.duracao)}</span>}
                    {evento.agente && <span className="flex items-center gap-1"><User className="h-3 w-3" />{evento.agente}</span>}
                  </p>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
