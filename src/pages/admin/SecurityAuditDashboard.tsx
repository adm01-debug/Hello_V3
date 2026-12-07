
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuthContext } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield, RefreshCw, Activity, Eye, AlertTriangle, Send } from 'lucide-react';

import { safeFormatDate } from '@/lib/safe-date';

import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';

import { toast } from 'sonner';
import { logger } from '@/lib/logger';
import { usePageTitle } from '@/hooks/usePageTitle';

interface AuditLogRow {
  id: string;
  created_at: string;
  user_email: string | null;
  action: string;
  ip_address: string | null;
  details: unknown;
}

interface RlsLogRow {
  id: string;
  created_at: string;
  table_name: string;
  action: string;
  details: unknown;
}

interface FlushMetricRow {
  created_at: string;
  sent: number;
  failed: number;
  oldest_age_ms: number;
  duration_ms: number;
}

export default function SecurityAuditDashboard() {
  usePageTitle('Painel de Auditoria de Segurança');

  const navigate = useNavigate();
  const { hasRole } = useAuthContext();
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [rlsLogs, setRlsLogs] = useState<RlsLogRow[]>([]);
  const [flushMetrics, setFlushMetrics] = useState<FlushMetricRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [rlsAuditing, setRlsAuditing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  useEffect(() => {
    if (!hasRole(['admin'])) {
      toast.error('Acesso negado.');
      navigate('/');
      return;
    }
    fetchData();
    // Motivo: `navigate` muda de identidade a cada navegacao e o efeito refaria o fetch dos dados a cada troca de rota.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasRole]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [auditRes, rlsRes, flushRes] = await Promise.all([
        supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(200),
        supabase.from('rls_audit_logs').select('*').order('created_at', { ascending: false }).limit(200),
        // Etapa 238: 1.000 linhas de metrica para o navegador agrupar por dia.
        // O PostgREST cortava em silencio e o grafico perdia dias. Agora a RPC
        // ja devolve uma linha por dia com a somatoria do periodo.
        supabase.rpc('get_webhook_flush_daily', { p_days: 14 }),
      ]);

      if (auditRes.error) throw auditRes.error;
      if (rlsRes.error) throw rlsRes.error;
      if (flushRes.error) throw flushRes.error;

      setAuditLogs((auditRes.data as unknown as AuditLogRow[]) || []);
      setRlsLogs((rlsRes.data as unknown as RlsLogRow[]) || []);
      const diarios = (flushRes.data ?? []) as unknown as Array<{
        day: string;
        sent: number | string;
        failed: number | string;
        avg_age_ms: number | string | null;
        avg_duration_ms: number | string | null;
        runs: number | string;
      }>;
      setFlushMetrics(
        diarios.map((d) => ({
          created_at: d.day,
          sent: Number(d.sent ?? 0),
          failed: Number(d.failed ?? 0),
          oldest_age_ms: Number(d.avg_age_ms ?? 0),
          duration_ms: Number(d.avg_duration_ms ?? 0),
        })) as unknown as FlushMetricRow[],
      );
    } catch (err) {
      logger.error('Error fetching security logs:', err);
      toast.error('Erro ao carregar logs');
    } finally {
      setLoading(false);
    }
  };

  // Aggregate per day for the chart
  const flushDaily = (() => {
    const map = new Map<string, { day: string; sent: number; failed: number; avg_age_s: number; n: number }>();
    for (const m of flushMetrics) {
      const day = m.created_at.slice(0, 10);
      const cur = map.get(day) ?? { day, sent: 0, failed: 0, avg_age_s: 0, n: 0 };
      cur.sent += m.sent || 0;
      cur.failed += m.failed || 0;
      cur.avg_age_s = (cur.avg_age_s * cur.n + (m.oldest_age_ms || 0) / 1000) / (cur.n + 1);
      cur.n += 1;
      map.set(day, cur);
    }
    return Array.from(map.values()).map((d) => ({ ...d, avg_age_s: Math.round(d.avg_age_s) }));
  })();

  // Dispara a edge `rls-audit`, que grava uma linha em rls_audit_logs por execucao.
  // Antes deste botao nenhum escritor existia e a aba RLS ficava sempre vazia (etapa 098/A-080).
  const runRlsAudit = async () => {
    setRlsAuditing(true);
    try {
      const { data, error } = await supabase.functions.invoke('rls-audit', { method: 'POST' });
      if (error) throw error;
      const resumo = (data as { resumo?: { sem_rls?: number; com_erro?: number }; persist_error?: string | null }) ?? {};
      if (resumo.persist_error) {
        toast.warning(`Auditoria executada, mas não foi gravada: ${resumo.persist_error}`);
      } else if ((resumo.resumo?.sem_rls ?? 0) > 0 || (resumo.resumo?.com_erro ?? 0) > 0) {
        toast.warning(`Auditoria concluída com achados: ${resumo.resumo?.sem_rls ?? 0} sem RLS, ${resumo.resumo?.com_erro ?? 0} com erro.`);
      } else {
        toast.success('Auditoria RLS concluída e registrada.');
      }
      await fetchData();
    } catch (err) {
      logger.error('RLS audit invoke failed', err);
      toast.error('Não foi possível rodar a auditoria de RLS.');
    } finally {
      setRlsAuditing(false);
    }
  };

  const filteredAudit = auditLogs.filter(log => {
    const matchesSearch = 
      log.user_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      JSON.stringify(log.details).toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = typeFilter === 'all' || 
      (typeFilter === '422' && log.action === 'VALIDATION_ERROR') ||
      (typeFilter === 'auth' && log.action.includes('AUTH'));
    
    return matchesSearch && matchesType;
  });

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Shield className="h-8 w-8 text-destructive" />
          <div>
            <h1 className="text-2xl font-bold">Segurança e Auditoria</h1>
            <p className="text-muted-foreground">Monitoramento de acessos, falhas de validação e eventos críticos</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={runRlsAudit} variant="default" disabled={rlsAuditing}>
            <Shield className={`h-4 w-4 mr-2 ${rlsAuditing ? 'animate-pulse' : ''}`} />
            {rlsAuditing ? 'Auditando…' : 'Rodar auditoria RLS'}
          </Button>
          <Button onClick={fetchData} variant="outline" disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <AlertTriangle className="h-8 w-8 text-warning" />
            <div>
              <p className="text-2xl font-bold">{auditLogs.filter(l => l.action === 'VALIDATION_ERROR').length}</p>
              <p className="text-sm text-muted-foreground">Erros de Validação (422)</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <Shield className="h-8 w-8 text-destructive" />
            <div>
              <p className="text-2xl font-bold">{rlsLogs.length}</p>
              <p className="text-sm text-muted-foreground">Violações de RLS</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <Activity className="h-8 w-8 text-info" />
            <div>
              <p className="text-2xl font-bold">{auditLogs.length + rlsLogs.length}</p>
              <p className="text-sm text-muted-foreground">Total de Eventos</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <Send className="h-5 w-5 text-primary" />
          <CardTitle>Webhooks — Últimos 14 dias</CardTitle>
        </CardHeader>
        <CardContent>
          {flushDaily.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum flush registrado ainda.</p>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={flushDaily}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="day" fontSize={11} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="sent" name="Enviados" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="failed" name="Falhas" stroke="hsl(var(--destructive))" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="avg_age_s" name="Idade média (s)" stroke="hsl(var(--warning))" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Filtros de Auditoria</CardTitle>
            <div className="flex gap-2">
              <Input 
                placeholder="Buscar por email ou ação..." 
                className="w-64"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="422">Erro 422</SelectItem>
                  <SelectItem value="auth">Autenticação</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="audit">
            <TabsList className="mb-4">
              <TabsTrigger value="audit">Logs de Ações / Erros</TabsTrigger>
              <TabsTrigger value="rls">Eventos RLS</TabsTrigger>
            </TabsList>

            <TabsContent value="audit">
              <ScrollArea className="h-[500px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Usuário</TableHead>
                      <TableHead>Ação</TableHead>
                      <TableHead>IP</TableHead>
                      <TableHead>Detalhes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAudit.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="text-xs">
                          {safeFormatDate(log.created_at, "dd/MM/yy HH:mm")}
                        </TableCell>
                        <TableCell className="text-xs">{log.user_email || 'Anônimo'}</TableCell>
                        <TableCell>
                          <Badge variant={log.action === 'VALIDATION_ERROR' ? 'destructive' : 'outline'}>
                            {log.action}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs font-mono">{log.ip_address}</TableCell>
                        <TableCell>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="ghost" size="sm"><Eye className="h-4 w-4" /></Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader><DialogTitle>Detalhes do Log</DialogTitle></DialogHeader>
                              <pre className="p-4 bg-muted rounded text-[10px] overflow-auto max-h-96">
                                {JSON.stringify(log.details, null, 2)}
                              </pre>
                            </DialogContent>
                          </Dialog>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="rls">
              <ScrollArea className="h-[500px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Tabela</TableHead>
                      <TableHead>Ação</TableHead>
                      <TableHead>Detalhes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rlsLogs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="text-xs">
                          {safeFormatDate(log.created_at, "dd/MM/yy HH:mm")}
                        </TableCell>
                        <TableCell><Badge variant="outline">{log.table_name}</Badge></TableCell>
                        <TableCell><Badge variant="destructive">{log.action}</Badge></TableCell>
                        <TableCell className="text-xs truncate max-w-xs">{JSON.stringify(log.details)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
