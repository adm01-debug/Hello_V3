import { useAdherence } from '@/hooks/useAdherence';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { CalendarCheck, AlertTriangle } from 'lucide-react';

function pctClass(p: number): string {
  if (p >= 85) return 'bg-success';
  if (p >= 70) return 'bg-warning';
  return 'bg-destructive';
}

export function AdherencePanel() {
  const { data, isLoading, error } = useAdherence();

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <CalendarCheck className="h-4 w-4" />Aderência à Escala
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? (
          <div className="space-y-2"><Skeleton className="h-8 w-full" /><Skeleton className="h-4 w-3/4" /></div>
        ) : error || !data?.adherence ? (
          <p className="text-sm text-muted-foreground flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />Sem dados de aderência para hoje.
          </p>
        ) : (
          Object.entries(data.adherence).map(([agent, a]) => {
            const percent = a.adherence_percent;
            return (
            <div key={agent} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium truncate">{agent}</span>
                {percent === null ? (
                  <Badge variant="outline" title="Nenhuma mudanca de status registrada para o turno">
                    sem histórico
                  </Badge>
                ) : (
                  <Badge variant={percent >= 85 ? 'default' : percent >= 70 ? 'secondary' : 'destructive'}>
                    {percent}%
                  </Badge>
                )}
              </div>
              {percent === null ? (
                <p className="text-xs text-muted-foreground">
                  {a.scheduled_minutes} min previstos · o status do agente não foi registrado neste turno
                </p>
              ) : (
                <>
                  <Progress value={Math.min(100, percent)} className={pctClass(percent)} />
                  <p className="text-xs text-muted-foreground">
                    {a.actual_minutes}/{a.scheduled_minutes} min
                    {a.in_progress ? ' · turno em andamento' : ''}
                    {a.deviations.length > 0 ? ` · ${a.deviations.length} desvio(s)` : ''}
                  </p>
                </>
              )}
            </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}