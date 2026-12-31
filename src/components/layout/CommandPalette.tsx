import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
 import { CircleParking, LayoutGrid, LayoutDashboard, Phone, Users, Clock, Settings, Bot, FileText, PieChart, Bell, Trophy, Gauge, Brain, Disc, Timer, Calendar, Activity, ShieldCheck, Key, Monitor, Lock, Fingerprint, Globe, PhoneOutgoing, MessageCircle, Siren, ListChecks, Eye, FileBarChart, UserCog, GitBranch, Voicemail, Video, Printer, ArrowLeftRight, PhoneCall, Tag, QrCode, FolderSync, BarChart3, AlertTriangle, Headphones, Library, Swords, DownloadCloud, Sparkles, Languages, Inbox as InboxIcon, BookOpen, RefreshCw, Moon, Sun, LogOut, Building2, Handshake, Target, ShieldAlert, Webhook, Database, ClipboardCheck, Bug } from 'lucide-react';
 import { useQueryClient } from '@tanstack/react-query';
 import { useTheme } from '@/contexts/ThemeContext';
 import { supabase } from '@/integrations/supabase/client';
 import { toast } from 'sonner';
import { logger } from '@/lib/logger';

const allRoutes = [
  { title: 'Discador', url: '/discador', icon: LayoutDashboard, group: 'Principal' },
  { title: 'Dashboard', url: '/dashboard', icon: LayoutDashboard, group: 'Principal' },
  { title: 'Dashboard Executivo', url: '/executive', icon: Gauge, group: 'Principal' },
  { title: 'Métricas de Fila', url: '/queue-dashboard', icon: Activity, group: 'Principal' },
  { title: 'Chamadas', url: '/calls', icon: Phone, group: 'Principal' },
  { title: 'Discador Preditivo', url: '/dialer', icon: PhoneOutgoing, group: 'Principal' },
  { title: 'Contatos', url: '/contacts', icon: Users, group: 'Principal' },
  { title: 'Insights de Contatos', url: '/contacts/insights', icon: Brain, group: 'Principal' },
  { title: 'Histórico', url: '/history', icon: Clock, group: 'Principal' },
  { title: 'Configuração Inicial', url: '/onboarding', icon: Sparkles, group: 'Principal' },
  { title: 'Contas', url: '/accounts', icon: Building2, group: 'CRM' },
  { title: 'Negócios', url: '/deals', icon: Handshake, group: 'CRM' },
  { title: 'Cadências', url: '/cadences', icon: ListChecks, group: 'CRM' },
  { title: 'Trackers', url: '/trackers', icon: Tag, group: 'CRM' },
  { title: 'Renovações', url: '/renewals', icon: RefreshCw, group: 'CRM' },
  { title: 'Planos de Sucesso', url: '/success-plans', icon: Target, group: 'CRM' },
  { title: 'Colaboradores', url: '/colaboradores', icon: Users, group: 'CRM' },
  { title: 'Caixa de Entrada Omnichannel', url: '/inbox', icon: InboxIcon, group: 'Atendimento' },
  { title: 'Base de Conhecimento', url: '/knowledge', icon: BookOpen, group: 'Atendimento' },
  { title: 'Regras de Roteamento', url: '/routing-rules', icon: GitBranch, group: 'Atendimento' },
  { title: 'Políticas SLA', url: '/sla-policies', icon: Clock, group: 'Atendimento' },
  { title: 'Violações de SLA', url: '/sla-violations', icon: AlertTriangle, group: 'Atendimento' },
  { title: 'Assistente IA', url: '/ai', icon: Bot, group: 'Ferramentas' },
  { title: 'Coaching IA', url: '/coaching', icon: MessageCircle, group: 'Ferramentas' },
  { title: 'Call Flow Designer', url: '/call-flow-designer', icon: GitBranch, group: 'Ferramentas' },
  { title: 'Correio de Voz', url: '/voicemail', icon: Voicemail, group: 'Ferramentas' },
  { title: 'Detecção de Temas', url: '/topic-detection', icon: Tag, group: 'Ferramentas' },
  { title: 'Videoconferência', url: '/video-conference', icon: Video, group: 'Ferramentas' },
  { title: 'Multi-device Ring', url: '/multi-device-ring', icon: PhoneCall, group: 'Ferramentas' },
  { title: 'Hot Desking', url: '/hot-desking', icon: Headphones, group: 'Ferramentas' },
  { title: 'Callbacks', url: '/callbacks', icon: Calendar, group: 'Ferramentas' },
  { title: 'Histórico de Chamadas', url: '/history', icon: FileText, group: 'Ferramentas' },
  { title: 'Gravações', url: '/recordings', icon: Disc, group: 'Ferramentas' },
  { title: 'Biblioteca de Calls', url: '/call-library', icon: Library, group: 'Ferramentas' },
  { title: 'Battle Cards', url: '/battle-cards', icon: Swords, group: 'Ferramentas' },
  { title: 'Resumos IA de Reuniões', url: '/meeting-summaries', icon: Sparkles, group: 'Ferramentas' },
  { title: 'Agent Assist (tempo real)', url: '/agent-assist', icon: Brain, group: 'Ferramentas' },
  { title: 'Voice Security (biometria)', url: '/voice-security', icon: Brain, group: 'Ferramentas' },
  { title: 'Tradução Multilíngue', url: '/translation-center', icon: Languages, group: 'Ferramentas' },
  { title: 'Importar Gravações Teams', url: '/external-recordings-import', icon: DownloadCloud, group: 'Ferramentas' },
  { title: 'Métricas de Espera', url: '/hold-metrics', icon: Timer, group: 'Ferramentas' },
  { title: 'Alertas de Espera', url: '/hold-alerts', icon: Siren, group: 'Ferramentas' },
  { title: 'Analytics', url: '/analytics', icon: PieChart, group: 'Ferramentas' },
  { title: 'Alertas', url: '/alerts', icon: Bell, group: 'Ferramentas' },
  { title: 'Gamificação', url: '/ranking', icon: Trophy, group: 'Ferramentas' },
  { title: 'Relatórios', url: '/reports', icon: BarChart3, group: 'Ferramentas' },
  { title: 'Fax Virtual', url: '/virtual-fax', icon: Printer, group: 'Ferramentas' },
  { title: 'Portabilidade', url: '/number-porting', icon: ArrowLeftRight, group: 'Ferramentas' },
  { title: 'Números 0800', url: '/toll-free-numbers', icon: PhoneCall, group: 'Ferramentas' },
  { title: 'QR Provisioning', url: '/qr-provisioning', icon: QrCode, group: 'Ferramentas' },
  { title: 'LDAP Sync', url: '/ldap-sync', icon: FolderSync, group: 'Ferramentas' },
  { title: 'Central de Segurança', url: '/security', icon: ShieldCheck, group: 'Segurança' },
  { title: 'Sessões Ativas', url: '/sessions', icon: Monitor, group: 'Segurança' },
  { title: 'Autenticação 2FA', url: '/two-factor-auth', icon: Key, group: 'Segurança' },
  { title: 'Passkeys', url: '/passkeys', icon: Fingerprint, group: 'Segurança' },
  { title: 'Whitelist IPs', url: '/ip-whitelist', icon: Lock, group: 'Segurança' },
  { title: 'Bloqueio Geográfico', url: '/geo-blocking', icon: Globe, group: 'Segurança' },
  { title: 'Rate Limit', url: '/rate-limit', icon: AlertTriangle, group: 'Segurança' },
  { title: 'Observabilidade', url: '/observability', icon: Activity, group: 'Segurança' },
  { title: 'Conflitos de Concorrência', url: '/concurrency-conflicts', icon: AlertTriangle, group: 'Segurança' },
  { title: 'Compliance', url: '/compliance', icon: ListChecks, group: 'Sistema' },
  { title: 'Outbound Compliance & Score', url: '/outbound-compliance', icon: ShieldCheck, group: 'Sistema' },
  { title: 'Logs de Auditoria', url: '/audit-logs', icon: Eye, group: 'Sistema' },
  { title: 'Monitoramento', url: '/security-monitoring', icon: Monitor, group: 'Sistema' },
  { title: 'Relatório Segurança', url: '/security-report', icon: FileBarChart, group: 'Sistema' },
  { title: 'Roles & Permissões', url: '/roles', icon: UserCog, group: 'Sistema' },
  { title: 'Gestão de Ramais', url: '/admin/extensions', icon: Headphones, group: 'Sistema' },
  { title: 'Filas de Atendimento', url: '/call-queues', icon: ListChecks, group: 'Sistema' },
  { title: 'Grupos de Toque', url: '/ring-groups', icon: Bell, group: 'Sistema' },
  { title: 'Estacionamento de Chamadas', url: '/call-park', icon: CircleParking, group: 'Chamadas' },
  { title: 'Painel BLF de Ramais', url: '/blf', icon: LayoutGrid, group: 'Chamadas' },
  { title: 'Linhas VoIP', url: '/admin/voip-trunks', icon: Phone, group: 'Sistema' },
  { title: 'Configurações', url: '/settings', icon: Settings, group: 'Sistema' },
  { title: 'Discador Preditivo', url: '/dialer/predictive', icon: PhoneOutgoing, group: 'Administração' },
  { title: 'Permissões', url: '/permissions', icon: UserCog, group: 'Administração' },
  { title: 'Alertas de Segurança', url: '/admin/security-alerts', icon: ShieldAlert, group: 'Administração' },
  { title: 'Saúde de Webhooks', url: '/admin/webhook-health', icon: Webhook, group: 'Administração' },
  { title: 'SLO', url: '/admin/slo', icon: Gauge, group: 'Administração' },
  { title: 'Qualidade de Voz (MOS/Jitter)', url: '/admin/voice-quality', icon: Activity, group: 'Administração' },
  { title: 'Avaliações de Chamada', url: '/scorecards', icon: ClipboardCheck, group: 'Administração' },
  { title: 'Saúde do Banco', url: '/admin/database-health', icon: Database, group: 'Administração' },
  { title: 'Erros do Cliente', url: '/admin/client-errors', icon: Bug, group: 'Administração' },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
   const navigate = useNavigate();
   const queryClient = useQueryClient();
   const { theme, setTheme } = useTheme();
 
   const quickActions = [
     {
       title: 'Sincronizar Dashboard',
       icon: RefreshCw,
       onSelect: async () => {
         await queryClient.invalidateQueries();
         toast.success('Dashboard atualizado');
       }
     },
     {
       title: `Mudar para tema ${theme === 'dark' ? 'claro' : 'escuro'}`,
       icon: theme === 'dark' ? Sun : Moon,
       onSelect: () => setTheme(theme === 'dark' ? 'light' : 'dark')
     },
     {
       title: 'Sair do sistema',
       icon: LogOut,
       onSelect: async () => {
         const { error } = (await supabase.auth.signOut()) ?? {};
         if (error) {
           logger.error('CommandPalette: falha ao sair:', error);
           toast.error('Não foi possível encerrar a sessão');
           return;
         }
         navigate('/login');
       }
     }
   ];

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  const groups = useMemo(() => {
    const map = new Map<string, typeof allRoutes>();
    allRoutes.forEach((r) => {
      const list = map.get(r.group) || [];
      list.push(r);
      map.set(r.group, list);
    });
    return map;
  }, []);

   const handleSelect = (item: { url?: string; onSelect?: () => void }) => {
     setOpen(false);
     if (item.url) navigate(item.url);
     if (item.onSelect) item.onSelect();
   };

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Buscar página, ferramenta ou configuração..." />
       <CommandList>
         <CommandEmpty>Nenhum resultado encontrado.</CommandEmpty>
         
         <CommandGroup heading="Ações Rápidas">
           {quickActions.map((action) => (
             <CommandItem
               key={action.title}
               onSelect={() => handleSelect(action)}
               className="flex items-center gap-3 cursor-pointer"
             >
               <action.icon className="h-4 w-4 text-primary-text" />
               <span>{action.title}</span>
             </CommandItem>
           ))}
         </CommandGroup>
         
        {Array.from(groups.entries()).map(([group, items], idx) => (
          <div key={group}>
            {idx > 0 && <CommandSeparator />}
            <CommandGroup heading={group}>
              {items.map((item) => {
                const Icon = item.icon;
                return (
                   <CommandItem
                     key={item.url}
                     value={item.title}
                     onSelect={() => handleSelect(item)}
                     className="flex items-center gap-3 cursor-pointer"
                   >
                    <Icon className="h-4 w-4 text-muted-foreground" />
                    <span>{item.title}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </div>
        ))}
      </CommandList>
    </CommandDialog>
  );
}
