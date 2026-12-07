import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Loader2, PlayCircle, Zap, Clock, BarChart3, ShieldAlert } from 'lucide-react';
import type { FuzzTestStats, LoadTestStats } from './constants';

interface Props {
  result: LoadTestStats | null;
  isRunning: boolean;
  onRun: () => void;
  fuzzResult: FuzzTestStats | null;
  isFuzzing: boolean;
  onRunFuzz: () => void;
}

export function LoadTestTab({ result, isRunning, onRun, fuzzResult, isFuzzing, onRunFuzz }: Props) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-medium">Simulação de Carga VoIP</h3>
          <p className="text-sm text-muted-foreground">Valida latência e gargalos do banco de dados sob estresse</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onRunFuzz} disabled={isFuzzing}>
            {isFuzzing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldAlert className="mr-2 h-4 w-4" />}
            Rodar fuzzing
          </Button>
          <Button onClick={onRun} disabled={isRunning}>
            {isRunning ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlayCircle className="mr-2 h-4 w-4" />}
            Iniciar Teste Real
          </Button>
        </div>
      </div>

      {result && (
        <>
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                  <Zap className="h-4 w-4" /> Latência média por registro
                </div>
                <p className="text-2xl font-bold">{result.latency_p50_ms.toFixed(2)}ms</p>
                <Badge
                  variant={result.system_status === 'optimal' ? 'default' : 'destructive'}
                  className="mt-1"
                >
                  {result.system_status === 'optimal' ? 'Ótimo' : 'Degradado'}
                </Badge>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                  <Clock className="h-4 w-4" /> Duração Total
                </div>
                <p className="text-2xl font-bold">{result.total_duration_ms.toFixed(0)}ms</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                  <BarChart3 className="h-4 w-4" /> Registros inseridos
                </div>
                <p className="text-2xl font-bold">{result.total_records}</p>
                <p className="text-xs text-muted-foreground mt-1">{result.total_scenarios} tabelas</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                  <ShieldAlert className="h-4 w-4" /> Cenários com falha
                </div>
                <p className="text-2xl font-bold">{result.breakdown.filter((b) => !b.success).length}</p>
                <p className="text-xs text-muted-foreground mt-1">de {result.total_scenarios}</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardContent className="pt-6 space-y-3">
              <p className="text-sm font-medium">Latência por tabela</p>
              {result.breakdown.length === 0 && (
                <p className="text-sm text-muted-foreground">Nenhum cenário executado.</p>
              )}
              {result.breakdown.map((cenario) => (
                <div key={cenario.entity} className="space-y-1">
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <span className="font-mono">{cenario.entity}</span>
                    <span className="text-muted-foreground text-right">
                      {cenario.count} linhas · {cenario.latency_ms.toFixed(0)}ms
                      {!cenario.success && ` · ${cenario.error ?? 'falhou'}`}
                    </span>
                  </div>
                  <Progress value={cenario.success ? 100 : 0} className="h-1.5" />
                </div>
              ))}
            </CardContent>
          </Card>
        </>
      )}

      {fuzzResult && (
        <Card>
          <CardContent className="pt-6 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">Fuzzing · {fuzzResult.target}</p>
              <Badge variant={fuzzResult.system_integrity === 'high' ? 'default' : 'destructive'}>
                {fuzzResult.system_integrity === 'high' ? 'Íntegro' : 'Comprometido'}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {fuzzResult.total_runs} payloads hostis em {(fuzzResult.duration_ms / 1000).toFixed(1)}s ·{' '}
              {fuzzResult.failures_caught} recusados · {fuzzResult.unexpected_successes} aceitos
            </p>
            {fuzzResult.unexpected_successes > 0 && (
              <p className="text-sm text-destructive">
                {fuzzResult.unexpected_successes} payload inválido foi aceito pela função alvo.
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
