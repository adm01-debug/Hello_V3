import { useNavigate } from 'react-router-dom';
import { useAuthContext } from '@/contexts/AuthContext';
import { useSecurityDashboard } from '@/hooks/useSecurityDashboard';
import { NeonPageHeader } from '@/components/layout/NeonPageHeader';
import { NotificationPermissionBanner } from '@/components/security/NotificationPermissionBanner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Shield, ShieldCheck, ShieldAlert, ShieldX, Lock, Unlock, Key, Smartphone, Monitor, Globe, MapPin, Clock, AlertTriangle, CheckCircle2, XCircle, ChevronRight, FileText, Settings, RefreshCw, Loader2 } from 'lucide-react';
import { usePageTitle } from '@/hooks/usePageTitle';
import { EmptyErrorState } from '@/components/ui/empty-state';
import { clickableRowProps } from '@/lib/a11y-clickable';

export default function SecurityDashboard() {
  usePageTitle('Central de Segurança');

  const navigate = useNavigate();
  const { user } = useAuthContext();
  const {
    securityScore, recentAlerts, blockedAccess, ipRestrictionEnabled, isLoading, error,
    sessions, currentSessionId, mfaSettings, loadSecurityData,
  } = useSecurityDashboard(user?.id);

  const getScoreColor = (score: number) => score >= 80 ? 'text-success-text' : score >= 40 ? 'text-warning-text' : 'text-destructive';
  const getScoreLabel = (score: number) => score >= 80 ? 'Excelente' : score >= 60 ? 'Bom' : score >= 40 ? 'Regular' : 'Fraco';
  const getScoreIcon = (score: number) => score >= 80 ? ShieldCheck : score >= 60 ? Shield : score >= 40 ? ShieldAlert : ShieldX;

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-destructive/10 text-destructive border-destructive/20';
      case 'warning': return 'bg-warning/10 text-warning-text border-warning/20';
      default: return 'bg-primary/10 text-primary-text border-primary/20';
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const diffMs = Date.now() - new Date(dateString).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Agora';
    if (diffMins < 60) return `${diffMins}m`;
    const diffHours = Math.floor(diffMs / 3600000);
    if (diffHours < 24) return `${diffHours}h`;
    return `${Math.floor(diffMs / 86400000)}d`;
  };

  const ScoreIcon = getScoreIcon(securityScore.total);

  if (isLoading) return <div className="flex h-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary-text" /></div>;

  return (
    <div className="container max-w-7xl py-8 space-y-8">
      <NotificationPermissionBanner />
      <NeonPageHeader
        title="Central de Segurança"
        description="Visão geral da segurança da sua conta"
        icon={<Shield className="h-5 w-5" />}
        actions={<Button variant="outline" onClick={loadSecurityData}><RefreshCw className="h-4 w-4 mr-2" />Atualizar</Button>}
      />

      {error && (
        <EmptyErrorState
          title="Monitoramento indisponível"
          description={`Não foi possível ler o estado de segurança da conta: ${error}. A pontuação fica oculta porque não existe leitura confiável — não porque está tudo em ordem.`}
          onRetry={loadSecurityData}
        />
      )}

      {/* Security Score */}
      {!error && (
      <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
        <CardContent className="pt-6">
          <div className="flex items-center gap-8">
            <div className="relative">
              <div className={`w-32 h-32 rounded-full border-8 ${getScoreColor(securityScore.total).replace('text-', 'border-')} flex items-center justify-center bg-background`}>
                <div className="text-center"><span className={`text-4xl font-bold ${getScoreColor(securityScore.total)}`}>{securityScore.total}</span><span className="text-muted-foreground text-sm block">/100</span></div>
              </div>
              <ScoreIcon className={`absolute -bottom-1 -right-1 h-10 w-10 ${getScoreColor(securityScore.total)} bg-background rounded-full p-1`} />
            </div>
            <div className="flex-1 space-y-4">
              <div><h2 className="text-2xl font-semibold">Pontuação: <span className={getScoreColor(securityScore.total)}>{getScoreLabel(securityScore.total)}</span></h2></div>
              <div className="grid grid-cols-4 gap-4">
                {[{ label: 'MFA', val: securityScore.mfa, max: 40 }, { label: 'Sessões', val: securityScore.sessions, max: 20 }, { label: 'IP', val: securityScore.ipRestriction, max: 25 }, { label: 'Atividade', val: securityScore.recentActivity, max: 15 }].map(s => (
                  <div key={s.label} className="space-y-1"><div className="flex items-center justify-between text-sm"><span>{s.label}</span><span className="font-medium">{s.val}/{s.max}</span></div><Progress value={(s.val / s.max) * 100} className="h-2" /></div>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="cursor-pointer hover:bg-muted/50 transition-colors" {...clickableRowProps(() => navigate('/sessions'))} aria-label="Ver sess?es ativas">
          <CardContent className="pt-6"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">Sessões Ativas</p><p className="text-3xl font-bold">{sessions.length}</p></div><Monitor className="h-10 w-10 text-primary-text opacity-50" /></div></CardContent>
        </Card>
        <Card className="cursor-pointer hover:bg-muted/50 transition-colors" {...clickableRowProps(() => navigate('/two-factor-auth'))} aria-label="Configurar verifica??o em duas etapas">
          <CardContent className="pt-6"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">MFA</p><p className="text-3xl font-bold flex items-center gap-2">{mfaSettings?.mfa_enabled ? <><CheckCircle2 className="h-6 w-6 text-success-text" /><span className="text-success-text">Ativo</span></> : <><XCircle className="h-6 w-6 text-destructive" /><span className="text-destructive">Inativo</span></>}</p></div><Smartphone className="h-10 w-10 text-primary-text opacity-50" /></div></CardContent>
        </Card>
        <Card className="cursor-pointer hover:bg-muted/50 transition-colors" {...clickableRowProps(() => navigate('/security'))} aria-label="Configurar restri??o de IP">
          <CardContent className="pt-6"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">Restrição de IP</p><p className="text-3xl font-bold flex items-center gap-2">{ipRestrictionEnabled ? <><Lock className="h-6 w-6 text-success-text" /><span className="text-success-text">Ativo</span></> : <><Unlock className="h-6 w-6 text-warning-text" /><span className="text-warning-text">Inativo</span></>}</p></div><Globe className="h-10 w-10 text-primary-text opacity-50" /></div></CardContent>
        </Card>
        <Card className="cursor-pointer hover:bg-muted/50 transition-colors" {...clickableRowProps(() => navigate('/audit-logs'))} aria-label="Ver acessos bloqueados">
          <CardContent className="pt-6"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">Acessos Bloqueados</p><p className="text-3xl font-bold">{error ? '—' : blockedAccess}</p></div><ShieldAlert className="h-10 w-10 text-destructive opacity-50" /></div></CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recommendations */}
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2">Recomendações de Segurança</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {!mfaSettings?.mfa_enabled && (
              <Alert className="border-warning/30 bg-warning/5"><AlertTriangle className="h-4 w-4 text-warning-text" /><AlertTitle className="text-warning-text">Ativar MFA</AlertTitle><AlertDescription className="text-muted-foreground">Adicione uma camada extra de segurança. <Button variant="link" className="px-0 h-auto text-warning-text" onClick={() => navigate('/two-factor-auth')}>Configurar →</Button></AlertDescription></Alert>
            )}
            {!ipRestrictionEnabled && (
              <Alert className="border-primary/30 bg-primary/5"><Globe className="h-4 w-4 text-primary-text" /><AlertTitle className="text-primary-text">Restrição de IP</AlertTitle><AlertDescription className="text-muted-foreground"><Button variant="link" className="px-0 h-auto text-primary-text" onClick={() => navigate('/security')}>Configurar →</Button></AlertDescription></Alert>
            )}
            {sessions.length > 3 && (
              <Alert className="border-warning/30 bg-warning/5"><Monitor className="h-4 w-4 text-warning-text" /><AlertTitle className="text-warning-text">{sessions.length} Sessões Ativas</AlertTitle><AlertDescription className="text-muted-foreground"><Button variant="link" className="px-0 h-auto text-warning-text" onClick={() => navigate('/sessions')}>Gerenciar →</Button></AlertDescription></Alert>
            )}
            {!error && securityScore.total >= 80 && (
              <Alert className="border-success/30 bg-success/5"><CheckCircle2 className="h-4 w-4 text-success-text" /><AlertTitle className="text-success-text">Excelente!</AlertTitle><AlertDescription className="text-muted-foreground">Sua conta está bem protegida.</AlertDescription></Alert>
            )}
          </CardContent>
        </Card>

        {/* Recent Alerts */}
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><AlertTriangle className="h-5 w-5" />Alertas Recentes</CardTitle></CardHeader>
          <CardContent>
            <ScrollArea className="h-[250px]">
              {error ? (<div className="flex flex-col items-center justify-center h-full text-muted-foreground"><ShieldX className="h-12 w-12 mb-2 text-destructive/40" /><p>Monitoramento indisponível</p></div>) : recentAlerts.length > 0 ? (
                <div className="space-y-3">{recentAlerts.map((alert) => (
                  <div key={alert.id} className={`p-3 rounded-lg border ${getSeverityColor(alert.severity)}`}>
                    <div className="flex items-start justify-between">
                      <div className="flex-1"><p className="font-medium text-sm">{alert.title}</p><p className="text-xs opacity-80 mt-1">{alert.description}</p></div>
                      <div className="flex items-center gap-2"><span className="text-xs opacity-70">{formatTimeAgo(alert.created_at)}</span>{alert.is_resolved ? <CheckCircle2 className="h-4 w-4 text-success-text" /> : <Clock className="h-4 w-4" />}</div>
                    </div>
                  </div>
                ))}</div>
              ) : (<div className="flex flex-col items-center justify-center h-full text-muted-foreground"><ShieldCheck className="h-12 w-12 opacity-30 mb-2" /><p>Nenhum alerta recente</p></div>)}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Sessions Preview */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div><CardTitle className="flex items-center gap-2"><Monitor className="h-5 w-5" />Sessões Ativas</CardTitle></div>
          <Button variant="outline" size="sm" onClick={() => navigate('/sessions')}>Ver todas<ChevronRight className="h-4 w-4 ml-1" /></Button>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {sessions.slice(0, 3).map((session) => (
              <div key={session.id} className={`p-4 rounded-lg border ${session.id === currentSessionId ? 'border-primary bg-primary/5' : 'border-border'}`}>
                <div className="flex items-center gap-3">
                  <Monitor className={`h-8 w-8 ${session.id === currentSessionId ? 'text-primary-text' : 'text-muted-foreground'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2"><p className="font-medium text-sm truncate">{session.device_info?.browser} • {session.device_info?.os}</p>{session.id === currentSessionId && <Badge variant="default" className="text-xs">Atual</Badge>}</div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1"><MapPin className="h-3 w-3" /><span className="truncate">{session.location?.city}, {session.location?.country}</span></div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground"><Globe className="h-3 w-3" /><span>{session.ip_address}</span></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[{ icon: Key, label: 'Configurar MFA', to: '/two-factor-auth' }, { icon: Monitor, label: 'Gerenciar Sessões', to: '/sessions' }, { icon: Settings, label: 'Configurações', to: '/security' }, { icon: FileText, label: 'Logs de Auditoria', to: '/audit-logs' }].map(a => (
          <Button key={a.to} variant="outline" className="h-auto py-4 flex flex-col gap-2" onClick={() => navigate(a.to)}><a.icon className="h-6 w-6" /><span>{a.label}</span></Button>
        ))}
      </div>
    </div>
  );
}
