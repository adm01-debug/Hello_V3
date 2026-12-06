// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📧 EDGE FUNCTION: process-digest
// Envia resumo diário/semanal de notificações por email
// Executar via pg_cron: SELECT cron.schedule('process-digest', '0 9 * * *', $$SELECT process_digest()$$);
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    console.log('[Digest] Iniciando processamento...');

    // Buscar usuários com digest habilitado para hoje
    const now = new Date();
    const currentTime = now.toTimeString().slice(0, 5); // HH:MM
    const currentDay = now.getDay(); // 0=Dom, 1=Seg, ...

    const { data: users, error: usersError } = await supabase
      .from('notification_preferences')
      .select('user_id, digest_frequency, digest_time, digest_days, email_enabled')
      .eq('digest_enabled', true)
      .eq('email_enabled', true);

    if (usersError) throw usersError;

    console.log(`[Digest] Encontrados ${users?.length || 0} usuários com digest habilitado`);

    let processedCount = 0;
    let errorCount = 0;

    for (const prefs of users || []) {
      try {
        // Verificar se deve enviar hoje
        const shouldSend = shouldSendDigestToday(prefs, currentTime, currentDay);
        
        if (!shouldSend) {
          console.log(`[Digest] Pulando usuário ${prefs.user_id} - não é dia/hora`);
          continue;
        }

        // Buscar notificações não lidas das últimas 24h (daily) ou 7 dias (weekly)
        const lookbackHours = prefs.digest_frequency === 'daily' ? 24 : 168;
        const cutoff = new Date(now.getTime() - lookbackHours * 60 * 60 * 1000);

        const { data: notifications, error: notifsError } = await supabase
          .from('notifications')
          .select('*')
          .eq('user_id', prefs.user_id)
          .eq('is_read', false)
          .gte('created_at', cutoff.toISOString())
          .order('priority', { ascending: false })
          .order('created_at', { ascending: false });

        if (notifsError) throw notifsError;

        if (!notifications || notifications.length === 0) {
          console.log(`[Digest] Nenhuma notificação não lida para ${prefs.user_id}`);
          continue;
        }

        // Agrupar por sistema
        const groupedBySystem = groupNotificationsBySystem(notifications);

        // Enviar email
        await sendDigestEmail(prefs.user_id, notifications, groupedBySystem, prefs.digest_frequency);

        processedCount++;
        console.log(`[Digest] ✅ Enviado para ${prefs.user_id}: ${notifications.length} notificações`);

      } catch (error) {
        console.error(`[Digest] ❌ Erro para usuário ${prefs.user_id}:`, error);
        errorCount++;
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        processed: processedCount,
        errors: errorCount,
        total_users: users?.length || 0,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('[Digest] Erro fatal:', error);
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

function shouldSendDigestToday(
  prefs: any,
  currentTime: string,
  currentDay: number
): boolean {
  // Verificar horário (tolerância de ±30 minutos)
  const targetTime = prefs.digest_time || '09:00';
  const [targetHour, targetMin] = targetTime.split(':').map(Number);
  const [currentHour, currentMin] = currentTime.split(':').map(Number);
  
  const targetMinutes = targetHour * 60 + targetMin;
  const currentMinutes = currentHour * 60 + currentMin;
  const diff = Math.abs(targetMinutes - currentMinutes);

  if (diff > 30) return false;

  // Para weekly, verificar dia da semana
  if (prefs.digest_frequency === 'weekly') {
    return prefs.digest_days?.includes(currentDay) || false;
  }

  // Daily sempre envia
  return true;
}

function groupNotificationsBySystem(notifications: any[]): Record<string, any[]> {
  const grouped: Record<string, any[]> = {};

  for (const notif of notifications) {
    const system = notif.source_system;
    if (!grouped[system]) {
      grouped[system] = [];
    }
    grouped[system].push(notif);
  }

  return grouped;
}

async function sendDigestEmail(
  userId: string,
  notifications: any[],
  groupedBySystem: Record<string, any[]>,
  frequency: string
) {
  const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
  if (!RESEND_API_KEY) throw new Error('RESEND_API_KEY não configurada');

  // Buscar email do usuário
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  const { data: user } = await supabase.auth.admin.getUserById(userId);
  if (!user?.user?.email) throw new Error('Email do usuário não encontrado');

  // Contar por prioridade
  const urgent = notifications.filter(n => n.priority === 3).length;
  const high = notifications.filter(n => n.priority === 2).length;
  const normal = notifications.filter(n => n.priority === 1).length;
  const low = notifications.filter(n => n.priority === 0).length;

  // Template HTML
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          line-height: 1.6;
          color: #333;
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
          background: #f5f5f5;
        }
        .container {
          background: white;
          border-radius: 8px;
          padding: 30px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }
        h1 {
          color: #1a1a1a;
          margin: 0 0 10px 0;
          font-size: 24px;
        }
        .subtitle {
          color: #666;
          margin: 0 0 30px 0;
        }
        .summary {
          background: #f8f9fa;
          border-radius: 6px;
          padding: 20px;
          margin: 20px 0;
        }
        .summary-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 15px;
        }
        .summary-item {
          text-align: center;
        }
        .summary-count {
          font-size: 32px;
          font-weight: bold;
          color: #3b82f6;
        }
        .summary-label {
          font-size: 12px;
          color: #666;
          text-transform: uppercase;
        }
        .system-section {
          margin: 30px 0;
          border-top: 2px solid #e5e7eb;
          padding-top: 20px;
        }
        .system-title {
          font-size: 18px;
          font-weight: 600;
          margin: 0 0 15px 0;
          color: #1a1a1a;
        }
        .notification {
          background: #f8f9fa;
          border-left: 4px solid #3b82f6;
          padding: 15px;
          margin: 10px 0;
          border-radius: 4px;
        }
        .notification.urgent {
          border-left-color: #ef4444;
          background: #fef2f2;
        }
        .notification.high {
          border-left-color: #f59e0b;
          background: #fffbeb;
        }
        .notification-title {
          font-weight: 600;
          margin: 0 0 5px 0;
        }
        .notification-message {
          margin: 0 0 10px 0;
          color: #666;
          font-size: 14px;
        }
        .notification-meta {
          font-size: 12px;
          color: #999;
        }
        .button {
          display: inline-block;
          padding: 12px 24px;
          background: #3b82f6;
          color: white !important;
          text-decoration: none;
          border-radius: 6px;
          font-weight: 500;
          margin: 20px 0;
        }
        .footer {
          text-align: center;
          margin-top: 40px;
          padding-top: 20px;
          border-top: 1px solid #e5e7eb;
          color: #999;
          font-size: 12px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>📧 Resumo ${frequency === 'daily' ? 'Diário' : 'Semanal'} de Notificações</h1>
        <p class="subtitle">
          Você tem <strong>${notifications.length} notificação${notifications.length !== 1 ? 'ões' : ''} não lida${notifications.length !== 1 ? 's' : ''}</strong>
        </p>

        <div class="summary">
          <div class="summary-grid">
            ${urgent > 0 ? `
              <div class="summary-item">
                <div class="summary-count" style="color: #ef4444;">${urgent}</div>
                <div class="summary-label">Urgentes</div>
              </div>
            ` : ''}
            ${high > 0 ? `
              <div class="summary-item">
                <div class="summary-count" style="color: #f59e0b;">${high}</div>
                <div class="summary-label">Alta Prioridade</div>
              </div>
            ` : ''}
            <div class="summary-item">
              <div class="summary-count">${normal}</div>
              <div class="summary-label">Normais</div>
            </div>
            ${low > 0 ? `
              <div class="summary-item">
                <div class="summary-count" style="color: #6b7280;">${low}</div>
                <div class="summary-label">Baixa Prioridade</div>
              </div>
            ` : ''}
          </div>
        </div>

        ${Object.entries(groupedBySystem).map(([system, notifs]) => `
          <div class="system-section">
            <div class="system-title">📦 ${system} (${notifs.length})</div>
            ${notifs.slice(0, 5).map(notif => `
              <div class="notification ${notif.priority === 3 ? 'urgent' : notif.priority === 2 ? 'high' : ''}">
                <div class="notification-title">${notif.title}</div>
                <div class="notification-message">${notif.message}</div>
                <div class="notification-meta">
                  ${new Date(notif.created_at).toLocaleString('pt-BR')}
                  ${notif.category ? `• ${notif.category}` : ''}
                </div>
              </div>
            `).join('')}
            ${notifs.length > 5 ? `<p style="color: #666; font-size: 14px;">... e mais ${notifs.length - 5} notificações</p>` : ''}
          </div>
        `).join('')}

        <center>
          <a href="${Deno.env.get('APP_URL') || 'https://app.com'}/notifications" class="button">
            Ver Todas as Notificações
          </a>
        </center>

        <div class="footer">
          Você está recebendo este resumo ${frequency === 'daily' ? 'diário' : 'semanal'} porque habilitou esta opção.<br>
          Para alterar suas preferências, acesse: Configurações > Notificações
        </div>
      </div>
    </body>
    </html>
  `;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: Deno.env.get('FROM_EMAIL') || 'Notificações <noreply@promobrindes.com.br>',
      to: user.user.email,
      subject: `📧 Resumo ${frequency === 'daily' ? 'Diário' : 'Semanal'}: ${notifications.length} notificaç${notifications.length !== 1 ? 'ões' : 'ão'} não lida${notifications.length !== 1 ? 's' : ''}`,
      html,
    }),
  });

  if (!res.ok) {
    const error = await res.text();
    throw new Error(`Falha ao enviar digest: ${error}`);
  }

  console.log(`[Digest] Email enviado para ${user.user.email}`);
}
