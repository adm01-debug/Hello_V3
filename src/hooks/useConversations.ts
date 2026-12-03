import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';
import { toast } from 'sonner';
import { canTransition } from '@/lib/conversations/transitions';

export type ConversationChannel = 'voice' | 'whatsapp' | 'email' | 'chat' | 'sms';
export type ConversationStatus = 'open' | 'pending' | 'resolved' | 'closed' | 'snoozed';
export type ConversationPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface Conversation {
  id: string;
  channel: ConversationChannel;
  status: ConversationStatus;
  priority: ConversationPriority;
  subject: string | null;
  assigned_agent_name: string | null;
  contact_id: string | null;
  account_id: string | null;
  tags: string[] | null;
  first_response_at: string | null;
  last_message_at: string;
  resolved_at: string | null;
  sla_first_response_due_at: string | null;
  sla_resolution_due_at: string | null;
  sla_breached: boolean | null;
  unread_count: number | null;
  created_at: string;
  updated_at: string;
}

export interface ConversationMessage {
  id: string;
  conversation_id: string;
  direction: 'inbound' | 'outbound' | 'internal';
  sender_type: 'contact' | 'agent' | 'bot' | 'system';
  sender_name: string | null;
  sender_identifier: string | null;
  content: string;
  content_type: string;
  attachments: unknown;
  is_private_note: boolean | null;
  read_at: string | null;
  created_at: string;
}

export interface ConversationFilters {
  channel?: ConversationChannel;
  status?: ConversationStatus;
  assignedAgent?: string;
  priority?: ConversationPriority;
}

export function useConversations(filters: ConversationFilters = {}) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['conversations', filters],
    queryFn: async () => {
      let q = supabase
        .from('conversations')
        .select('*')
        .order('last_message_at', { ascending: false })
        .limit(200);

      if (filters.channel) q = q.eq('channel', filters.channel);
      if (filters.status) q = q.eq('status', filters.status);
      if (filters.priority) q = q.eq('priority', filters.priority);
      if (filters.assignedAgent) q = q.eq('assigned_agent_name', filters.assignedAgent);

      const { data, error } = await q;
      if (error) {
        logger.error('useConversations.fetch', { error });
        throw error;
      }
      return (data ?? []) as Conversation[];
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel('conversations-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'conversations' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['conversations'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return query;
}

export function useConversationMessages(conversationId: string | null) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['conversation-messages', conversationId],
    enabled: !!conversationId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('conversation_messages')
        .select('*')
        .eq('conversation_id', conversationId!)
        .order('created_at', { ascending: true })
        .limit(500);
      if (error) {
        logger.error('useConversationMessages.fetch', { error });
        throw error;
      }
      return (data ?? []) as ConversationMessage[];
    },
  });

  useEffect(() => {
    if (!conversationId) return;
    const channel = supabase
      .channel(`messages-${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'conversation_messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['conversation-messages', conversationId] });
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, queryClient]);

  return query;
}

export function useSendMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      conversationId: string;
      content: string;
      isPrivateNote?: boolean;
      senderName?: string;
    }) => {
      const { error } = await supabase.from('conversation_messages').insert({
        conversation_id: params.conversationId,
        direction: 'outbound',
        sender_type: 'agent',
        sender_name: params.senderName ?? null,
        content: params.content,
        content_type: 'text',
        is_private_note: params.isPrivateNote ?? false,
      });
      if (error) throw error;

      // Atualizar last_message_at e first_response_at se ainda não houver
      const { data: conv, error: convError } = await supabase
        .from('conversations')
        .select('first_response_at')
        .eq('id', params.conversationId)
        .single();

      const updates: Record<string, unknown> = {
        last_message_at: new Date().toISOString(),
      };
      if (convError) {
        // Sem leitura confiável não há como saber se já houve resposta: gravar
        // first_response_at aqui apagaria o histórico real do SLA.
        logger.error('useSendMessage.firstResponseCheck', {
          err: convError,
          conversationId: params.conversationId,
        });
      } else if (!conv?.first_response_at && !params.isPrivateNote) {
        updates.first_response_at = new Date().toISOString();
      }
      // `.select()` no update é a defesa contra RLS sem policy: nesse caso o
      // Postgrest devolve 0 linhas com `error: null`, e o envio pareceria ok.
      const { data: updatedConversation, error: updateError } = await supabase
        .from('conversations')
        .update(updates as never)
        .eq('id', params.conversationId)
        .select('id');
      if (updateError) {
        logger.error('useSendMessage.conversationUpdate', {
          err: updateError,
          conversationId: params.conversationId,
        });
      }
      return { conversationUpdated: !updateError && (updatedConversation?.length ?? 0) > 0 };
    },
    onSuccess: ({ conversationUpdated }, params) => {
      queryClient.invalidateQueries({ queryKey: ['conversation-messages', params.conversationId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      if (conversationUpdated) {
        toast.success('Mensagem enviada');
      } else {
        toast.warning('Mensagem enviada, mas a conversa não foi atualizada na lista. Recarregue antes de continuar.');
      }
    },
    onError: (err) => {
      logger.error('useSendMessage.error', { err });
      toast.error('Falha ao enviar mensagem');
    },
  });
}

export function useUpdateConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { id: string; updates: Partial<Conversation>; motivoReabertura?: string }) => {
      // Etapa 124: valida a transicao antes de enviar — update generico deixava
      // uma conversa encerrada voltar para qualquer estado, pulando etapas.
      if (params.updates.status !== undefined) {
        const { data: atual } = await supabase
          .from('conversations')
          .select('status')
          .eq('id', params.id)
          .maybeSingle();
        const check = canTransition(
          (atual as { status?: string } | null)?.status,
          String(params.updates.status),
          params.motivoReabertura,
        );
        if (!check.ok) throw new Error(check.motivo ?? 'Transicao de status nao permitida');
      }
      const { data: updatedConversation, error } = await supabase
        .from('conversations')
        .update(params.updates)
        .eq('id', params.id)
        .select('id');
      if (error) throw error;
      if (!updatedConversation || updatedConversation.length === 0) {
        throw new Error('Conversa não atualizada: sem permissão ou conversa inexistente');
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      toast.success('Conversa atualizada');
    },
    onError: (err) => {
      logger.error('useUpdateConversation.error', { err });
      // Motivo da recusa vai para a tela: antes era sempre "Falha ao atualizar".
      const mensagem = err instanceof Error ? err.message : 'Falha ao atualizar';
      toast.error('Falha ao atualizar', { description: mensagem });
    },
  });
}
