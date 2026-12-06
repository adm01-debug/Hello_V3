# 🔔 SISTEMA UNIFICADO DE NOTIFICAÇÕES
## Hub Omnichannel para 16 Sistemas Empresariais

---

## 📋 VISÃO GERAL

Sistema completo de notificações em tempo real com suporte a **5 canais** (In-App, Email, Push, SMS, WhatsApp) integrado em **16 sistemas empresariais**.

### Stack Tecnológica
- **Frontend:** React 18.3.1 + TypeScript + shadcn/ui
- **Backend:** Supabase (PostgreSQL + Realtime + Edge Functions)
- **Email:** Resend
- **SMS/WhatsApp:** Twilio
- **Push:** Web Push API

### Funcionalidades Principais
✅ Notificações In-App com realtime  
✅ Email templates responsivos  
✅ Push Notifications (web + mobile)  
✅ SMS para alertas urgentes  
✅ WhatsApp via Twilio  
✅ Preferências granulares por usuário  
✅ Do Not Disturb (DND)  
✅ Digest diário/semanal  
✅ Agrupamento inteligente  
✅ Webhooks IN/OUT  
✅ Templates reutilizáveis  
✅ Auditoria completa  

---

## 📦 ESTRUTURA DO PROJETO

```
notification-system/
├── migrations/
│   ├── 001_notifications_core.sql        # Tabela principal + RLS
│   ├── 002_notification_preferences.sql  # Preferências usuário
│   └── 003_templates_webhooks.sql        # Templates + Webhooks
├── hooks/
│   ├── useNotifications.ts               # Hook principal
│   ├── useNotificationPreferences.ts     # Preferências
│   └── useWebhooks.ts                    # Webhooks
├── components/
│   ├── NotificationCenter.tsx            # Central de notificações
│   └── NotificationPreferences.tsx       # UI de configurações
├── edge-functions/
│   └── send-notification/
│       └── index.ts                      # Edge Function principal
├── lib/
│   └── notifications.ts                  # Helpers e utils
└── README.md                              # Este arquivo
```

---

## 🚀 QUICK START

### 1. Executar Migrations

```bash
# Copiar migrations para seu projeto Supabase
cp migrations/*.sql supabase/migrations/

# Aplicar
npx supabase db push
```

### 2. Deploy Edge Function

```bash
# Copiar edge function
cp -r edge-functions/send-notification supabase/functions/

# Deploy
npx supabase functions deploy send-notification
```

### 3. Configurar Secrets

```bash
# Twilio (SMS + WhatsApp)
npx supabase secrets set TWILIO_ACCOUNT_SID=ACxxxxxxxxx
npx supabase secrets set TWILIO_AUTH_TOKEN=your_token
npx supabase secrets set TWILIO_PHONE_NUMBER=+15551234567
npx supabase secrets set TWILIO_WHATSAPP_NUMBER=whatsapp:+14155238886

# Resend (Email)
npx supabase secrets set RESEND_API_KEY=re_xxxxxxxxx
```

### 4. Copiar Arquivos Frontend

```bash
# Copiar hooks
cp -r hooks/* seu-projeto/src/hooks/

# Copiar componentes
cp -r components/* seu-projeto/src/components/

# Copiar lib
cp -r lib/* seu-projeto/src/lib/
```

### 5. Adicionar NotificationCenter ao Layout

```tsx
// src/layouts/MainLayout.tsx
import { NotificationCenter } from '@/components/NotificationCenter';

export function MainLayout() {
  return (
    <div>
      <header>
        {/* ... outros componentes ... */}
        <NotificationCenter />
      </header>
      {/* ... */}
    </div>
  );
}
```

### 6. Testar

```tsx
// Em qualquer página
import { NotificationHelpers } from '@/lib/notifications';

async function handleClick() {
  const { data: { user } } = await supabase.auth.getUser();
  
  await NotificationHelpers.success(
    user.id,
    'Teste',
    'Sistema de notificações funcionando!'
  );
}
```

---

## 📚 DOCUMENTAÇÃO DE USO

### Hook: `useNotifications`

```tsx
import { useNotifications } from '@/hooks/useNotifications';

function MyComponent() {
  const {
    notifications,        // Array de notificações
    unreadCount,          // Contador de não lidas
    isLoading,            // Loading state
    markAsRead,           // Marcar como lida
    markAllAsRead,        // Marcar todas como lidas
    deleteNotification,   // Deletar notificação
    deleteAllRead,        // Deletar todas lidas
  } = useNotifications();

  return (
    <div>
      <p>{unreadCount} notificações não lidas</p>
      {notifications.map((notif) => (
        <div key={notif.id}>
          <h3>{notif.title}</h3>
          <p>{notif.message}</p>
          <button onClick={() => markAsRead(notif.id)}>
            Marcar como lida
          </button>
        </div>
      ))}
    </div>
  );
}
```

### Enviar Notificação

**Método 1: Helper pré-configurado**

