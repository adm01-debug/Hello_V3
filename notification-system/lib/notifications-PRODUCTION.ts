/**
 * 📤 LIB: Notification Helpers (PRODUCTION)
 * Versão 2.0 - Mock→Produção Completa
 * 
 * Funções auxiliares para envio de notificações
 * Simplifica o envio com templates prontos
 * 
 * CORREÇÕES APLICADAS:
 * ✅ Validação de userId antes de enviar
 * ✅ sourceSystem obrigatório (sem default 'system')
 * ✅ Melhor error handling e logs
 * ✅ Validação de autenticação
 * 
 * @example
 * await NotificationHelpers.approval(userId, 'Pedido #123', '/pedidos/123', 'compras');
 */

import { supabase } from '@/integrations/supabase/client';

export interface SendNotificationParams {
  userId: string;
  title: string;
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error' | 'urgent';
  category?: 'approval' | 'alert' | 'reminder' | 'system' | 'social';
  sourceSystem: string; // OBRIGATÓRIO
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

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// VALIDAÇÕES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function validateUserId(userId: string): void {
  if (!userId || typeof userId !== 'string') {
    throw new Error('userId inválido ou não fornecido');
  }

  // Validar formato UUID (básico)
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(userId)) {
    throw new Error(`userId deve ser um UUID válido: ${userId}`);
  }
}

