import { useMemo, useState } from 'react';
import { NeonPageHeader } from '@/components/layout/NeonPageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
 import { Clock, Users, TrendingDown, AlertTriangle, Phone, Timer, BarChart3 } from 'lucide-react';
 import { formatDurationFriendly } from '@/lib/utils';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import type { Formatter } from 'recharts/types/component/DefaultTooltipContent';
import type { PieLabelRenderProps } from 'recharts/types/polar/Pie';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useHoldMetrics } from '@/hooks/useHoldMetrics';
import { EmptyErrorState } from '@/components/ui/empty-state';
import { HoldEventsIntegridadeCard } from '@/components/calls/HoldEventsIntegridadeCard';

const CHART_COLORS = ['hsl(var(--primary))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

export default function HoldMetrics() {
  usePageTitle('Métricas de Espera');
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d'>('7d');
  const {
    agentMetrics, dailyMetrics, pieData,
    totalHoldTimeOverall, totalHoldCountOverall, avgHoldTimeOverall,
    totalCallsOverall, callsWithHoldOverall, holdRateOverall,
    bestPerformer, worstPerformer, isLoading, error,
  } = useHoldMetrics(dateRange);
  // Achado 47: array estavel para o recharts nao recalcular por identidade nova.
  const agentesComEspera = useMemo(() => agentMetrics.filter(a => a.holdCount > 0), [agentMetrics]);
  const erro = error ? (error instanceof Error ? error.message : String(error)) : null;

  return (
    <div className="container mx-auto p-6 space-y-6">
      <NeonPageHeader
        title="Métricas de Espera"
        description="Análise de tempo em hold por agente e período"
        actions={
          <Select value={dateRange} onValueChange={(v) => setDateRange(v as '7d' | '30d' | '90d')}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Últimos 7 dias</SelectItem>
              <SelectItem value="30d">Últimos 30 dias</SelectItem>
              <SelectItem value="90d">Últimos 90 dias</SelectItem>
            </SelectContent>
          </Select>
        }
      />

      {/* Falha de leitura corta os numeros: 0s e 0% de hold sao medicao, nao ausencia
          de informacao (auditoria 933, achado 22). */}
      {erro ? (
        <EmptyErrorState
          title="Nao foi possivel carregar as metricas de espera"
          description={erro}
          hint="Nenhum numero e exibido aqui, nem zero: sem leitura nao existe prova de que ninguem ficou esperando."
        />
      ) : (
      <>
      {/* Overview Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Tempo Total em Espera</CardTitle><Clock className="h-4 w-4 text-muted-foreground" /></CardHeader>
           <CardContent><div className="text-2xl font-bold">{formatDurationFriendly(totalHoldTimeOverall)}</div><p className="text-xs text-muted-foreground">em {totalCallsOverall} chamadas</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Média por Chamada</CardTitle><Timer className="h-4 w-4 text-muted-foreground" /></CardHeader>
           <CardContent><div className="text-2xl font-bold">{formatDurationFriendly(avgHoldTimeOverall)}</div><p className="text-xs text-muted-foreground">{totalHoldCountOverall} vezes em hold</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Taxa de Hold</CardTitle><Phone className="h-4 w-4 text-muted-foreground" /></CardHeader>
          <CardContent><div className="text-2xl font-bold">{holdRateOverall}%</div><p className="text-xs text-muted-foreground">das chamadas usaram hold</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Agentes Ativos</CardTitle><Users className="h-4 w-4 text-muted-foreground" /></CardHeader>
          <CardContent><div className="text-2xl font-bold">{agentMetrics.filter(a => a.totalCalls > 0).length}</div><p className="text-xs text-muted-foreground">com chamadas no período</p></CardContent>
        </Card>
      </div>

      {/* Performance Highlights */}
      <div className="grid gap-4 md:grid-cols-2">
        {bestPerformer && (
          <Card className="border-success/30 bg-success/5">
            <CardHeader className="flex flex-row items-center gap-3 pb-2"><div className="rounded-full bg-success/20 p-2"><TrendingDown className="h-5 w-5 text-success-text" /></div><div><CardTitle className="text-sm font-medium">Menor Tempo Médio</CardTitle><CardDescription>Melhor performance em espera</CardDescription></div></CardHeader>
             <CardContent><div className="flex items-center justify-between"><span className="text-lg font-semibold">{bestPerformer.agentName}</span><Badge variant="outline" className="bg-success/10 text-success-text border-success/30">{formatDurationFriendly(bestPerformer.avgHoldTime)} média</Badge></div></CardContent>
          </Card>
        )}
        {worstPerformer && worstPerformer !== bestPerformer && (
          <Card className="border-warning/30 bg-warning/5">
            <CardHeader className="flex flex-row items-center gap-3 pb-2"><div className="rounded-full bg-warning/20 p-2"><AlertTriangle className="h-5 w-5 text-warning-text" /></div><div><CardTitle className="text-sm font-medium">Maior Tempo Médio</CardTitle><CardDescription>Precisa de atenção</CardDescription></div></CardHeader>
             <CardContent><div className="flex items-center justify-between"><span className="text-lg font-semibold">{worstPerformer.agentName}</span><Badge variant="outline" className="bg-warning/10 text-warning-text border-warning/30">{formatDurationFriendly(worstPerformer.avgHoldTime)} média</Badge></div></CardContent>
          </Card>
        )}
      </div>

      <Tabs defaultValue="agents" className="space-y-4">
        <TabsList>
          <TabsTrigger value="agents">Por Agente</TabsTrigger>
          <TabsTrigger value="timeline">Linha do Tempo</TabsTrigger>
          <TabsTrigger value="distribution">Distribuição</TabsTrigger>
        </TabsList>

        <TabsContent value="agents" className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><BarChart3 className="h-5 w-5" />Tempo em Espera por Agente</CardTitle><CardDescription>Comparativo de tempo total e médio de hold</CardDescription></CardHeader>
            <CardContent>
              {isLoading ? <div className="h-80 flex items-center justify-center text-muted-foreground">Carregando dados...</div>
              : agentMetrics.length === 0 ? <div className="h-80 flex items-center justify-center text-muted-foreground">Nenhum dado disponível para o período</div>
              : (
                <ResponsiveContainer width="100%" height={350}>
                  <BarChart data={agentesComEspera}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" /><XAxis dataKey="agentName" className="text-xs" /><YAxis className="text-xs" />
                     <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} formatter={((value: number) => [formatDurationFriendly(value), ''] as [string, string]) as unknown as Formatter} />
                    <Bar dataKey="totalHoldTime" name="Tempo Total" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="avgHoldTime" name="Tempo Médio" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Detalhes por Agente</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-4">
                {agentMetrics.sort((a, b) => b.totalHoldTime - a.totalHoldTime).map((agent) => (
                  <div key={agent.agentName} className="flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary-text font-semibold">{agent.agentName.split(' ').map(n => n[0]).join('').slice(0, 2)}</div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between"><span className="font-medium">{agent.agentName}</span><div className="flex items-center gap-2"><Badge variant="outline" className="text-xs">{agent.totalCalls} chamadas</Badge><Badge variant="secondary" className="text-xs">{agent.holdCount} holds</Badge></div></div>
                       <div className="flex items-center gap-2"><Progress value={agent.holdPercentage} aria-label={`Tempo em espera de ${agent.agentName}: ${Math.round(agent.holdPercentage)}%`} className="flex-1 h-2" /><span className="text-xs text-muted-foreground w-16 text-right">{formatDurationFriendly(agent.avgHoldTime)} avg</span></div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="timeline" className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Evolução do Tempo em Espera</CardTitle><CardDescription>Tendência diária de uso de hold</CardDescription></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <LineChart data={dailyMetrics}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" /><XAxis dataKey="date" className="text-xs" /><YAxis className="text-xs" />
                   <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }}
                     formatter={((value: number, name: string) => [name === 'holdCount' ? value : formatDurationFriendly(value), name === 'holdCount' ? 'Quantidade' : name === 'avgHoldTime' ? 'Tempo Médio' : 'Tempo Total'] as [string | number, string]) as unknown as Formatter} />
                  <Line type="monotone" dataKey="avgHoldTime" name="avgHoldTime" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ fill: 'hsl(var(--primary))' }} />
                  <Line type="monotone" dataKey="holdCount" name="holdCount" stroke="hsl(var(--chart-2))" strokeWidth={2} dot={{ fill: 'hsl(var(--chart-2))' }} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="distribution" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Distribuição por Agente</CardTitle><CardDescription>Proporção do tempo em espera</CardDescription></CardHeader>
              <CardContent>
                {pieData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, percent }: PieLabelRenderProps) => `${name} (${((percent ?? 0) * 100).toFixed(0)}%)`} labelLine={false}>
                        {pieData.map((_, index) => <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />)}
                      </Pie>
                       <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} formatter={((value: number) => [formatDurationFriendly(value), 'Tempo Total']) as unknown as Formatter} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : <div className="h-[300px] flex items-center justify-center text-muted-foreground">Sem dados para o período</div>}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Ranking de Hold</CardTitle><CardDescription>Agentes ordenados por tempo total</CardDescription></CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {agentMetrics.filter(a => a.totalHoldTime > 0).sort((a, b) => b.totalHoldTime - a.totalHoldTime).slice(0, 5).map((agent, index) => (
                    <div key={agent.agentName} className="flex items-center gap-3">
                       <span className="text-lg font-bold text-muted-foreground w-6">{index + 1}</span>
                       <div className="flex-1"><p className="font-medium">{agent.agentName}</p><p className="text-xs text-muted-foreground">{agent.holdCount} holds • {formatDurationFriendly(agent.avgHoldTime)} média</p></div>
                       <Badge variant="outline">{formatDurationFriendly(agent.totalHoldTime)}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            <Card className="md:col-span-2">
              <CardHeader><CardTitle>Estatísticas Rápidas</CardTitle><CardDescription>Resumo do período selecionado</CardDescription></CardHeader>
              <CardContent>
                <dl className="grid gap-3 sm:grid-cols-3">
                  {[
                    ['Chamadas com hold', `${callsWithHoldOverall} de ${totalCallsOverall}`],
                    ['Agentes com hold', `${agentesComEspera.length} de ${agentMetrics.length}`],
                    ['Holds por chamada', callsWithHoldOverall > 0 ? (totalHoldCountOverall / callsWithHoldOverall).toFixed(1).replace('.', ',') : '0'],
                  ].map(([rotulo, valor]) => (
                    <div key={rotulo} className="flex items-center justify-between rounded-lg bg-muted/50 p-3">
                      <dt className="text-sm">{rotulo}</dt><dd className="font-semibold">{valor}</dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
      </>
      )}

      <HoldEventsIntegridadeCard />
    </div>
  );
}
