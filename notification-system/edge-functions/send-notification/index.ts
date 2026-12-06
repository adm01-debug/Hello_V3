// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🔔 EDGE FUNCTION: send-notification
// Envio omnichannel de notificações (in-app, email, push, sms, whatsapp)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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

serve(async (req) => {
  // CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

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
      nextTime.setHours(8, 0, 0, 0); // Próximo dia às 8h
      if (nextTime < new Date()) {
        nextTime.setDate(nextTime.getDate() + 1);
      }
      payload.scheduled_for = nextTime.toISOString();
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

        return new Response(
          JSON.stringify({
            success: true,
            grouped: true,
            notification_id: recentNotif.id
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

    // 6. Processar canais
    const deliveryStatus: any = {};

    for (const channel of channels) {
      try {
        switch (channel) {
          case 'email':
            await sendEmail(notification, prefs);
            deliveryStatus.email = 'sent';
            break;
          case 'push':
            await sendPush(notification, prefs);
            deliveryStatus.push = 'sent';
            break;
          case 'sms':
            await sendSMS(notification, prefs);
            deliveryStatus.sms = 'sent';
            break;
          case 'whatsapp':
            await sendWhatsApp(notification, prefs);
            deliveryStatus.whatsapp = 'sent';
            break;
          case 'in_app':
            deliveryStatus.in_app = 'delivered';
            break;
        }
      } catch (err) {
        console.error(`Erro ${channel}:`, err);
        deliveryStatus[channel] = 'failed';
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

    return new Response(
      JSON.stringify({
        success: true,
        notification_id: notification.id,
        delivery_status: deliveryStatus
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Erro:', error);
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
// FUNÇÕES DE ENVIO
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

async function sendEmail(notification: any, prefs: any) {
  const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
  if (!RESEND_API_KEY) throw new Error('RESEND_API_KEY não configurada');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: 'Notificações <noreply@yourdomain.com>',
      to: prefs?.email || notification.user_email,
      subject: notification.title,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
        </head>
        <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px;">
            <h2 style="margin: 0 0 16px 0; color: #1a1a1a;">${notification.title}</h2>
            <p style="margin: 0 0 20px 0; color: #4a4a4a; line-height: 1.6;">${notification.message}</p>
            ${notification.action_url ? `
              <a href="${notification.action_url}" 
                 style="display: inline-block; padding: 12px 24px; 
                        background: #3b82f6; color: white; 
                        text-decoration: none; border-radius: 6px; font-weight: 500;">
                ${notification.action_label || 'Ver detalhes'}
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
    throw new Error(`Email falhou: ${error}`);
  }
}

async function sendPush(notification: any, prefs: any) {
  // Web Push implementation
  console.log('Push enviado:', notification.id);
  // TODO: Implementar com web-push library
}

async function sendSMS(notification: any, prefs: any) {
  if (!prefs?.phone_number) {
    throw new Error('Número não configurado');
  }

  const TWILIO_ACCOUNT_SID = Deno.env.get('TWILIO_ACCOUNT_SID');
  const TWILIO_AUTH_TOKEN = Deno.env.get('TWILIO_AUTH_TOKEN');
  const TWILIO_PHONE = Deno.env.get('TWILIO_PHONE_NUMBER');

  const auth = btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`);

  const res = await fetch(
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
    throw new Error(`SMS falhou: ${error}`);
  }
}

async function sendWhatsApp(notification: any, prefs: any) {
  if (!prefs?.whatsapp_number) {
    throw new Error('WhatsApp não configurado');
  }

  const TWILIO_ACCOUNT_SID = Deno.env.get('TWILIO_ACCOUNT_SID');
  const TWILIO_AUTH_TOKEN = Deno.env.get('TWILIO_AUTH_TOKEN');
  const TWILIO_WHATSAPP = Deno.env.get('TWILIO_WHATSAPP_NUMBER');

  const auth = btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`);

  const res = await fetch(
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
    throw new Error(`WhatsApp falhou: ${error}`);
  }
}
