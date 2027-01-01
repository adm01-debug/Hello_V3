import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useQueueStatsData } from '@/hooks/useDashboardData';
import { Skeleton } from '@/components/ui/skeleton';
 import { Progress } from '@/components/ui/progress';
 import { Users, Clock, AlertTriangle, CheckCircle } from 'lucide-react';
 import { cn, formatDuration } from '@/lib/utils';
import { EmptyErrorState } from '@/components/ui/empty-state';

export function QueueStatus() {
   const { data: stats, isLoading, isFetching, error, refetch } = useQueueStatsData();

   // Falha da RPC deixava `stats` undefined para sempre e o card ficava em
   // esqueleto eterno: o supervisor achava que so estava lento (auditoria 933, achado 19).
   if (error) {
     return (
       <Card>
         <CardHeader>
           <CardTitle className="text-lg font-semibold">Fila de Atendimento</CardTitle>
         </CardHeader>
         <CardContent>
           <EmptyErrorState
             title="Nao foi possivel ler a fila de atendimento"
             description={error instanceof Error ? error.message : String(error)}
             hint="Sem leitura nao ha contagem: pode haver pessoas esperando agora."
             onRetry={() => { void refetch(); }}
           />
         </CardContent>
       </Card>
     );
   }

   if (isLoading && !stats) {
     return (
       <Card>
         <CardHeader>
           <CardTitle className="text-lg font-semibold">Fila de Atendimento</CardTitle>
         </CardHeader>
       <CardContent className={cn("space-y-6 transition-opacity duration-300", isFetching && "opacity-50")}>
           <div className="space-y-2">
             <Skeleton className="h-4 w-full" />
             <Skeleton className="h-2 w-full" />
           </div>
           <div className="grid grid-cols-2 gap-4">
             {[1, 2, 3, 4].map(i => (
               <Skeleton key={i} className="h-20 rounded-lg" />
             ))}
           </div>
         </CardContent>
       </Card>
     );
   }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Fila de Atendimento</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Service Level */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Nível de Serviço</span>
             <span className="font-semibold">{stats?.serviceLevelPercent ?? 0}%</span>
          </div>
           <Progress value={stats?.serviceLevelPercent ?? 0} className="h-2" />
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className={cn(
            "rounded-lg border p-3 transition-all duration-300",
            (stats?.waiting ?? 0) > 5 ? "border-destructive/30 bg-destructive/5 animate-pulse shadow-[0_0_10px_hsl(var(--destructive)/0.1)]" : 
            (stats?.waiting ?? 0) > 0 ? "border-warning/30 bg-warning/5" : 
            "border-border bg-accent/30"
          )}>
            <div className={cn(
              "flex items-center gap-2",
              (stats?.waiting ?? 0) > 5 ? "text-destructive dark:text-destructive-foreground" :
              (stats?.waiting ?? 0) > 0 ? "text-warning-text" : 
              "text-muted-foreground"
            )}>
              <Users className="h-4 w-4" />
              <span className="text-xs">Em espera</span>
            </div>
            <p className="mt-1 text-2xl font-bold">{stats?.waiting ?? 0}</p>
          </div>

          <div className="rounded-lg border border-border bg-accent/30 p-3">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span className="text-xs">Tempo médio</span>
            </div>
             <p className="mt-1 text-2xl font-bold">{stats?.avgWaitTime ?? 0}s</p>
          </div>

          <div className="rounded-lg border border-border bg-accent/30 p-3">
            <div className="flex items-center gap-2 text-warning-text">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-xs">Maior espera</span>
            </div>
             <p className="mt-1 text-2xl font-bold">{formatDuration(stats?.longestWait ?? 0)}</p>
          </div>

          <div className="rounded-lg border border-border bg-accent/30 p-3">
            <div className="flex items-center gap-2 text-destructive dark:text-destructive-foreground">
              <CheckCircle className="h-4 w-4" />
              <span className="text-xs">Abandonadas</span>
            </div>
             <p className="mt-1 text-2xl font-bold">{stats?.abandoned ?? 0}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
