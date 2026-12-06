// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🔔 EDGE FUNCTION: send-notification (PRODUCTION)
// Envio omnichannel de notificações - 100% Production-Ready
// Versão: 2.0 - Migração Mock→Produção Completa
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.6';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// CONFIGURAÇÕES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// VAPID Keys para Web Push
const VAPID_PUBLIC_KEY = Deno.env.get('VAPID_PUBLIC_KEY');
const VAPID_PRIVATE_KEY = Deno.env.get('VAPID_PRIVATE_KEY');
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') || 'mailto:admin@promobrindes.com.br';

if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
}

// Email config
const FROM_EMAIL = Deno.env.get('FROM_EMAIL') || 'Notificações <noreply@promobrindes.com.br>';

// DND config
const DND_NEXT_MORNING_HOUR = parseInt(Deno.env.get('DND_NEXT_MORNING_HOUR') || '8');
const DND_NEXT_MORNING_MINUTE = parseInt(Deno.env.get('DND_NEXT_MORNING_MINUTE') || '0');

// Retry config
const MAX_RETRIES = parseInt(Deno.env.get('MAX_RETRIES') || '3');
const INITIAL_RETRY_DELAY = parseInt(Deno.env.get('INITIAL_RETRY_DELAY') || '1000');

// Timeout config
const HTTP_TIMEOUT_MS = parseInt(Deno.env.get('HTTP_TIMEOUT_MS') || '30000');

interface NotificationPayload {
  user_id: string;
  title: string;
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error' | 'urgent';
  category?: string;
  source_system: string;
  source_entity_type?: string;
  source_entity_id?: string;
  channels?: string[];
  priority?: number;
  action_url?: string;
  action_label?: string;
  action_data?: any;
  scheduled_for?: string;
  metadata?: any;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// UTILITY FUNCTIONS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function validatePhoneNumber(phone: string): boolean {
  // Formato internacional: +55 11 99999-9999
  const phoneRegex = /^\+\d{1,3}\s?\d{2,3}\s?\d{4,5}-?\d{4}$/;
  return phoneRegex.test(phone);
}

