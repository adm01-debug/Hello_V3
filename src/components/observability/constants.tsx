import type { ReactNode } from 'react';
import {
  Activity, AlertTriangle, CheckCircle, XCircle, Clock, Monitor, Zap, Loader2, Gauge,
} from 'lucide-react';

export const vitalConfig: Record<string, { label: string; unit: string; icon: ReactNode }> = {
  LCP: { label: 'Largest Contentful Paint', unit: 'ms', icon: <Monitor className="h-4 w-4" /> },
  FID: { label: 'First Input Delay', unit: 'ms', icon: <Zap className="h-4 w-4" /> },
  CLS: { label: 'Cumulative Layout Shift', unit: '', icon: <Activity className="h-4 w-4" /> },
  FCP: { label: 'First Contentful Paint', unit: 'ms', icon: <Gauge className="h-4 w-4" /> },
  TTFB: { label: 'Time to First Byte', unit: 'ms', icon: <Clock className="h-4 w-4" /> },
  INP: { label: 'Interaction to Next Paint', unit: 'ms', icon: <Zap className="h-4 w-4" /> },
};

export const ratingColors: Record<string, string> = {
  good: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400',
  'needs-improvement': 'bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400',
  poor: 'bg-destructive/10 text-destructive border-destructive/20',
};

export const statusIcons: Record<string, ReactNode> = {
  healthy: <CheckCircle className="h-5 w-5 text-emerald-500" />,
  degraded: <AlertTriangle className="h-5 w-5 text-amber-500" />,
  down: <XCircle className="h-5 w-5 text-destructive" />,
  checking: <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />,
};

/**
 * Resposta de `global-load-test`. A pagina lia `data.stats` com outro formato de
 * campo (`insert_latency_avg_ms`, `records_processed`), que a edge nunca devolveu:
 * o painel recebia `undefined` e quebrava em `toFixed`. O contrato real esta em
 * `supabase/functions/global-load-test/index.ts`.
 */
export interface LoadTestScenario {
  entity: string;
  count: number;
  latency_ms: number;
  success: boolean;
  error?: string;
}

export interface LoadTestStats {
  status: string;
  total_scenarios: number;
  total_records: number;
  total_duration_ms: number;
  breakdown: LoadTestScenario[];
  system_status: 'optimal' | 'degraded';
  latency_p50_ms: number;
}

/** Resposta de `fuzz-test-runner` (100 payloads hostis no alvo escolhido). */
export interface FuzzTestStats {
  target: string;
  mode: string;
  total_runs: number;
  duration_ms: number;
  failures_caught: number;
  unexpected_successes: number;
  system_integrity: 'high' | 'compromised';
}
