import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Gauge, Activity, Clock, AlertCircle } from 'lucide-react';

import { safeToLocaleString } from "@/lib/safe-date";
interface ErrorBudget {
  status: 'healthy' | 'warning' | 'exhausted' | 'unknown';
  remaining_pct: number;
  burn_rate: number;
  tolerance_pct: number;
}

interface HealthResponse {
  status: 'operational' | 'degraded' | 'outage' | 'unknown';
  components: {
    trunks: { status: string; uptime_pct: number | null; checks_15min: number; error_budget?: ErrorBudget };
    webhooks: {
      status: string;
      error_rate_pct: number | null;
      p95_latency_ms: number;
      attempts_15min: number;
      error_budget?: ErrorBudget;
    };
    database: { status: string; latency_ms?: number | null };
  };
  checked_at: string;
  window_minutes: number;
  slo_targets?: SloTargets;
}

interface SloTargets {
  trunk_uptime_pct: number;
  webhook_error_rate_pct: number;
  webhook_p95_latency_ms: number;
  window_minutes?: number;
}

// Só é usado se a edge ainda não devolver `slo_targets` (versão antiga em
// produção durante o deploy). A meta real vem do servidor: uma fonte só.
const TARGETS_PADRAO: SloTargets = {
  trunk_uptime_pct: 99.9,
  webhook_error_rate_pct: 1,
  webhook_p95_latency_ms: 2000,
};

