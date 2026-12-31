import { Suspense, lazy } from 'react';
import { useNavigate } from 'react-router-dom';
import { Radio, MessageCircle, Headphones, Info, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { UnifiedSoftphone } from '@/components/calls/UnifiedSoftphone';
import { NetworkStatusBadge } from '@/components/calls/NetworkStatusBadge';
import { SipConnectionStatus } from '@/components/calls/SipConnectionStatus';
import { useSipContext } from '@/contexts/SipContext';
import { toast } from 'sonner';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useTodayCallStats, formatarDuracao } from '@/hooks/useTodayCallStats';
import { useDeepLinkTelefone } from '@/hooks/useDeepLinkTelefone';

// O painel so aparece durante a chamada e concentra o maior peso da rota (hooks de
// traducao/hints + scroll-area): carrega sob demanda para o chunk da pagina caber no
// orcamento de bundle (scripts/check-bundle-budget.mjs).
const LiveTranslationPanel = lazy(() =>
  import('@/components/translation/LiveTranslationPanel').then((m) => ({ default: m.LiveTranslationPanel })),
);

const Calls = () => {
  usePageTitle('Chamadas');
  const sip = useSipContext();
  const navigate = useNavigate();

  const callStats = useTodayCallStats();
  // Telefone que chegou de outro sistema (?tel=&origem=&ref=&nome=): preenche o softphone sem discar.
  const chamadaExterna = useDeepLinkTelefone();

  return (
    <div className="space-y-6 relative">
      <div className="fixed inset-0 pointer-events-none gradient-mesh-intense opacity-30" />
      <div className="relative space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gradient">Central de Chamadas</h1>
          <p className="text-muted-foreground">Softphone multi-canal unificado</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <SipConnectionStatus status={sip.status} isRegistered={sip.isRegistered} error={sip.error} />
          <NetworkStatusBadge />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Softphone Principal */}
        <div>
          <UnifiedSoftphone 
            telefoneInicial={chamadaExterna?.telefone ?? null}
            origemExterna={chamadaExterna ? { sistema: chamadaExterna.origem, ref: chamadaExterna.ref, nome: chamadaExterna.nome } : null}
            onCallStart={(call) => {
              toast.success('📞 Chamada iniciada', { description: `Canal: ${call.channel.toUpperCase()}` });
            }}
            onCallEnd={(call) => {
              toast('📴 Chamada encerrada', { description: `Duração: ${Math.floor(call.duration / 60)}:${String(call.duration % 60).padStart(2, '0')}` });
            }}
          />
        </div>

        {/* Painel de Informações */}
        <div className="space-y-6">
          {/* Tradução em tempo real durante chamada */}
          {sip.isInCall && (
            <Suspense fallback={null}>
              <LiveTranslationPanel callSessionId={sip.callId ?? undefined} />
            </Suspense>
          )}

          {/* Stats rápidas */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Estatísticas de Hoje</CardTitle>
              <CardDescription>
                {callStats.loading
                  ? 'Carregando chamadas do dia...'
                  : callStats.error
                    ? callStats.error
                    : callStats.hasAgent
                      ? 'Chamadas registradas para você hoje'
                      : 'Seu usuário não está vinculado a um agente'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 text-center sm:grid-cols-4">
                <div>
                  <p className="text-2xl font-bold text-primary-text">
                    {callStats.loading ? '--' : callStats.today}
                  </p>
                  <p className="text-xs text-muted-foreground">Total</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-success-text">
                    {callStats.loading ? '--' : callStats.answered}
                  </p>
                  <p className="text-xs text-muted-foreground">Atendidas</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-destructive">
                    {callStats.loading ? '--' : callStats.missed}
                  </p>
                  <p className="text-xs text-muted-foreground">Perdidas</p>
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    {callStats.loading ? '--' : formatarDuracao(callStats.avgDurationSeconds)}
                  </p>
                  <p className="text-xs text-muted-foreground">Duração Média</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Canais disponíveis */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Canais Disponíveis</CardTitle>
              <CardDescription>Configure integrações para mais canais</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* WebRTC / SIP */}
              <div className={`flex flex-wrap items-center gap-3 p-3 rounded-lg border ${sip.isRegistered ? 'bg-success/5 border-success/20' : ''}`}>
                <div className="p-2 rounded-lg bg-info/10">
                  <Radio className="h-5 w-5 text-info" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">WebRTC / SIP</p>
                    <Badge
                      variant={sip.isRegistered ? 'default' : sip.error ? 'destructive' : 'outline'}
                      className="text-xs"
                    >
                      {sip.isRegistered ? 'Registrado' : sip.status === 'connecting' ? 'Conectando' : sip.error ? 'Erro' : 'Não configurado'}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {sip.isRegistered
                      ? 'Chamadas via navegador prontas para uso'
                      : 'Configure um trunk SIP em Configurações → VoIP para ativar'}
                  </p>
                </div>
                {!sip.isRegistered && (
                  <Button variant="outline" size="sm" className="gap-1 max-md:h-11" onClick={() => window.location.assign('/admin/voip-trunks')}>
                    <ExternalLink className="h-3 w-3" />
                    Configurar
                  </Button>
                )}
              </div>

              {/* Wavoip */}
              <div className="flex flex-wrap items-center gap-3 p-3 rounded-lg border">
                <div className="p-2 rounded-lg bg-success/10">
                  <MessageCircle className="h-5 w-5 text-success-text" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">Wavoip</p>
                    <Badge variant="outline" className="text-xs">Pendente</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Chamadas de voz via WhatsApp — integração ainda não disponível
                  </p>
                </div>
              </div>

              {/* SIP */}
              <div className="flex flex-wrap items-center gap-3 p-3 rounded-lg border">
                <div className="p-2 rounded-lg bg-pending/10">
                  <Headphones className="h-5 w-5 text-pending" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">SIP Genérico</p>
                    <Badge variant="outline" className="text-xs">Pendente</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Servidor SIP próprio ou operadora
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1 max-md:h-11"
                  onClick={() => navigate('/admin/voip-trunks')}
                >
                  <ExternalLink className="h-3 w-3" />
                  Configurar
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Info */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Info className="h-4 w-4" />
                Como funciona
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <div className="space-y-2">
                <p className="font-medium text-foreground">Softphone Multi-Canal</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Use o seletor de canal no topo do softphone</li>
                  <li>WebRTC está pronto para uso imediato</li>
                  <li>Configure outros canais nas integrações</li>
                  <li>Histórico unificado de todas as chamadas</li>
                </ul>
              </div>
              
              <div className="space-y-2">
                <p className="font-medium text-foreground">Recursos Disponíveis</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Transcrição em tempo real (WebRTC)</li>
                  <li>Gravação de chamadas</li>
                  <li>Mudo, espera e transferência</li>
                  <li>Contatos rápidos favoritos</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      </div>
    </div>
  );
};

export default Calls;
