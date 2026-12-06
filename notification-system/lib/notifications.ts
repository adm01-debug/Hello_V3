/**
 * 📤 LIB: Notification Helpers
 * 
 * Funções auxiliares para envio de notificações
 * Simplifica o envio com templates prontos
 * 
 * @example
 * await NotificationHelpers.approval(userId, 'Pedido #123', '/pedidos/123');
 */

import { supabase } from '@/integrations/supabase/client';

export interface SendNotificationParams {
  userId: string;
  title: string;
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error' | 'urgent';
  category?: 'approval' | 'alert' | 'reminder' | 'system' | 'social';
  sourceSystem: string;
  sourceEntityType?: string;
  sourceEntityId?: string;
  channels?: ('in_app' | 'email' | 'push' | 'sms' | 'whatsapp')[];
  priority?: 0 | 1 | 2 | 3;
  actionUrl?: string;
  actionLabel?: string;
  actionData?: any;
  scheduledFor?: string;
  metadata?: any;
}

/**
 * Enviar notificação personalizada
 */
export async function sendNotification(params: SendNotificationParams) {
  const { data, error } = await supabase.functions.invoke('send-notification', {
    body: {
      user_id: params.userId,
      title: params.title,
      message: params.message,
      type: params.type || 'info',
      category: params.category,
      source_system: params.sourceSystem,
      source_entity_type: params.sourceEntityType,
      source_entity_id: params.sourceEntityId,
      channels: params.channels || ['in_app'],
      priority: params.priority || 1,
      action_url: params.actionUrl,
      action_label: params.actionLabel,
      action_data: params.actionData,
      scheduled_for: params.scheduledFor,
      metadata: params.metadata,
    },
  });

  if (error) throw error;
  return data;
}

/**
 * Helpers pré-configurados para casos comuns
 */
export const NotificationHelpers = {
  /**
   * Notificação de aprovação pendente
   */
  approval: async (
    userId: string,
    entityName: string,
    actionUrl: string,
    sourceSystem: string = 'system'
  ) => {
    return sendNotification({
      userId,
      title: '🔔 Nova Aprovação Pendente',
      message: `Você tem uma nova solicitação de aprovação: ${entityName}`,
      type: 'urgent',
      category: 'approval',
      sourceSystem,
      channels: ['in_app', 'email', 'push'],
      priority: 3,
      actionUrl,
      actionLabel: 'Aprovar/Rejeitar',
    });
  },

  /**
   * Lembrete simples
   */
  reminder: async (
    userId: string,
    title: string,
    message: string,
    actionUrl?: string,
    sourceSystem: string = 'system'
  ) => {
    return sendNotification({
      userId,
      title: `📅 ${title}`,
      message,
      type: 'info',
      category: 'reminder',
      sourceSystem,
      channels: ['in_app', 'email'],
      priority: 1,
      actionUrl,
      actionLabel: actionUrl ? 'Ver detalhes' : undefined,
    });
  },

  /**
   * Alerta importante
   */
  alert: async (
    userId: string,
    title: string,
    message: string,
    sourceSystem: string = 'system',
    actionUrl?: string
  ) => {
    return sendNotification({
      userId,
      title: `⚠️ ${title}`,
      message,
      type: 'warning',
      category: 'alert',
      sourceSystem,
      channels: ['in_app', 'push', 'sms'],
      priority: 2,
      actionUrl,
      actionLabel: 'Ver agora',
    });
  },

  /**
   * Notificação de sucesso
   */
  success: async (
    userId: string,
    title: string,
    message: string,
    sourceSystem: string = 'system'
  ) => {
    return sendNotification({
      userId,
      title: `✅ ${title}`,
      message,
      type: 'success',
      category: 'system',
      sourceSystem,
      channels: ['in_app'],
      priority: 0,
    });
  },

  /**
   * Notificação de erro
   */
  error: async (
    userId: string,
    title: string,
    message: string,
    sourceSystem: string = 'system',
    actionUrl?: string
  ) => {
    return sendNotification({
      userId,
      title: `❌ ${title}`,
      message,
      type: 'error',
      category: 'alert',
      sourceSystem,
      channels: ['in_app', 'push'],
      priority: 2,
      actionUrl,
      actionLabel: 'Resolver',
    });
  },

  /**
   * Notificação urgente (todos os canais)
   */
  urgent: async (
    userId: string,
    title: string,
    message: string,
    sourceSystem: string,
    actionUrl?: string
  ) => {
    return sendNotification({
      userId,
      title: `🚨 URGENTE: ${title}`,
      message,
      type: 'urgent',
      category: 'alert',
      sourceSystem,
      channels: ['in_app', 'email', 'push', 'sms'],
      priority: 3,
      actionUrl,
      actionLabel: 'Ação Imediata',
    });
  },

  /**
   * Notificação social (menções, comentários, etc)
   */
  social: async (
    userId: string,
    title: string,
    message: string,
    sourceSystem: string,
    actionUrl?: string
  ) => {
    return sendNotification({
      userId,
      title: `💬 ${title}`,
      message,
      type: 'info',
      category: 'social',
      sourceSystem,
      channels: ['in_app'],
      priority: 0,
      actionUrl,
      actionLabel: 'Ver',
    });
  },

  /**
   * Agendado para data/hora específica
   */
  scheduled: async (
    userId: string,
    title: string,
    message: string,
    scheduledFor: Date,
    sourceSystem: string = 'system'
  ) => {
    return sendNotification({
      userId,
      title,
      message,
      type: 'info',
      category: 'reminder',
      sourceSystem,
      channels: ['in_app', 'email'],
      priority: 1,
      scheduledFor: scheduledFor.toISOString(),
    });
  },

  /**
   * Notificação em lote para múltiplos usuários
   */
  bulk: async (
    userIds: string[],
    title: string,
    message: string,
    sourceSystem: string,
    options?: Partial<SendNotificationParams>
  ) => {
    const promises = userIds.map((userId) =>
      sendNotification({
        userId,
        title,
        message,
        sourceSystem,
        ...options,
      })
    );

    return Promise.allSettled(promises);
  },
};

