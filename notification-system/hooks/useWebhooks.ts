/**
 * 🪝 HOOK: useWebhooks
 * 
 * Gerencia webhooks de notificações
 * Features:
 * - Listar webhooks
 * - Criar webhook
 * - Atualizar webhook
 * - Deletar webhook
 * - Toggle ativo/inativo
 * - Ver logs
 * 
 * @example
 * const { webhooks, createWebhook, logs } = useWebhooks();
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface WebhookConfig {
  id: string;
  user_id: string;
  organization_id?: string;
  name: string;
  description?: string;
  url: string;
  secret?: string;
  events: string[];
  source_systems?: string[];
  categories?: string[];
  is_active: boolean;
  max_retries: number;
  retry_delay_seconds: number;
  timeout_seconds: number;
  custom_headers?: Record<string, string>;
  last_triggered_at?: string;
  total_calls: number;
  successful_calls: number;
  failed_calls: number;
  created_at: string;
  updated_at: string;
}

export interface WebhookLog {
  id: string;
  webhook_id: string;
  event_type: string;
  payload: any;
  status_code?: number;
  response_body?: string;
  response_time_ms?: number;
  success: boolean;
  error_message?: string;
  attempt_number: number;
  is_retry: boolean;
  created_at: string;
}

export function useWebhooks() {
  const queryClient = useQueryClient();

  // Query: Listar webhooks
  const { data: webhooks, isLoading } = useQuery({
    queryKey: ['webhooks'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('webhook_configs')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as WebhookConfig[];
    },
  });

  // Mutation: Criar webhook
  const createMutation = useMutation({
    mutationFn: async (webhook: Partial<WebhookConfig>) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { data, error } = await supabase
        .from('webhook_configs')
        .insert({
          user_id: user?.id,
          ...webhook,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data as WebhookConfig;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['webhooks'] });
      toast.success('Webhook criado com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao criar webhook:', error);
      toast.error('Erro ao criar webhook');
    },
  });

  // Mutation: Atualizar webhook
  const updateMutation = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<WebhookConfig> & { id: string }) => {
      const { data, error } = await supabase
        .from('webhook_configs')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data as WebhookConfig;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['webhooks'] });
      toast.success('Webhook atualizado!');
    },
    onError: () => {
      toast.error('Erro ao atualizar webhook');
    },
  });

  // Mutation: Deletar webhook
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('webhook_configs')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['webhooks'] });
      toast.success('Webhook removido');
    },
    onError: () => {
      toast.error('Erro ao remover webhook');
    },
  });

  // Mutation: Toggle ativo
  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from('webhook_configs')
        .update({ is_active })
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['webhooks'] });
    },
  });

  return {
    // Dados
    webhooks: webhooks ?? [],
    isLoading,

    // Ações
    createWebhook: createMutation.mutate,
    updateWebhook: updateMutation.mutate,
    deleteWebhook: deleteMutation.mutate,
    toggleActive: toggleActiveMutation.mutate,

    // Estados
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}

// Hook separado para logs de webhook
export function useWebhookLogs(webhookId: string | null) {
  const { data: logs, isLoading } = useQuery({
    queryKey: ['webhook-logs', webhookId],
    queryFn: async () => {
      if (!webhookId) return [];

      const { data, error } = await supabase
        .from('webhook_logs')
        .select('*')
        .eq('webhook_id', webhookId)
        .order('created_at', { ascending: false })
        .limit(100);
      
      if (error) throw error;
      return data as WebhookLog[];
    },
    enabled: !!webhookId,
  });

  return {
    logs: logs ?? [],
    isLoading,
  };
}
