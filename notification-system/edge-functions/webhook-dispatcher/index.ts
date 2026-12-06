// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🪝 EDGE FUNCTION: webhook-dispatcher
// Envia notificações para webhooks configurados
// Trigger automático via Database Trigger
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { createHmac } from "https://deno.land/std@0.168.0/node/crypto.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface WebhookPayload {
  notification_id: string;
  event_type: string; // 'notification.created', 'notification.read', 'notification.deleted'
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const payload: WebhookPayload = await req.json();

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Buscar a notificação
    const { data: notification, error: notifError } = await supabase
      .from('notifications')
      .select('*')
      .eq('id', payload.notification_id)
      .single();

    if (notifError || !notification) {
      throw new Error('Notificação não encontrada');
    }

    console.log(`[Webhook] Processando evento: ${payload.event_type} para notificação ${notification.id}`);

    // Buscar webhooks ativos para este evento
    let query = supabase
      .from('webhook_configs')
      .select('*')
      .eq('is_active', true)
      .contains('events', [payload.event_type]);

    // Filtrar por user_id se aplicável
    if (notification.user_id) {
      query = query.eq('user_id', notification.user_id);
    }

    const { data: webhooks, error: webhooksError } = await query;

    if (webhooksError) throw webhooksError;

    if (!webhooks || webhooks.length === 0) {
      console.log('[Webhook] Nenhum webhook ativo encontrado para este evento');
      return new Response(
        JSON.stringify({ success: true, webhooks_triggered: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[Webhook] Encontrados ${webhooks.length} webhooks ativos`);

    // Processar cada webhook
    const results = await Promise.allSettled(
      webhooks.map((webhook) => dispatchWebhook(webhook, notification, payload.event_type, supabase))
    );

    const successful = results.filter(r => r.status === 'fulfilled').length;
    const failed = results.filter(r => r.status === 'rejected').length;

    return new Response(
      JSON.stringify({
        success: true,
        webhooks_triggered: webhooks.length,
        successful,
        failed,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('[Webhook] Erro:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// FUNÇÕES AUXILIARES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

async function dispatchWebhook(
  webhook: any,
  notification: any,
  eventType: string,
  supabase: any
) {
  const maxRetries = webhook.max_retries || 3;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await sendWebhookRequest(webhook, notification, eventType, attempt);
      
      // Log sucesso
      await logWebhook(supabase, webhook.id, eventType, notification, result, true, attempt);
      
      // Atualizar stats do webhook
      await supabase
        .from('webhook_configs')
        .update({
          last_triggered_at: new Date().toISOString(),
          total_calls: webhook.total_calls + 1,
          successful_calls: webhook.successful_calls + 1,
        })
        .eq('id', webhook.id);

      console.log(`[Webhook] ✅ Sucesso: ${webhook.name} (tentativa ${attempt})`);
      return result;

    } catch (error: any) {
      console.error(`[Webhook] ❌ Falha: ${webhook.name} (tentativa ${attempt}/${maxRetries}):`, error.message);

      // Log erro
      await logWebhook(supabase, webhook.id, eventType, notification, error, false, attempt);

      // Última tentativa? Atualizar stats
      if (attempt === maxRetries) {
        await supabase
          .from('webhook_configs')
          .update({
            last_triggered_at: new Date().toISOString(),
            total_calls: webhook.total_calls + 1,
            failed_calls: webhook.failed_calls + 1,
          })
          .eq('id', webhook.id);

        throw error;
      }

      // Aguardar antes de retry
      const delay = webhook.retry_delay_seconds || 60;
      await new Promise(resolve => setTimeout(resolve, delay * 1000 * attempt));
    }
  }
}

async function sendWebhookRequest(
  webhook: any,
  notification: any,
  eventType: string,
  attempt: number
) {
  const payload = {
    event: eventType,
    timestamp: new Date().toISOString(),
    data: {
      id: notification.id,
      user_id: notification.user_id,
      title: notification.title,
      message: notification.message,
      type: notification.type,
      category: notification.category,
      source_system: notification.source_system,
      source_entity_type: notification.source_entity_type,
      source_entity_id: notification.source_entity_id,
      priority: notification.priority,
      action_url: notification.action_url,
      action_label: notification.action_label,
      created_at: notification.created_at,
      is_read: notification.is_read,
      read_at: notification.read_at,
    },
  };

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': 'Notification-System-Webhook/1.0',
    'X-Webhook-Event': eventType,
    'X-Webhook-Delivery': crypto.randomUUID(),
    'X-Webhook-Attempt': attempt.toString(),
  };

  // Adicionar signature HMAC se secret configurado
  if (webhook.secret) {
    const signature = generateHmacSignature(JSON.stringify(payload), webhook.secret);
    headers['X-Webhook-Signature'] = signature;
  }

  // Headers customizados
  if (webhook.custom_headers) {
    Object.assign(headers, webhook.custom_headers);
  }

  const startTime = Date.now();

  const controller = new AbortController();
  const timeout = setTimeout(() => {
    controller.abort();
  }, (webhook.timeout_seconds || 30) * 1000);

  try {
    const response = await fetch(webhook.url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const responseTime = Date.now() - startTime;
    const responseBody = await response.text();

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${responseBody}`);
    }

    return {
      status_code: response.status,
      response_body: responseBody,
      response_time_ms: responseTime,
    };

  } finally {
    clearTimeout(timeout);
  }
}

function generateHmacSignature(payload: string, secret: string): string {
  const hmac = createHmac('sha256', secret);
  hmac.update(payload);
  return `sha256=${hmac.digest('hex')}`;
}

async function logWebhook(
  supabase: any,
  webhookId: string,
  eventType: string,
  notification: any,
  result: any,
  success: boolean,
  attempt: number
) {
  await supabase.from('webhook_logs').insert({
    webhook_id: webhookId,
    event_type: eventType,
    payload: notification,
    status_code: result.status_code,
    response_body: result.response_body?.substring(0, 10000), // Limite 10KB
    response_time_ms: result.response_time_ms,
    success,
    error_message: success ? null : result.message,
    attempt_number: attempt,
    is_retry: attempt > 1,
  });
}