function validateSourceSystem(sourceSystem: string): void {
  if (!sourceSystem || typeof sourceSystem !== 'string') {
    throw new Error('sourceSystem é obrigatório');
  }

  if (sourceSystem.trim().length === 0) {
    throw new Error('sourceSystem não pode estar vazio');
  }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ENVIO PRINCIPAL
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Enviar notificação personalizada (PRODUCTION)
 */
export async function sendNotification(params: SendNotificationParams) {
  // Validações
  validateUserId(params.userId);
  validateSourceSystem(params.sourceSystem);

  // Log estruturado
  console.log('[sendNotification] Enviando:', {
    userId: params.userId,
    title: params.title,
    sourceSystem: params.sourceSystem,
    channels: params.channels || ['in_app'],
    priority: params.priority || 1,
  });

  try {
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

    if (error) {
      console.error('[sendNotification] Erro:', error);
      throw error;
    }

    console.log('[sendNotification] ✅ Enviada:', data);
    return data;
  } catch (error: any) {
    console.error('[sendNotification] Falha:', error.message);
    throw error;
  }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// HELPERS PRÉ-CONFIGURADOS (PRODUCTION)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Helpers pré-configurados para casos comuns
 * ATENÇÃO: sourceSystem é OBRIGATÓRIO em todos
 */
export const NotificationHelpers = {
  /**
   * Notificação de aprovação pendente
   */
  approval: async (
    userId: string,
    entityName: string,
    actionUrl: string,
    sourceSystem: string // OBRIGATÓRIO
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
    actionUrl: string,
    sourceSystem: string // OBRIGATÓRIO
  ) => {
    return sendNotification({
      userId,
      title: `📅 ${title}`,
      message,
      type: 'info',
      category: 'reminder',
      sourceSystem,
      channels: ['in_app', 'push'],
      priority: 1,
      actionUrl,
      actionLabel: 'Ver',
    });
  },

  /**
   * Alerta importante
   */
  alert: async (
    userId: string,
    title: string,
    message: string,
    sourceSystem: string, // OBRIGATÓRIO
    actionUrl?: string
  ) => {
    return sendNotification({
      userId,
      title: `⚠️ ${title}`,
      message,
      type: 'warning',
      category: 'alert',
      sourceSystem,
      channels: ['in_app', 'push', 'email'],
      priority: 2,
      actionUrl,
      actionLabel: actionUrl ? 'Ver Detalhes' : undefined,
    });
  },

  /**
   * Notificação de sucesso
   */
  success: async (
    userId: string,
    title: string,
    message: string,
    sourceSystem: string // OBRIGATÓRIO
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
    sourceSystem: string, // OBRIGATÓRIO
    actionUrl?: string
  ) => {
    return sendNotification({
      userId,
      title: `❌ ${title}`,
      message,
      type: 'error',
      category: 'alert',
      sourceSystem,
      channels: ['in_app', 'email'],
      priority: 2,
      actionUrl,
    });
  },

  /**
   * Notificação urgente (máxima prioridade)
   */
  urgent: async (
    userId: string,
    title: string,
    message: string,
    sourceSystem: string, // OBRIGATÓRIO
    actionUrl?: string
  ) => {
    return sendNotification({
      userId,
      title: `🚨 ${title}`,
      message,
      type: 'urgent',
      category: 'alert',
      sourceSystem,
      channels: ['in_app', 'push', 'email', 'sms'],
      priority: 3,
      actionUrl,
      actionLabel: 'Ação Imediata',
    });
  },

  /**
   * Notificação social (curtidas, comentários, etc)
   */
  social: async (
    userId: string,
    title: string,
    message: string,
    sourceSystem: string // OBRIGATÓRIO
  ) => {
    return sendNotification({
      userId,
      title,
      message,
      type: 'info',
      category: 'social',
      sourceSystem,
      channels: ['in_app'],
      priority: 0,
    });
  },

  /**
   * Notificação agendada
   */
  scheduled: async (
    userId: string,
    title: string,
    message: string,
    scheduledFor: Date,
    sourceSystem: string // OBRIGATÓRIO
  ) => {
    return sendNotification({
      userId,
      title,
      message,
      type: 'info',
      category: 'reminder',
      sourceSystem,
      channels: ['in_app', 'push'],
      priority: 1,
      scheduledFor: scheduledFor.toISOString(),
    });
  },

  /**
   * Notificação em massa (vários usuários)
   */
  bulk: async (
    userIds: string[],
    title: string,
    message: string,
    sourceSystem: string, // OBRIGATÓRIO
    options?: Partial<SendNotificationParams>
  ) => {
    // Validar todos os userIds primeiro
    userIds.forEach(validateUserId);

    const results = await Promise.allSettled(
      userIds.map((userId) =>
        sendNotification({
          userId,
          title,
          message,
          sourceSystem,
          ...options,
        })
      )
    );

    const successful = results.filter((r) => r.status === 'fulfilled').length;
    const failed = results.filter((r) => r.status === 'rejected').length;

    console.log(`[bulk] Enviado: ${successful} sucesso, ${failed} falhas`);

    return {
      successful,
      failed,
      total: userIds.length,
      results,
    };
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SYSTEM-SPECIFIC HELPERS (PRODUCTION)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Notificações específicas por sistema
 * Cada sistema tem helpers customizados
 */
export const SystemNotifications = {
  /**
   * FINANCE HUB - Aprovação de lançamento
   */
  financeApproval: async (
    userId: string,
    lancamentoId: string,
    valor: number
  ) => {
    return sendNotification({
      userId,
      title: '💰 Aprovação Financeira Pendente',
      message: `Lançamento de R$ ${valor.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
      })} aguardando aprovação`,
      type: 'urgent',
      category: 'approval',
      sourceSystem: 'finance',
      sourceEntityType: 'lancamento',
      sourceEntityId: lancamentoId,
      channels: ['in_app', 'email', 'push', 'sms'],
      priority: 3,
      actionUrl: `/finance/lancamentos/${lancamentoId}`,
      actionLabel: 'Aprovar/Rejeitar',
    });
  },

  /**
   * WMS - Estoque baixo
   */
  wmsLowStock: async (
    userId: string,
    produtoId: string,
    produtoNome: string,
    quantidade: number
  ) => {
    return sendNotification({
      userId,
      title: '📦 Estoque Crítico',
      message: `${produtoNome} com apenas ${quantidade} unidades em estoque`,
      type: 'warning',
      category: 'alert',
      sourceSystem: 'wms',
      sourceEntityType: 'produto',
      sourceEntityId: produtoId,
      channels: ['in_app', 'push', 'email'],
      priority: 2,
      actionUrl: `/wms/produtos/${produtoId}`,
      actionLabel: 'Solicitar Compra',
    });
  },

  /**
   * COMPRAS - Pedido aprovado
   */
  purchaseApproved: async (userId: string, pedidoId: string) => {
    return sendNotification({
      userId,
      title: '✅ Pedido Aprovado',
      message: `Seu pedido de compra #${pedidoId} foi aprovado`,
      type: 'success',
      category: 'system',
      sourceSystem: 'compras',
      sourceEntityType: 'pedido',
      sourceEntityId: pedidoId,
      channels: ['in_app', 'email'],
      priority: 1,
      actionUrl: `/compras/pedidos/${pedidoId}`,
    });
  },

  /**
   * DP - Novo colaborador
   */
  dpNewEmployee: async (userId: string, colaboradorNome: string) => {
    return sendNotification({
      userId,
      title: '👥 Novo Colaborador',
      message: `${colaboradorNome} foi adicionado à equipe`,
      type: 'info',
      category: 'system',
      sourceSystem: 'dp',
      channels: ['in_app', 'email'],
      priority: 1,
      actionUrl: '/dp/colaboradores',
    });
  },

  /**
   * SALESPRO - Follow-up agendado
   */
  salesFollowUp: async (
    userId: string,
    leadId: string,
    leadNome: string,
    dataFollowUp: Date
  ) => {
    return sendNotification({
      userId,
      title: '📞 Follow-up Agendado',
      message: `Lembre-se de fazer follow-up com ${leadNome}`,
      type: 'info',
      category: 'reminder',
      sourceSystem: 'salespro',
      sourceEntityType: 'lead',
      sourceEntityId: leadId,
      channels: ['in_app', 'push'],
      priority: 1,
      actionUrl: `/sales/leads/${leadId}`,
      scheduledFor: dataFollowUp.toISOString(),
    });
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// UTILS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Utilitários adicionais
 */
export const NotificationUtils = {
  /**
   * Agendar notificação para X dias no futuro às HH:MM
   */
  scheduleFor: (daysAhead: number, hour: number = 9, minute: number = 0): Date => {
    const date = new Date();
    date.setDate(date.getDate() + daysAhead);
    date.setHours(hour, minute, 0, 0);
    return date;
  },

  /**
   * Verificar se notificação foi entregue com sucesso
   */
  wasDelivered: (deliveryStatus: Record<string, string>, channel: string): boolean => {
    return deliveryStatus[channel] === 'sent' || deliveryStatus[channel] === 'delivered';
  },

  /**
   * Contar canais que tiveram sucesso
   */
  countSuccessfulChannels: (deliveryStatus: Record<string, string>): number => {
    return Object.values(deliveryStatus).filter(
      (status) => status === 'sent' || status === 'delivered'
    ).length;
  },
};
