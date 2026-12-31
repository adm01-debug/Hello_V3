import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { NeonPageHeader } from "@/components/layout/NeonPageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Shield, ShieldCheck, ShieldAlert, Lock, Users, Database, FileText, Eye, CheckCircle2, AlertTriangle, Info, RefreshCw } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { usePageTitle } from '@/hooks/usePageTitle';
import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/lib/logger";
import { securityFeatures, securityDecisions } from '@/lib/security-report-data';

const RISCO = { low: 'Risco baixo', medium: 'Risco médio', high: 'Risco alto' } as const;

const getStatusIcon = (status: string) => {
  switch (status) {
    case "implemented": return <CheckCircle2 className="h-5 w-5 text-success-text" />;
    case "partial": return <AlertTriangle className="h-5 w-5 text-warning-text" />;
    case "pending": return <Info className="h-5 w-5 text-info" />;
    default: return null;
  }
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case "implemented": return <Badge className="bg-success/10 text-success-text border-success/20">Implementado</Badge>;
    case "partial": return <Badge className="bg-warning/10 text-warning-text border-warning/20">Parcial</Badge>;
    case "pending": return <Badge className="bg-info/10 text-info border-info/20">Pendente</Badge>;
    default: return null;
  }
};

const SecurityReport = () => {
  usePageTitle('Relatório de Segurança');
  const { profile, loading } = useAuth();
  const navigate = useNavigate();
  const [reportDate] = useState(new Date());
  const [rlsStatus, setRlsStatus] = useState<{ table_name: string; rls_enabled: boolean }[]>([]);
  const [, setFetchingRls] = useState(false);

  useEffect(() => {
    if (!loading && (!profile || profile.role !== 'admin')) navigate('/unauthorized');
    fetchRlsData();
  }, [profile, loading, navigate]);

  const fetchRlsData = async () => {
    setFetchingRls(true);
    try {
      const { data, error } = await supabase.rpc('check_all_tables_rls_status');
      if (error) throw error;
      setRlsStatus((data as { table_name: string; rls_enabled: boolean }[]) || []);
    } catch (err) {
      logger.error('SecurityReport: fetch RLS failed', err);
    } finally {
      setFetchingRls(false);
    }
  };

  if (loading) return (<div className="flex items-center justify-center h-64"><RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" /></div>);

  const protectedCount = rlsStatus.filter(t => t.rls_enabled).length;
  const totalCount = rlsStatus.length;

  return (
    <div className="space-y-6">
      <NeonPageHeader
        title="Relatório de Segurança"
        description={`Gerado em ${format(reportDate, "dd 'de' MMMM 'de' yyyy 'às' HH:mm", { locale: ptBR })}`}
        icon={<Shield className="h-5 w-5" />}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium">Tabelas Protegidas</CardTitle><Database className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{protectedCount}</div><p className="text-xs text-muted-foreground">Com RLS ativo</p></CardContent></Card>
        <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium">Cobertura RLS</CardTitle><Lock className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{totalCount > 0 ? Math.round((protectedCount / totalCount) * 100) : 0}%</div><Progress value={totalCount > 0 ? (protectedCount / totalCount) * 100 : 0} className="mt-2 h-1" /></CardContent></Card>
                <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium">Decisões Documentadas</CardTitle><FileText className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{securityDecisions.length}</div><p className="text-xs text-muted-foreground">Com justificativa · Catálogo curado</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5" />Funcionalidades de Segurança</CardTitle><CardDescription>Catálogo curado de controles. Cada estado declara de onde vem — medição, código ou declaração sem teste.</CardDescription></CardHeader>
        <CardContent>
          <div className="space-y-4">
            {securityFeatures.map((feature, index) => (
              <div key={index} className="border rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    {getStatusIcon(feature.status)}
                    <div>
                      <h4 className="font-medium">{feature.name}</h4>
                      <p className="text-sm text-muted-foreground">{feature.description}</p>
                      <p className="text-xs text-muted-foreground mt-1">Origem: {feature.evidence}</p>
                      {feature.details && (<ul className="mt-2 space-y-1">{feature.details.map((detail, i) => (<li key={i} className="text-sm text-muted-foreground flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-muted-foreground" />{detail}</li>))}</ul>)}
                    </div>
                  </div>
                  {getStatusBadge(feature.status)}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" />Modelo de Acesso (RBAC)</CardTitle><CardDescription>Permissões por função no sistema</CardDescription></CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="border rounded-lg p-4 bg-destructive/5 border-destructive/20"><h4 className="font-medium flex items-center gap-2 text-destructive"><Shield className="h-4 w-4" />Admin</h4><ul className="mt-2 space-y-1 text-sm"><li>• Acesso total a todos os dados</li><li>• Visualização de audit logs</li><li>• Gestão de usuários e roles</li><li>• Configurações do sistema</li><li>• Relatórios de segurança</li></ul></div>
            <div className="border rounded-lg p-4 bg-warning/5 border-warning/20"><h4 className="font-medium flex items-center gap-2 text-warning-text"><Eye className="h-4 w-4" />Supervisor</h4><ul className="mt-2 space-y-1 text-sm"><li>• Visualização de todos os dados operacionais</li><li>• Gestão de agentes e equipes</li><li>• Coaching e recomendações</li><li>• Criação de contatos e callbacks</li><li>• Relatórios de desempenho</li></ul></div>
            <div className="border rounded-lg p-4 bg-success/5 border-success/20"><h4 className="font-medium flex items-center gap-2 text-success-text"><Users className="h-4 w-4" />Agent</h4><ul className="mt-2 space-y-1 text-sm"><li>• Apenas dados das próprias chamadas</li><li>• Contatos com histórico de interação</li><li>• Callbacks atribuídos</li><li>• Próprias estatísticas e badges</li><li>• Coaching recebido</li></ul></div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Lock className="h-5 w-5" />Políticas RLS por Tabela</CardTitle><CardDescription>Status de proteção em tempo real das tabelas do banco de dados (medição via RPC)</CardDescription></CardHeader>
        <CardContent>
          <ScrollArea className="h-[400px]">
            <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
              {rlsStatus.map((row, index) => (
                <div key={index} className="border rounded-lg p-3 flex items-center justify-between">
                  <div>
                    <code className="text-sm font-mono bg-muted px-1.5 py-0.5 rounded">{row.table_name}</code>
                    <p className="text-xs text-muted-foreground mt-1">Proteção via Row Level Security</p>
                  </div>
                  <Badge variant={row.rls_enabled ? "default" : "destructive"}>
                    {row.rls_enabled ? "Ativo" : "Desativado"}
                  </Badge>
                </div>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5" />Decisões de Design de Segurança</CardTitle><CardDescription>Justificativas para comportamentos intencionais do sistema. Catálogo curado, não é medição.</CardDescription></CardHeader>
        <CardContent>
          <ul className="space-y-3">
            {securityDecisions.map((item) => (
              <li key={item.category} className="border rounded-lg p-4">
                <div className="flex flex-wrap items-center gap-2"><Badge variant="secondary">{item.category}</Badge><Badge variant="outline">{RISCO[item.riskLevel]}</Badge></div>
                <h4 className="font-medium mt-2">{item.decision}</h4>
                <p className="text-sm text-muted-foreground mt-1">{item.justification}</p>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card className="border-warning/30 bg-warning/5">
        <CardHeader><CardTitle className="flex items-center gap-2 text-warning-text"><ShieldAlert className="h-5 w-5" />Recomendações Pendentes</CardTitle></CardHeader>
        <CardContent>
          <ul className="space-y-2">
            <li className="flex items-start gap-2"><AlertTriangle className="h-4 w-4 text-warning-text mt-0.5" /><span>Ativar Leaked Password Protection no painel do Cloud</span></li>
            <li className="flex items-start gap-2"><Info className="h-4 w-4 text-info mt-0.5" /><span>Configurar alertas automáticos para padrões suspeitos de acesso</span></li>
            <li className="flex items-start gap-2"><Info className="h-4 w-4 text-info mt-0.5" /><span>Implementar expiração temporal de acesso para ex-funcionários</span></li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
};

export default SecurityReport;
