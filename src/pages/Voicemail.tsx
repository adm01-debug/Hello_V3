import { useState } from 'react';
import { useDebouncedSearchParam } from '@/hooks/useDebouncedSearchParam';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { NeonPageHeader } from '@/components/layout/NeonPageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SearchInput } from '@/components/ui/search-input';
import { toast } from 'sonner';
 import { Voicemail, Check, Clock, Phone, AlertTriangle, Trash2, MailOpen, Mail } from 'lucide-react';
 import { formatDuration } from '@/lib/utils';

import { ptBR } from 'date-fns/locale';
import { usePageTitle } from '@/hooks/usePageTitle';
import { EmptyState } from '@/components/ui/empty-state';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

import { safeFormatDistanceToNow } from "@/lib/safe-date";
import { activateOnKey } from '@/lib/a11y-clickable';
interface VoicemailMessage {
  id: string;
  caller_name: string | null;
  caller_phone: string;
  agent_name: string | null;
  duration_seconds: number | null;
  transcription: string | null;
  is_read: boolean;
  is_urgent: boolean;
  created_at: string;
  read_at: string | null;
}

export default function VoicemailPage() {
  const queryClient = useQueryClient();
  const {
    inputValue: searchInput,
    debouncedValue: search,
    setValue: setSearch,
  } = useDebouncedSearchParam({ paramKey: 'q', delay: 300 });
  const [filter, setFilter] = useState<'all' | 'unread' | 'urgent'>('all');

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['voicemail', filter],
    queryFn: async () => {
      let query = supabase.from('voicemail_messages').select('*').order('created_at', { ascending: false });
      if (filter === 'unread') query = query.eq('is_read', false);
      if (filter === 'urgent') query = query.eq('is_urgent', true);
      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as VoicemailMessage[];
    },
  });

  const markRead = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('voicemail_messages')
        .update({ is_read: true, read_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['voicemail'] }),
  });

  const deleteMessage = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('voicemail_messages').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['voicemail'] });
      toast.success('Mensagem removida');
    },
  });

  const filtered = messages.filter(m => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (m.caller_name?.toLowerCase().includes(s) || m.caller_phone.includes(s) || m.transcription?.toLowerCase().includes(s));
  });

  const unreadCount = messages.filter(m => !m.is_read).length;

   usePageTitle('Correio de Voz');

  return (
    <div className="space-y-6 p-6">
      <NeonPageHeader
        title="Correio de Voz Virtual"
        description={unreadCount > 0 ? `${unreadCount} mensagens não lidas` : 'Todas as mensagens lidas'}
        icon={<Voicemail className="h-5 w-5" />}
      />

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card
          role="button"
          tabIndex={0}
          onKeyDown={activateOnKey}
          aria-pressed={filter === 'all'}
          aria-label="Filtrar: todas as mensagens"
          className="cursor-pointer hover:shadow-md"
          onClick={() => setFilter('all')}
        >
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Mail className="h-5 w-5 text-primary-text" />
            </div>
            <div>
              <p className="text-2xl font-bold">{messages.length}</p>
              <p className="text-xs text-muted-foreground">Total</p>
            </div>
          </CardContent>
        </Card>
        <Card
          role="button"
          tabIndex={0}
          onKeyDown={activateOnKey}
          aria-pressed={filter === 'unread'}
          aria-label="Filtrar: mensagens n?o lidas"
          className="cursor-pointer hover:shadow-md"
          onClick={() => setFilter('unread')}
        >
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-10 w-10 rounded-lg bg-info/10 flex items-center justify-center">
              <MailOpen className="h-5 w-5 text-info" />
            </div>
            <div>
              <p className="text-2xl font-bold">{unreadCount}</p>
              <p className="text-xs text-muted-foreground">Não Lidas</p>
            </div>
          </CardContent>
        </Card>
        <Card
          role="button"
          tabIndex={0}
          onKeyDown={activateOnKey}
          aria-pressed={filter === 'urgent'}
          aria-label="Filtrar: mensagens urgentes"
          className="cursor-pointer hover:shadow-md"
          onClick={() => setFilter('urgent')}
        >
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-10 w-10 rounded-lg bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <p className="text-2xl font-bold">{messages.filter(m => m.is_urgent).length}</p>
              <p className="text-xs text-muted-foreground">Urgentes</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <SearchInput
        value={searchInput}
        onValueChange={setSearch}
        placeholder="Buscar por nome, telefone ou transcrição..."
      />

      {/* Messages */}
      <div className="space-y-3">
        {isLoading ? (
          <p className="text-muted-foreground text-center py-8">Carregando...</p>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Voicemail className="h-8 w-8" />}
            title="Nenhuma mensagem de voz"
            description="As mensagens aparecem quando alguém deixa um recado na caixa postal do ramal. Ligue para o próprio número e deixe um recado para confirmar que a caixa está funcionando."
          />
        ) : filtered.map(msg => (
          <Card key={msg.id} className={`transition-all hover:shadow-md ${!msg.is_read ? 'border-primary/50 bg-primary/5' : ''}`}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4 flex-1">
                  <div className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${msg.is_urgent ? 'bg-destructive/10' : 'bg-muted'}`}>
                    <Phone className={`h-5 w-5 ${msg.is_urgent ? 'text-destructive' : 'text-muted-foreground'}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className={`font-medium ${!msg.is_read ? 'text-foreground' : 'text-muted-foreground'}`}>
                        {msg.caller_name || msg.caller_phone}
                      </p>
                      {msg.is_urgent && <Badge variant="destructive" className="text-xs">Urgente</Badge>}
                      {!msg.is_read && <Badge className="text-xs">Nova</Badge>}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground mb-2">
                      <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {msg.caller_phone}</span>
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {formatDuration(msg.duration_seconds)}</span>
                      <span>{safeFormatDistanceToNow(msg.created_at, { addSuffix: true, locale: ptBR })}</span>
                    </div>
                    {msg.transcription && (
                      <p className="text-sm text-muted-foreground bg-muted/50 rounded-lg p-3 italic">
                        "{msg.transcription}"
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {!msg.is_read && (
                    <Button aria-label="Marcar como lida" variant="ghost" size="icon" className="h-8 w-8" onClick={() => markRead.mutate(msg.id)}>
                      <Check className="h-4 w-4" />
                    </Button>
                  )}
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button aria-label={`Excluir a mensagem de ${msg.caller_name || msg.caller_phone}`} variant="ghost" size="icon" className="h-8 w-8 text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Excluir esta mensagem?</AlertDialogTitle>
                        <AlertDialogDescription>
                          A mensagem de <strong>{msg.caller_name || msg.caller_phone}</strong> será apagada e não poderá ser recuperada.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => deleteMessage.mutate(msg.id)}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          Excluir
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
