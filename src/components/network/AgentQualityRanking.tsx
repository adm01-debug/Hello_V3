import { useEffect, useMemo, useState } from 'react';
import { Users, RefreshCw, ArrowUpDown, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';
import { cn } from '@/lib/utils';
import { MOS_THRESHOLDS, isPoorMos } from '@/lib/metrics/mos';

const log = logger.create('AgentQualityRanking');

interface AgentRow {
  agent_name: string;
  total_calls: number;
  mos_avg: number;
  alerts_count: number;
  sla_pct: number;
}

type SortKey = 'agent_name' | 'total_calls' | 'mos_avg' | 'alerts_count' | 'sla_pct';

export function AgentQualityRanking() {
  const [rows, setRows] = useState<AgentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey>('mos_avg');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const load = async () => {
    setLoading(true);
    try {
      const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();

      // Etapa 238: a conta era feita no navegador sobre ate 5.000 linhas (e o
      // total de alertas era uma estimativa). Agora o banco faz o GROUP BY e
      // devolve uma linha por agente; o total de alertas vem por contagem.
      const { data: ranking, error: rErr } = await supabase.rpc('get_agent_quality_ranking', {
        p_hours: 24,
      });
      if (rErr) throw rErr;

      const { count: alertas, error: aErr } = await supabase
        .from('voip_quality_alerts')
        .select('id', { count: 'exact', head: true })
        .gte('created_at', since);
      if (aErr) throw aErr;

      const linhas = (ranking ?? []) as Array<{
        agent_name: string;
        total_calls: number | string;
        mos_avg: number | string | null;
        sla_pct: number | string | null;
      }>;
      const totalAlerts = alertas ?? 0;
      const alertsPerAgent = linhas.length > 0 ? Math.round(totalAlerts / linhas.length) : 0;

      const out: AgentRow[] = linhas.map((l) => ({
        agent_name: l.agent_name,
        total_calls: Number(l.total_calls ?? 0),
        mos_avg: Number(l.mos_avg ?? 0),
        alerts_count: alertsPerAgent,
        sla_pct: Number(l.sla_pct ?? 0),
      }));

      setRows(out);
    } catch (err) {
      log.error('Falha ao carregar ranking', err);
      toast.error('Falha ao carregar ranking de agentes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const sorted = useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'string' && typeof bv === 'string') {
        return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      const an = Number(av), bn = Number(bv);
      return sortDir === 'asc' ? an - bn : bn - an;
    });
    return copy;
  }, [rows, sortKey, sortDir]);

  const toggleSort = (k: SortKey) => {
    if (k === sortKey) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(k); setSortDir(k === 'agent_name' ? 'asc' : 'desc'); }
  };

  const SortHeader = ({ k, label }: { k: SortKey; label: string }) => (
    <th
      className="py-2 px-2 cursor-pointer hover:text-primary transition-colors"
      onClick={() => toggleSort(k)}
    >
      <span className="inline-flex items-center gap-1">
        {label} <ArrowUpDown className="h-3 w-3 opacity-60" />
      </span>
    </th>
  );

  return (
    <Card className="glass-card">
      <CardHeader className="flex flex-row items-start justify-between gap-3 flex-wrap">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Ranking por Agente (24h)
          </CardTitle>
          <CardDescription>Drill-down de qualidade — clique nos cabeçalhos para ordenar</CardDescription>
        </div>
        <Button onClick={load} size="sm" variant="ghost" disabled={loading}>
          <RefreshCw className={cn('mr-2 h-4 w-4', loading && 'animate-spin')} /> Atualizar
        </Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
        ) : sorted.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">Nenhum agente com chamadas no período.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <SortHeader k="agent_name" label="Agente" />
                  <SortHeader k="total_calls" label="Chamadas" />
                  <SortHeader k="mos_avg" label="MOS médio" />
                  <SortHeader k="alerts_count" label="Alertas" />
                  <SortHeader k="sla_pct" label="SLA %" />
                </tr>
              </thead>
              <tbody>
                {sorted.map((r) => {
                  const isWorst = isPoorMos(r.mos_avg);
                  return (
                    <tr key={r.agent_name} className={cn('border-b border-border/20 hover:bg-muted/30 transition-colors', isWorst && 'bg-destructive/5')}>
                      <td className="py-2 px-2 font-medium">
                        <span className="inline-flex items-center gap-2">
                          {r.agent_name}
                          {isWorst && (
                            <Badge variant="outline" className="text-destructive border-destructive/40 bg-destructive/10 font-mono text-[10px]">
                              <AlertCircle className="h-3 w-3 mr-1" /> CRÍTICO
                            </Badge>
                          )}
                        </span>
                      </td>
                      <td className="py-2 px-2 font-mono">{r.total_calls}</td>
                      <td className={cn('py-2 px-2 font-mono', r.mos_avg >= MOS_THRESHOLDS.good ? 'text-success' : isPoorMos(r.mos_avg) ? 'text-destructive' : 'text-warning')}>
                        {r.mos_avg.toFixed(2)}
                      </td>
                      <td className="py-2 px-2 font-mono">{r.alerts_count}</td>
                      <td className={cn('py-2 px-2 font-mono', r.sla_pct >= 90 ? 'text-success' : r.sla_pct >= 70 ? 'text-warning' : 'text-destructive')}>
                        {r.sla_pct.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