```tsx
import { NotificationHelpers } from '@/lib/notifications';

// Aprovação
await NotificationHelpers.approval(
  userId,
  'Pedido #123',
  '/pedidos/123',
  'compras'
);

// Alerta
await NotificationHelpers.alert(
  userId,
  'Estoque Baixo',
  'Produto X com apenas 5 unidades'
);

// Lembrete
await NotificationHelpers.reminder(
  userId,
  'Follow-up',
  'Ligar para cliente amanhã'
);
```

**Método 2: Personalizado**

```tsx
import { sendNotification } from '@/lib/notifications';

await sendNotification({
  userId: 'uuid',
  title: 'Título da notificação',
  message: 'Mensagem detalhada aqui',
  type: 'info', // 'info' | 'success' | 'warning' | 'error' | 'urgent'
  category: 'approval', // 'approval' | 'alert' | 'reminder' | 'system' | 'social'
  sourceSystem: 'finance',
  channels: ['in_app', 'email', 'push'],
  priority: 2, // 0=baixa, 1=normal, 2=alta, 3=urgente
  actionUrl: '/finance/lancamentos/123',
  actionLabel: 'Aprovar',
});
```

### Preferências do Usuário

```tsx
import { useNotificationPreferences } from '@/hooks/useNotificationPreferences';

function PreferencesPage() {
  const {
    preferences,
    toggleChannel,
    updateDND,
    updateDigest,
  } = useNotificationPreferences();

  return (
    <div>
      {/* Habilitar/desabilitar canais */}
      <Switch
        checked={preferences.email_enabled}
        onCheckedChange={(checked) => toggleChannel('email', checked)}
      />

      {/* Configurar DND */}
      <button
        onClick={() =>
          updateDND({
            enabled: true,
            start_time: '22:00',
            end_time: '08:00',
            days: [0, 6], // Sábado e Domingo
          })
        }
      >
        Ativar DND
      </button>

      {/* Configurar Digest */}
      <button
        onClick={() =>
          updateDigest({
            enabled: true,
            frequency: 'daily',
            time: '09:00',
          })
        }
      >
        Ativar Resumo Diário
      </button>
    </div>
  );
}
```

---

## 🎯 CASOS DE USO POR SISTEMA

### Finance Hub - Aprovação de Lançamento

```tsx
// Em Finance Hub
import { SystemNotifications } from '@/lib/notifications';

async function solicitarAprovacao(lancamentoId: string, aprovadorId: string, valor: number) {
  await SystemNotifications.financeApproval(aprovadorId, lancamentoId, valor);
}

// Resultado:
// ✅ Notificação in-app em tempo real
// ✅ Email com link de ação
// ✅ Push notification
// ✅ SMS se configurado (urgente)
```

### WMS - Estoque Baixo

```tsx
import { SystemNotifications } from '@/lib/notifications';

async function verificarEstoque() {
  const produtosBaixos = await buscarProdutosBaixos();
  
  for (const produto of produtosBaixos) {
    await SystemNotifications.wmsLowStock(
      gestorId,
      produto.id,
      produto.nome,
      produto.quantidade
    );
  }
}
```

### Compras - Status do Pedido

```tsx
import { NotificationHelpers } from '@/lib/notifications';

async function atualizarStatusPedido(pedidoId: string, userId: string, novoStatus: string) {
  if (novoStatus === 'aprovado') {
    await SystemNotifications.purchaseApproved(userId, pedidoId);
  } else if (novoStatus === 'rejeitado') {
    await NotificationHelpers.error(
      userId,
      'Pedido Rejeitado',
      `Seu pedido #${pedidoId} foi rejeitado`,
      'compras',
      `/compras/pedidos/${pedidoId}`
    );
  }
}
```

### SalesPro - Follow-up de Lead

```tsx
import { SystemNotifications, NotificationUtils } from '@/lib/notifications';

async function agendarFollowUp(leadId: string, vendedorId: string, diasAFrente: number) {
  const leadData = await buscarLead(leadId);
  
  // Agendar para daqui a X dias às 9h
  const scheduledDate = NotificationUtils.scheduleFor(diasAFrente, 9, 0);
  
  await NotificationHelpers.scheduled(
    vendedorId,
    'Follow-up Programado',
    `Fazer follow-up com ${leadData.nome}`,
    scheduledDate,
    'salespro'
  );
}
```

---

## ⚙️ CONFIGURAÇÃO AVANÇADA

### Customizar Templates de Email

```typescript
// Editar em: edge-functions/send-notification/index.ts
async function sendEmail(notification: any, prefs: any) {
  // Seu template HTML customizado
  const html = `
    <!DOCTYPE html>
    <html>
    <body style="background: #f0f0f0;">
      <div style="max-width: 600px; margin: 0 auto; background: white; padding: 40px;">
        <img src="https://yourdomain.com/logo.png" alt="Logo" style="width: 150px;">
        <h1 style="color: #333;">${notification.title}</h1>
        <p style="font-size: 16px; line-height: 1.6;">${notification.message}</p>
        ${notification.action_url ? `
          <a href="${notification.action_url}" 
             style="display: inline-block; padding: 15px 30px; 
                    background: #007bff; color: white; 
                    text-decoration: none; border-radius: 5px;">
            ${notification.action_label || 'Ver Detalhes'}
          </a>
        ` : ''}
      </div>
    </body>
    </html>
  `;
  
  // ... resto do código
}
```

### Webhooks - Integração Externa

```tsx
import { useWebhooks } from '@/hooks/useWebhooks';

