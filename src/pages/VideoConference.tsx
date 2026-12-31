import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { NeonPageHeader } from '@/components/layout/NeonPageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
  import { Video, Plus, Users, Clock, Calendar, Play, Copy, Check, Loader2 } from 'lucide-react';
  import { logger } from '@/lib/logger';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useLockedWrite } from '@/hooks/useLockedWrite';

import { safeToLocaleString } from "@/lib/safe-date";
import { isValidHttpUrl } from '@/lib/security-alerts-webhook';
type VideoConferenceRow = Database['public']['Tables']['video_conferences']['Row'];

export default function VideoConference() {
  usePageTitle('Videoconferência');

  const queryClient = useQueryClient();
  const { runLocked, isLocked } = useLockedWrite();
   const [title, setTitle] = useState('');
   const [dialogOpen, setDialogOpen] = useState(false);
   const [isStarting, setIsStarting] = useState<string | null>(null);
   const handleStartMeeting = (conf: VideoConferenceRow) => {
     if (conf.status === 'ended') return;
     
     if (conf.status === 'active' && conf.meeting_url) {
       // Achado 53: a coluna e gravavel pelo cliente, entao o link pode ter sido
       // trocado no banco. So abre http(s); javascript:/data: viram aviso.
       if (!isValidHttpUrl(conf.meeting_url)) {
         toast.error('Link da reuniao invalido. Inicie a reuniao novamente para gerar um link novo.');
         return;
       }
       window.open(conf.meeting_url, '_blank', 'noopener,noreferrer');
       return;
     }
 
        return runLocked(`start-${conf.id}`, async () => {
     setIsStarting(conf.id);
     try {
       // Sala publica do Jitsi: a URL e derivada do titulo + id, entao nao precisa de edge de provisionamento.
       const meetingUrl = `https://meet.jit.si/${conf.title.replace(/\s+/g, '-')}-${conf.id.slice(0, 8)}`;
       
       const { error } = await supabase
         .from('video_conferences')
         .update({ 
           status: 'active', 
           started_at: new Date().toISOString(),
           meeting_url: meetingUrl
         })
         .eq('id', conf.id);
 
       if (error) throw error;
       
       queryClient.invalidateQueries({ queryKey: ['video-conferences'] });
       toast.success('Reunião iniciada!');
       window.open(meetingUrl, '_blank', 'noopener,noreferrer');
     } catch (error) {
       logger.error('Error starting meeting:', error);
       toast.error('Erro ao iniciar reunião');
     } finally {
       setIsStarting(null);
     }
     });
   };
 
   const handleEndMeeting = (conf: VideoConferenceRow) => {
    return runLocked(`end-${conf.id}`, async () => {
      try {
        const endedAt = new Date();
        const startedAt = conf.started_at ? new Date(conf.started_at) : null;
        const duration = startedAt
          ? Math.max(0, Math.round((endedAt.getTime() - startedAt.getTime()) / 1000))
          : null;

        const { error } = await supabase
          .from('video_conferences')
          .update({ status: 'ended', ended_at: endedAt.toISOString(), duration_seconds: duration })
          .eq('id', conf.id);

        if (error) throw error;

        queryClient.invalidateQueries({ queryKey: ['video-conferences'] });
        toast.success('Reunião encerrada');
      } catch (error) {
        logger.error('Error ending meeting:', error);
        toast.error('Erro ao encerrar reunião');
      }
    });
  };

  const [copiedId, setCopiedId] = useState<string | null>(null);
 
   const copyToClipboard = (text: string, id: string) => {
     navigator.clipboard.writeText(text);
     setCopiedId(id);
     toast.success('Link copiado!');
     setTimeout(() => setCopiedId(null), 2000);
   };

  const { data: conferences = [] } = useQuery({
    queryKey: ['video-conferences'],
    queryFn: async () => {
      const { data, error } = await supabase.from('video_conferences').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  const createConference = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('video_conferences').insert({ title, status: 'scheduled' });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['video-conferences'] });
      setTitle('');
      setDialogOpen(false);
      toast.success('Conferência criada!');
    },
  });

  const statusColors: Record<string, string> = {
    scheduled: 'bg-info/10 text-info',
    active: 'bg-success/10 text-success-text',
    ended: 'bg-muted text-muted-foreground',
  };

  return (
    <div className="space-y-6 p-6">
      <NeonPageHeader
        title="Videoconferência"
        description="Reuniões em vídeo com compartilhamento de tela"
        icon={<Video className="h-5 w-5" />}
        actions={
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2"><Plus className="h-4 w-4" /> Nova Reunião</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Criar Reunião</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div><Label htmlFor="videoconference-titulo">Título</Label><Input id="videoconference-titulo" value={title} onChange={e => setTitle(e.target.value)} placeholder="Reunião de equipe" /></div>
                <Button onClick={() => runLocked("nova-reuniao", () => createConference.mutateAsync().catch(() => {}))} disabled={!title.trim() || isLocked("nova-reuniao") || createConference.isPending}>Criar</Button>
              </div>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card><CardContent className="p-4 flex items-center gap-4">
          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center"><Video className="h-5 w-5 text-primary-text" /></div>
          <div><p className="text-2xl font-bold">{conferences.length}</p><p className="text-xs text-muted-foreground">Total</p></div>
        </CardContent></Card>
        <Card><CardContent className="p-4 flex items-center gap-4">
          <div className="h-10 w-10 rounded-lg bg-success/10 flex items-center justify-center"><Play className="h-5 w-5 text-success-text" /></div>
          <div><p className="text-2xl font-bold">{conferences.filter((c) => c.status === 'active').length}</p><p className="text-xs text-muted-foreground">Ativas</p></div>
        </CardContent></Card>
        <Card><CardContent className="p-4 flex items-center gap-4">
          <div className="h-10 w-10 rounded-lg bg-info/10 flex items-center justify-center"><Calendar className="h-5 w-5 text-info" /></div>
          <div><p className="text-2xl font-bold">{conferences.filter((c) => c.status === 'scheduled').length}</p><p className="text-xs text-muted-foreground">Agendadas</p></div>
        </CardContent></Card>
      </div>

      <div className="space-y-3">
        {conferences.length === 0 ? (
          <Card className="p-12 text-center">
            <Video className="h-12 w-12 mx-auto mb-4 text-muted-foreground/30" />
            <p className="text-lg font-medium text-muted-foreground">Nenhuma conferência</p>
          </Card>
        ) : conferences.map((conf) => (
          <Card key={conf.id} className="hover:shadow-md transition-all">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center"><Video className="h-5 w-5 text-primary-text" /></div>
                <div>
                  <p className="font-medium">{conf.title}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-2">
                    <Users className="h-3 w-3" /> {(Array.isArray(conf.participants) ? conf.participants.length : 0)} participantes
                    <Clock className="h-3 w-3 ml-2" /> {safeToLocaleString(conf.created_at, 'pt-BR')}
                  </p>
                </div>
              </div>
               <div className="flex items-center gap-2">
                 <Badge className={statusColors[conf.status] || ''}>
                   {conf.status === 'scheduled' ? 'Agendada' : conf.status === 'active' ? 'Ativa' : 'Encerrada'}
                 </Badge>
                 {conf.meeting_url && (
                  <Button aria-label="Copiar o link da reunião" 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8" 
                    onClick={() => copyToClipboard(conf.meeting_url || '', conf.id)}
                  >
                     {copiedId === conf.id ? <Check className="h-4 w-4 text-success-text" /> : <Copy className="h-4 w-4" />}
                   </Button>
                 )}
                  <Button 
                    variant={conf.status === 'active' ? 'default' : 'outline'} 
                    size="sm"
                    className={conf.status === 'active' ? 'animate-pulse' : ''}
                    disabled={conf.status === 'ended' || isStarting === conf.id || isLocked(`start-${conf.id}`)}
                    onClick={() => handleStartMeeting(conf)}
                  >
                    {isStarting === conf.id ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                    {conf.status === 'active' ? 'Entrar' : 'Iniciar'}
                  </Button>

                 {conf.status === 'active' && (
                   <Button
                     variant="outline"
                     size="sm"
                     disabled={isLocked(`end-${conf.id}`)}
                     onClick={() => handleEndMeeting(conf)}
                   >
                     Encerrar
                   </Button>
                 )}
               </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