export default function SloDashboard() {
  useEffect(() => {
    document.title = 'SLO Dashboard · Objetivos de Serviço';
  }, []);

  const { data, isLoading, error } = useQuery({
    queryKey: ['slo-health-snapshot'],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('health-check', { body: {} });
      if (error) throw error;
      return data as HealthResponse;
    },
    refetchInterval: 30_000,
  });

  const targets: SloTargets = data?.slo_targets ?? TARGETS_PADRAO;

  return (
    <div className="container mx-auto p-6 space-y-6">
      <header>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Gauge className="h-6 w-6 text-primary-text" />
          SLO Dashboard
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Objetivos de nível de serviço em janela de {targets.window_minutes ?? 15} min. Metas:
          uptime trunks &ge; {targets.trunk_uptime_pct}%, erro webhook &lt; {targets.webhook_error_rate_pct}%,
          latência p95 &lt; {(targets.webhook_p95_latency_ms / 1000).toFixed(0)}s.
        </p>
      </header>

      {isLoading && <SloSkeleton />}
      {error && (
        <Card className="border-destructive">
          <CardContent className="py-6 text-destructive flex items-center gap-2">
            <AlertCircle className="h-5 w-5" />
            Falha ao consultar snapshot: {(error as Error).message}
          </CardContent>
        </Card>
      )}

      {data && (
        <>
          <Card className={statusBorder(data.status)}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Status geral</span>
                <StatusBadge status={data.status} />
              </CardTitle>
            </CardHeader>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <SloCard
              title="Uptime Trunks VoIP"
              icon={<Activity className="h-4 w-4" />}
              value={data.components.trunks.uptime_pct === null ? null : `${data.components.trunks.uptime_pct.toFixed(2)}%`}
              target={`${targets.trunk_uptime_pct}%`}
              progress={data.components.trunks.uptime_pct ?? 0}
              healthy={data.components.trunks.uptime_pct !== null && data.components.trunks.uptime_pct >= targets.trunk_uptime_pct}
              subtitle={`${data.components.trunks.checks_15min} health checks / 15min`}
            />
            <SloCard
              title="Erro Webhooks"
              icon={<AlertCircle className="h-4 w-4" />}
              value={data.components.webhooks.error_rate_pct === null ? null : `${data.components.webhooks.error_rate_pct.toFixed(2)}%`}
              target={`< ${targets.webhook_error_rate_pct}%`}
              progress={100 - Math.min(100, (data.components.webhooks.error_rate_pct ?? 0) * 20)}
              healthy={data.components.webhooks.error_rate_pct !== null && data.components.webhooks.error_rate_pct < targets.webhook_error_rate_pct}
              subtitle={`${data.components.webhooks.attempts_15min} tentativas / 15min`}
            />
            <SloCard
              title="Latência webhook p95"
              icon={<Clock className="h-4 w-4" />}
              value={`${data.components.webhooks.p95_latency_ms}ms`}
              target={`< ${targets.webhook_p95_latency_ms}ms`}
              progress={100 - Math.min(100, (data.components.webhooks.p95_latency_ms / targets.webhook_p95_latency_ms) * 100)}
              healthy={data.components.webhooks.p95_latency_ms < targets.webhook_p95_latency_ms}
              subtitle="Janela 15min"
            />
          </div>

          <p className="text-xs text-muted-foreground">
            Última verificação: {safeToLocaleString(data.checked_at, 'pt-BR')}
          </p>

          {(data.components.trunks.error_budget || data.components.webhooks.error_budget) && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Gauge className="h-4 w-4" />
                  Error budget · janela de 15 min
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  Quanto da margem de falha já foi consumido. <strong>Burn rate 1×</strong> significa que o
                  orçamento acaba no fim da janela; acima de 1× o SLO estoura antes.
                </p>
                <BudgetRow
                  label="Trunks VoIP"
                  budget={data.components.trunks.error_budget}
                />
                <BudgetRow
                  label="Webhooks"
                  budget={data.components.webhooks.error_budget}
                />
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

function SloCard(props: {
  title: string;
  icon: React.ReactNode;
  value: string | null;
  target: string;
  progress: number;
  healthy: boolean;
  subtitle: string;
}) {
  return (
    <Card className={props.healthy ? '' : 'border-destructive'}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          {props.icon}
          {props.title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex items-baseline justify-between">
          <span className="text-2xl font-bold">{props.value ?? '—'}</span>
          <span className="text-xs text-muted-foreground">meta {props.target}</span>
        </div>
        <Progress value={Math.max(0, Math.min(100, props.progress))} />
        <p className="text-xs text-muted-foreground">{props.subtitle}</p>
      </CardContent>
    </Card>
  );
}

function BudgetRow({ label, budget }: { label: string; budget?: ErrorBudget }) {
  if (!budget) {
    return (
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <Badge variant="outline">sem dados</Badge>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">
            {budget.remaining_pct.toFixed(1)}% restante
          </span>
          <BudgetBadge status={budget.status} burnRate={budget.burn_rate} />
        </span>
      </div>
      <Progress value={Math.max(0, Math.min(100, budget.remaining_pct))} />
      <p className="text-xs text-muted-foreground">
        burn {budget.burn_rate.toFixed(2)}× · tolerância {budget.tolerance_pct}%
      </p>
    </div>
  );
}

function BudgetBadge({ status, burnRate }: { status: ErrorBudget['status']; burnRate: number }) {
  if (status === 'exhausted') {
    return <Badge variant="destructive">{burnRate.toFixed(1)}× esgotado</Badge>;
  }
  if (status === 'warning') return <Badge variant="secondary">{burnRate.toFixed(1)}× atenção</Badge>;
  if (status === 'healthy') return <Badge>{burnRate.toFixed(1)}× saudável</Badge>;
  return <Badge variant="outline">amostra insuficiente</Badge>;
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'operational') return <Badge>Operacional</Badge>;
  if (status === 'degraded') return <Badge variant="secondary">Degradado</Badge>;
  if (status === 'outage') return <Badge variant="destructive">Indisponível</Badge>;
  return <Badge variant="outline">Desconhecido</Badge>;
}

function statusBorder(status: string): string {
  if (status === 'outage') return 'border-destructive';
  if (status === 'degraded') return 'border-warning';
  return '';
}

function SloSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {[1, 2, 3].map((i) => (
        <Card key={i}><CardContent className="h-32 animate-pulse bg-muted/40" /></Card>
      ))}
    </div>
  );
}