function WebhooksPage() {
  const { createWebhook } = useWebhooks();

  const handleCreate = () => {
    createWebhook({
      name: 'Zapier Integration',
      url: 'https://hooks.zapier.com/hooks/catch/xxx/yyy/',
      events: ['notification.created', 'notification.read'],
      source_systems: ['finance', 'compras'],
      is_active: true,
    });
  };
}
```

### Agrupamento de Notificações

O sistema agrupa automaticamente notificações similares em uma janela de 5 minutos:

```tsx
// Exemplo: 10 pedidos aprovados em 2 minutos
// Resultado: 1 notificação "10 pedidos aprovados" em vez de 10 separadas

// Configurável em preferências do usuário:
updatePreferences({
  grouping_enabled: true,
  grouping_window_minutes: 5, // Agrupar em 5 minutos
});
```

---

## 🔒 SEGURANÇA E RLS

Todas as tabelas têm **Row Level Security (RLS)** habilitado:

```sql
-- Usuários veem apenas suas notificações
CREATE POLICY "Users view own notifications"
ON notifications FOR SELECT
USING (auth.uid() = user_id);

-- Usuários gerenciam apenas suas preferências
CREATE POLICY "Users manage own preferences"
ON notification_preferences FOR ALL
USING (auth.uid() = user_id);
```

---

## 📊 MONITORAMENTO E MÉTRICAS

### Ver Logs de Webhook

```tsx
import { useWebhookLogs } from '@/hooks/useWebhooks';

function WebhookLogsPage({ webhookId }: { webhookId: string }) {
  const { logs } = useWebhookLogs(webhookId);

  return (
    <div>
      {logs.map((log) => (
        <div key={log.id}>
          <p>Status: {log.success ? '✅' : '❌'}</p>
          <p>HTTP {log.status_code}</p>
          <p>Tempo: {log.response_time_ms}ms</p>
        </div>
      ))}
    </div>
  );
}
```

### Métricas Importantes

```sql
-- Taxa de leitura de notificações
SELECT 
  COUNT(CASE WHEN is_read THEN 1 END)::float / COUNT(*) * 100 as read_rate
FROM notifications
WHERE created_at > NOW() - INTERVAL '7 days';

-- Canais mais utilizados
SELECT 
  jsonb_array_elements_text(channels) as channel,
  COUNT(*) as total
FROM notifications
GROUP BY channel
ORDER BY total DESC;

-- Notificações por sistema
SELECT 
  source_system,
  COUNT(*) as total,
  COUNT(CASE WHEN NOT is_read THEN 1 END) as unread
FROM notifications
WHERE created_at > NOW() - INTERVAL '30 days'
GROUP BY source_system;
```

---

## 🐛 TROUBLESHOOTING

### Notificações não aparecem em tempo real

**Causa:** Realtime não configurado ou canal desconectado

**Solução:**
```tsx
// Verificar se realtime está habilitado
const { notifications } = useNotifications({
  realtime: true, // ✅ Deve estar true
});

// Verificar console do navegador para erros de conexão
```

### Email não enviado

**Causa:** RESEND_API_KEY não configurada

**Solução:**
```bash
# Verificar secrets
npx supabase secrets list

# Adicionar se faltando
npx supabase secrets set RESEND_API_KEY=re_xxxxx
```

### SMS/WhatsApp falha

**Causa:** Número não verificado no Twilio ou formato incorreto

**Solução:**
```tsx
// Formato correto do número
phone_number: "+5511999998888" // ✅ Com + e código do país
phone_number: "11999998888"    // ❌ Errado
```

---

## 📝 CHANGELOG

### v1.0.0 (2026-01-02)
- ✨ Sistema completo de notificações omnichannel
- ✨ 5 canais: In-App, Email, Push, SMS, WhatsApp
- ✨ Preferências granulares por usuário
- ✨ DND (Do Not Disturb)
- ✨ Digest diário/semanal
- ✨ Agrupamento inteligente
- ✨ Webhooks IN/OUT
- ✨ RLS e auditoria completa

---

## 🤝 SUPORTE

Para dúvidas ou problemas:

1. 📖 Leia esta documentação completa
2. 🔍 Verifique os exemplos de código
3. 🐛 Consulte a seção Troubleshooting
4. 💬 Entre em contato com a equipe de desenvolvimento

---

## 📄 LICENÇA

MIT License - Uso livre em todos os 16 sistemas empresariais

---

**Desenvolvido com ❤️ para máxima produtividade e engajamento**
