import { AlertTriangle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { AvisoDeEquipe } from '@/components/calls/AvisoDeEquipe';
import { useSupervisorPanel } from '@/hooks/useSupervisorPanel';
import { ActiveCallsList } from './panel/ActiveCallsList';
import { BargeInBanner } from './panel/BargeInBanner';
import { CallActionTabs } from './panel/CallActionTabs';
import { PanelHeader } from './panel/PanelHeader';
import { QueueMetricsGrid } from './panel/QueueMetricsGrid';
import { TrendChartToggle } from './panel/TrendChartToggle';

export const SupervisorPanel = () => {
  const s = useSupervisorPanel();

  return (
    <Card className="h-full">
      <PanelHeader s={s} />
      <CardContent className="space-y-4">
        <AvisoDeEquipe />
        {s.erroLeitura && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-sm text-destructive"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-medium">Nao foi possivel ler as chamadas agora</p>
              <p className="text-xs">{s.erroLeitura}</p>
            </div>
          </div>
        )}
        <QueueMetricsGrid metrics={s.queueMetrics} />
        <TrendChartToggle s={s} />
        <BargeInBanner s={s} />
        <ActiveCallsList s={s} />
        <CallActionTabs s={s} />
        {!s.selectedCall && s.activeCalls.length > 0 && (
          <div className="text-center py-4 text-muted-foreground text-sm">
            Selecione uma chamada para gerenciar
          </div>
        )}
      </CardContent>
    </Card>
  );
};