async function fetchWithTimeout(url: string, options: any, timeoutMs = HTTP_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } catch (error: any) {
    if (error.name === 'AbortError') {
      throw new Error(`Request timeout after ${timeoutMs}ms`);
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries = MAX_RETRIES,
  initialDelay = INITIAL_RETRY_DELAY
): Promise<T> {
  let lastError: Error;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      
      // Não retry em erros 4xx (exceto 429 Rate Limit)
      if (error.statusCode && error.statusCode >= 400 && error.statusCode < 500 && error.statusCode !== 429) {
        console.error(`[Retry] Erro 4xx não recuperável: ${error.statusCode}`);
        throw error;
      }

      if (attempt < maxRetries) {
        const delay = initialDelay * Math.pow(2, attempt - 1);
        console.log(`[Retry] Tentativa ${attempt}/${maxRetries} falhou. Retry em ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        console.error(`[Retry] Todas ${maxRetries} tentativas falharam`);
      }
    }
  }

  throw lastError!;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// MAIN HANDLER
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

serve(async (req) => {
  // CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const startTime = Date.now();

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const payload: NotificationPayload = await req.json();

    // Validações
    if (!payload.user_id || !payload.title || !payload.message || !payload.source_system) {
      throw new Error('Campos obrigatórios: user_id, title, message, source_system');
    }

    // Log estruturado
    console.log('[Notification] Processando:', {
      user_id: payload.user_id,
      source_system: payload.source_system,
      priority: payload.priority || 1,
      channels: payload.channels || ['in_app'],
    });

    // 1. Buscar preferências do usuário
    const { data: prefs } = await supabase
      .from('notification_preferences')
      .select('*')
      .eq('user_id', payload.user_id)
      .single();

    // 2. Verificar DND
    const { data: isDND } = await supabase.rpc('is_dnd_active', {
      p_user_id: payload.user_id
    });

    if (isDND && (payload.priority || 0) < 3) {
      // Se DND ativo e não é urgente, agendar
      const nextTime = new Date();
      nextTime.setHours(DND_NEXT_MORNING_HOUR, DND_NEXT_MORNING_MINUTE, 0, 0);
      if (nextTime < new Date()) {
        nextTime.setDate(nextTime.getDate() + 1);
      }
      payload.scheduled_for = nextTime.toISOString();
      
      console.log(`[DND] Notificação agendada para ${nextTime.toISOString()}`);
    }

    // 3. Determinar canais baseado em preferências
    let channels = payload.channels || ['in_app'];
    
    if (prefs) {
      channels = channels.filter(channel => {
        switch (channel) {
          case 'email': return prefs.email_enabled;
          case 'push': return prefs.push_enabled;
          case 'sms': return prefs.sms_enabled && (payload.priority || 0) >= 2;
          case 'whatsapp': return prefs.whatsapp_enabled;
          default: return true;
        }
      });
    }

    // 4. Verificar agrupamento
    let groupKey: string | null = null;
    if (prefs?.grouping_enabled && payload.category) {
      groupKey = `${payload.source_system}:${payload.category}:${payload.user_id}`;
      
      const windowMinutes = prefs.grouping_window_minutes || 5;
      const cutoff = new Date(Date.now() - windowMinutes * 60000);
      
      const { data: recentNotif } = await supabase
        .from('notifications')
        .select('id, group_count')
        .eq('group_key', groupKey)
        .eq('is_read', false)
        .gte('created_at', cutoff.toISOString())
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (recentNotif) {
        // Agrupar com notificação existente
        await supabase
          .from('notifications')
          .update({
            group_count: recentNotif.group_count + 1,
            is_grouped: true,
            updated_at: new Date().toISOString(),
          })
          .eq('id', recentNotif.id);

        console.log(`[Grouping] Notificação agrupada com ${recentNotif.id}`);

        return new Response(
          JSON.stringify({
            success: true,
            grouped: true,
            notification_id: recentNotif.id,
            processing_time_ms: Date.now() - startTime,
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // 5. Criar notificação
    const { data: notification, error } = await supabase
      .from('notifications')
      .insert({
        ...payload,
        channels,
        group_key: groupKey,
        type: payload.type || 'info',
        priority: payload.priority || 1,
      })
      .select()
      .single();

    if (error) throw error;

    // 6. Processar canais COM RETRY
    const deliveryStatus: any = {};
    const errors: any = {};

    for (const channel of channels) {
      try {
        switch (channel) {
          case 'email':
            await retryWithBackoff(() => sendEmail(notification, prefs, supabase));
            deliveryStatus.email = 'sent';
            break;
          case 'push':
            await retryWithBackoff(() => sendPush(notification, prefs, supabase));
            deliveryStatus.push = 'sent';
            break;
          case 'sms':
            await retryWithBackoff(() => sendSMS(notification, prefs));
            deliveryStatus.sms = 'sent';
            break;
          case 'whatsapp':
            await retryWithBackoff(() => sendWhatsApp(notification, prefs));
            deliveryStatus.whatsapp = 'sent';
            break;
          case 'in_app':
            deliveryStatus.in_app = 'delivered';
            break;
        }
        console.log(`[${channel}] Enviado com sucesso`);
      } catch (err: any) {
        console.error(`[${channel}] Falha:`, err.message);
        deliveryStatus[channel] = 'failed';
        errors[channel] = err.message;
      }
    }

    // 7. Atualizar status
    await supabase
      .from('notifications')
      .update({
        delivered_at: new Date().toISOString(),
        delivery_status: deliveryStatus,
      })
      .eq('id', notification.id);

    const processingTime = Date.now() - startTime;
    console.log(`[Notification] Processado em ${processingTime}ms`);

    return new Response(
      JSON.stringify({
        success: true,
        notification_id: notification.id,
        delivery_status: deliveryStatus,
        errors: Object.keys(errors).length > 0 ? errors : undefined,
        processing_time_ms: processingTime,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('[Notification] Erro fatal:', error);
    return new Response(
      JSON.stringify({ 
        error: error.message,
        processing_time_ms: Date.now() - startTime,
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// CHANNEL SENDERS - PRODUCTION READY
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

async function sendEmail(notification: any, prefs: any, supabase: any) {
  const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
  if (!RESEND_API_KEY) {
    throw new Error('RESEND_API_KEY não configurada');
  }

  // Buscar email do usuário via Supabase Auth
  const { data: user } = await supabase.auth.admin.getUserById(notification.user_id);
  
  if (!user?.user?.email) {
    throw new Error('Email do usuário não encontrado');
  }

  const toEmail = user.user.email;

  // Validar formato
  if (!validateEmail(toEmail)) {
    throw new Error(`Email inválido: ${toEmail}`);
  }

  // Sanitizar conteúdo
  const safeTitle = escapeHtml(notification.title);
  const safeMessage = escapeHtml(notification.message);
  const safeActionLabel = notification.action_label ? escapeHtml(notification.action_label) : 'Ver detalhes';

  const res = await fetchWithTimeout('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: FROM_EMAIL,
      to: toEmail,
      subject: safeTitle,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
        </head>
        <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px;">
            <h2 style="margin: 0 0 16px 0; color: #1a1a1a;">${safeTitle}</h2>
            <p style="margin: 0 0 20px 0; color: #4a4a4a; line-height: 1.6;">${safeMessage}</p>
            ${notification.action_url ? `
              <a href="${notification.action_url}" 
                 style="display: inline-block; padding: 12px 24px; 
                        background: #3b82f6; color: white; 
                        text-decoration: none; border-radius: 6px; font-weight: 500;">
                ${safeActionLabel}
              </a>
            ` : ''}
          </div>
          <p style="margin: 20px 0 0 0; color: #999; font-size: 12px; text-align: center;">
            Enviado por ${notification.source_system} • ${new Date().toLocaleDateString('pt-BR')}
          </p>
        </body>
        </html>
      `,
    }),
  });

  if (!res.ok) {
    const error = await res.text();
    throw new Error(`Email falhou [${res.status}]: ${error}`);
  }
}

