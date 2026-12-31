import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { FileText, Copy, Loader2, Sparkles } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { useVoipExecutiveNarrative, type NarrativePeriod, type NarrativeFormat } from '@/hooks/useVoipExecutiveNarrative';
import { logger } from '@/lib/logger';

const log = logger.create('ExecutiveSummaryDialog');

export const ExecutiveSummaryDialog = () => {
  const [open, setOpen] = useState(false);
  const [period, setPeriod] = useState<NarrativePeriod>('week');
  const [format, setFormat] = useState<NarrativeFormat>('markdown');
  const { data, error, isLoading, refetch, isFetching } = useVoipExecutiveNarrative(period, format, open);

  const onCopy = async () => {
    if (!data) return;
    try {
      await navigator.clipboard.writeText(data.summary);
      toast.success('Resumo copiado');
    } catch (e) {
      log.error('Falha ao copiar', e);
      toast.error('Não foi possível copiar');
    }
  };


  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <FileText className="mr-2 h-4 w-4" /> Resumo Executivo
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary-text" />
            Resumo Executivo VoIP
          </DialogTitle>
          <DialogDescription>
            Narrativa gerada por IA com KPIs consolidados para apresentação à liderança.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <Tabs value={period} onValueChange={(v) => setPeriod(v as NarrativePeriod)}>
              <TabsList>
                <TabsTrigger value="week">Última semana</TabsTrigger>
                <TabsTrigger value="month">Último mês</TabsTrigger>
              </TabsList>
            </Tabs>
            <Tabs value={format} onValueChange={(v) => setFormat(v as NarrativeFormat)}>
              <TabsList>
                <TabsTrigger value="markdown" title="Resumo com formatação, para leitura na tela">Formatado</TabsTrigger>
                <TabsTrigger value="plain" title="Resumo em texto puro, para colar em e-mail ou WhatsApp sem simbolos">Texto puro</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => refetch()} disabled={isFetching}>
              {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Regenerar'}
            </Button>
            <Button size="sm" variant="outline" onClick={onCopy} disabled={!data}>
              <Copy className="mr-2 h-3 w-3" /> Copiar
            </Button>
          </div>
        </div>

        {isLoading || (!data && isFetching) ? (
          <div className="space-y-2">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : data ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <KpiBox label="MOS médio" value={data.kpis.mosAvg !== null ? data.kpis.mosAvg.toFixed(2) : '—'} />
              <KpiBox label="Chamadas" value={data.kpis.totalCalls.toString()} />
              <KpiBox label="Alertas críticos" value={data.kpis.criticalAlerts.toString()} tone={data.kpis.criticalAlerts > 5 ? 'warn' : 'ok'} />
              <KpiBox label="Ações aplicadas" value={data.kpis.appliedActions.toString()} />
              <KpiBox label="Effectiveness" value={data.kpis.effectivenessPct !== null ? `${data.kpis.effectivenessPct}%` : '—'} />
              <KpiBox label="Total alertas" value={data.kpis.totalAlerts.toString()} />
            </div>

            {data.topApplied.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                <span className="text-xs uppercase text-muted-foreground self-center">Top aplicadas:</span>
                {data.topApplied.map(t => (
                  <Badge key={t.category} variant="secondary" className="text-xs">
                    {t.category} ({t.count})
                  </Badge>
                ))}
              </div>
            )}

            <div className="rounded-lg border border-border/60 bg-muted/20 p-4 prose prose-sm prose-invert max-w-none">
              {format === 'plain' ? (
                <p className="whitespace-pre-wrap">{data.summary}</p>
              ) : (
                <ReactMarkdown>{data.summary}</ReactMarkdown>
              )}
            </div>

            {data.pendingHints.length > 0 && (
              <div className="rounded-lg border border-warning/40 bg-warning/5 p-3 text-xs space-y-1">
                <div className="font-semibold text-warning-text uppercase text-[10px]">Atenção</div>
                {data.pendingHints.map((h, i) => <div key={i}>• {h}</div>)}
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground py-8 text-center">{error?.cause ? error.message : 'Falha ao carregar resumo. Tente regenerar.'}</p>
        )}
      </DialogContent>
    </Dialog>
  );
};

const KpiBox = ({ label, value, tone = 'ok' }: { label: string; value: string; tone?: 'ok' | 'warn' }) => (
  <div className={`rounded border p-2 ${tone === 'warn' ? 'border-warning/40 bg-warning/5' : 'border-border/60 bg-muted/20'}`}>
    <div className="text-[10px] uppercase text-muted-foreground">{label}</div>
    <div className="text-lg font-mono font-semibold">{value}</div>
  </div>
);