/**
 * Templates específicos por sistema
 */
export const SystemNotifications = {
  /**
   * Finance Hub - Aprovação de lançamento
   */
  financeApproval: (userId: string, lancamentoId: string, valor: number) => {
    return NotificationHelpers.approval(
      userId,
      `Lançamento #${lancamentoId} - R$ ${valor.toLocaleString('pt-BR')}`,
      `/finance/lancamentos/${lancamentoId}`,
      'finance'
    );
  },

  /**
   * WMS - Estoque baixo
   */
  wmsLowStock: (userId: string, produtoId: string, produtoNome: string, qtd: number) => {
    return NotificationHelpers.alert(
      userId,
      'Estoque Crítico',
      `${produtoNome} com apenas ${qtd} unidades`,
      'wms',
      `/wms/produtos/${produtoId}`
    );
  },

  /**
   * Compras - Pedido aprovado
   */
  purchaseApproved: (userId: string, pedidoId: string) => {
    return NotificationHelpers.success(
      userId,
      'Pedido Aprovado',
      `Seu pedido #${pedidoId} foi aprovado e seguirá para compra`,
      'compras'
    );
  },

  /**
   * DP - Novo colaborador
   */
  dpNewEmployee: (userId: string, colaboradorNome: string) => {
    return NotificationHelpers.reminder(
      userId,
      'Novo Colaborador',
      `${colaboradorNome} iniciou hoje. Prepare a integração.`,
      '/dp/colaboradores',
      'dp'
    );
  },

  /**
   * SalesPro - Follow-up necessário
   */
  salesFollowUp: (userId: string, leadNome: string, leadId: string) => {
    return NotificationHelpers.reminder(
      userId,
      'Follow-up Pendente',
      `Faça follow-up com ${leadNome}`,
      `/sales/leads/${leadId}`,
      'salespro'
    );
  },
};

/**
 * Utilitários
 */
export const NotificationUtils = {
  /**
   * Formatar data para agendamento
   */
  scheduleFor: (days: number, hours: number = 9, minutes: number = 0): Date => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    date.setHours(hours, minutes, 0, 0);
    return date;
  },

  /**
   * Verificar se notificação foi entregue com sucesso
   */
  wasDelivered: (deliveryStatus: Record<string, string>, channel: string): boolean => {
    return deliveryStatus[channel] === 'sent' || deliveryStatus[channel] === 'delivered';
  },

  /**
   * Contar canais bem-sucedidos
   */
  countSuccessfulChannels: (deliveryStatus: Record<string, string>): number => {
    return Object.values(deliveryStatus).filter(
      (status) => status === 'sent' || status === 'delivered'
    ).length;
  },
};