async function sendPush(notification: any, prefs: any, supabase: any) {
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    throw new Error('VAPID keys não configuradas');
  }

  // Buscar subscriptions ativas
  const { data: subscriptions } = await supabase
    .from('push_subscriptions')
    .select('*')
    .eq('user_id', notification.user_id)
    .eq('is_active', true);

  if (!subscriptions || subscriptions.length === 0) {
    throw new Error('Nenhuma subscription ativa');
  }

  // Payload
  const payload = JSON.stringify({
    title: notification.title,
    body: notification.message,
    icon: '/icon-192x192.png',
    badge: '/badge-72x72.png',
    data: {
      notification_id: notification.id,
      action_url: notification.action_url,
      source_system: notification.source_system,
    },
    actions: notification.action_url ? [{
      action: 'open',
      title: notification.action_label || 'Ver',
    }] : [],
  });

  // Enviar para todas
  const results = await Promise.allSettled(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh,
              auth: sub.auth,
            },
          },
          payload,
          {
            TTL: 24 * 60 * 60, // 24h
          }
        );

        // Atualizar last_used_at
        await supabase
          .from('push_subscriptions')
          .update({ last_used_at: new Date().toISOString() })
          .eq('id', sub.id);

      } catch (error: any) {
        // 410 Gone = subscription expirou
        if (error.statusCode === 410) {
          await supabase
            .from('push_subscriptions')
            .update({ is_active: false })
            .eq('id', sub.id);
        }
        throw error;
      }
    })
  );

  const successful = results.filter(r => r.status === 'fulfilled').length;
  const failed = results.filter(r => r.status === 'rejected').length;

  console.log(`[Push] ${successful} sucesso, ${failed} falhas`);

  if (successful === 0) {
    throw new Error('Todas subscriptions falharam');
  }
}

async function sendSMS(notification: any, prefs: any) {
  if (!prefs?.phone_number) {
    throw new Error('Número não configurado');
  }

  if (!validatePhoneNumber(prefs.phone_number)) {
    throw new Error(`Telefone inválido: ${prefs.phone_number}`);
  }

  const TWILIO_ACCOUNT_SID = Deno.env.get('TWILIO_ACCOUNT_SID');
  const TWILIO_AUTH_TOKEN = Deno.env.get('TWILIO_AUTH_TOKEN');
  const TWILIO_PHONE = Deno.env.get('TWILIO_PHONE_NUMBER');

  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_PHONE) {
    throw new Error('Credenciais Twilio não configuradas');
  }

  const auth = btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`);

  const res = await fetchWithTimeout(
    `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        To: prefs.phone_number,
        From: TWILIO_PHONE,
        Body: `${notification.title}\n${notification.message}`,
      }),
    }
  );

  if (!res.ok) {
    const error = await res.text();
    throw new Error(`SMS falhou [${res.status}]: ${error}`);
  }
}

async function sendWhatsApp(notification: any, prefs: any) {
  if (!prefs?.whatsapp_number) {
    throw new Error('WhatsApp não configurado');
  }

  if (!validatePhoneNumber(prefs.whatsapp_number)) {
    throw new Error(`WhatsApp inválido: ${prefs.whatsapp_number}`);
  }

  const TWILIO_ACCOUNT_SID = Deno.env.get('TWILIO_ACCOUNT_SID');
  const TWILIO_AUTH_TOKEN = Deno.env.get('TWILIO_AUTH_TOKEN');
  const TWILIO_WHATSAPP = Deno.env.get('TWILIO_WHATSAPP_NUMBER');

  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_WHATSAPP) {
    throw new Error('Credenciais Twilio WhatsApp não configuradas');
  }

  const auth = btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`);

  const res = await fetchWithTimeout(
    `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        To: `whatsapp:${prefs.whatsapp_number}`,
        From: TWILIO_WHATSAPP,
        Body: `*${notification.title}*\n\n${notification.message}`,
      }),
    }
  );

  if (!res.ok) {
    const error = await res.text();
    throw new Error(`WhatsApp falhou [${res.status}]: ${error}`);
  }
}
