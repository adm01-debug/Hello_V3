# 📘 GUIA COMPLETO DE INSTALAÇÃO
## Sistema de Notificações - Passo a Passo Detalhado

---

## 🎯 VISÃO GERAL

Este guia o levará da configuração zero até um sistema de notificações completo funcionando em produção.

**Tempo Estimado:** 30-60 minutos  
**Dificuldade:** Intermediário  
**Pré-requisitos:**
- ✅ Conta Supabase (free tier suficiente)
- ✅ Conta Resend (para emails)
- ✅ Conta Twilio (para SMS/WhatsApp - opcional)
- ✅ Node.js 18+ instalado
- ✅ Git instalado

---

## 📦 FASE 1: SETUP DO SUPABASE (10 min)

### 1.1 Criar Projeto Supabase

```bash
# Se ainda não tiver Supabase CLI:
npm install -g supabase

# Inicializar projeto
supabase init

# Login (abrirá navegador)
supabase login

# Linkar com projeto remoto
supabase link --project-ref seu-project-ref
```

**💡 Dica:** Project ref está na URL do seu projeto: `https://app.supabase.com/project/SEU-PROJECT-REF`

### 1.2 Aplicar Migrations

```bash
# Copiar migrations
cp notification-system/migrations/*.sql supabase/migrations/

# Verificar migrations
supabase db diff

# Aplicar
supabase db push

# Verificar se aplicou
supabase db remote ls
```

**✅ Validação:**
```sql
-- Execute no SQL Editor do Supabase
SELECT COUNT(*) as total_tables
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'notifications',
    'notification_preferences',
    'notification_templates',
    'webhook_configs',
    'webhook_logs',
    'push_subscriptions'
  );
-- Deve retornar: total_tables = 6
```

---

## ⚡ FASE 2: EDGE FUNCTIONS (15 min)

### 2.1 Deploy send-notification

```bash
# Copiar edge function
cp -r notification-system/edge-functions/send-notification supabase/functions/

# Deploy (sem verificação JWT pois usa service_role)
supabase functions deploy send-notification --no-verify-jwt

# Testar
curl -X POST \
  https://SEU-PROJECT-REF.supabase.co/functions/v1/send-notification \
  -H "Authorization: Bearer SEU-ANON-KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "ALGUM-USER-UUID",
    "title": "Teste",
    "message": "Sistema funcionando!",
    "source_system": "test"
  }'
```

### 2.2 Deploy process-digest

```bash
cp -r notification-system/edge-functions/process-digest supabase/functions/
supabase functions deploy process-digest --no-verify-jwt
```

### 2.3 Deploy webhook-dispatcher

```bash
cp -r notification-system/edge-functions/webhook-dispatcher supabase/functions/
supabase functions deploy webhook-dispatcher --no-verify-jwt
```

**✅ Validação:**
```bash
# Listar functions deployadas
supabase functions list

# Deve mostrar:
# - send-notification
# - process-digest
# - webhook-dispatcher
```

---

## 🔐 FASE 3: CONFIGURAR SECRETS (5 min)

### 3.1 Resend (Email)

```bash
# Obter API Key: https://resend.com/api-keys
supabase secrets set RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxxx
```

### 3.2 Twilio (SMS + WhatsApp)

```bash
# Obter em: https://console.twilio.com/
supabase secrets set TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxx
supabase secrets set TWILIO_AUTH_TOKEN=your_auth_token_here
supabase secrets set TWILIO_PHONE_NUMBER=+15551234567

# WhatsApp (se usar)
supabase secrets set TWILIO_WHATSAPP_NUMBER=whatsapp:+14155238886
```

### 3.3 App URL

```bash
# URL da sua aplicação (para links em emails)
supabase secrets set APP_URL=https://app.seudominio.com
```

**✅ Validação:**
```bash
# Ver secrets configurados
supabase secrets list

# Deve mostrar (sem valores):
# - RESEND_API_KEY
# - TWILIO_ACCOUNT_SID
# - TWILIO_AUTH_TOKEN
# - TWILIO_PHONE_NUMBER
# - APP_URL
```

---

## 🎨 FASE 4: INTEGRAÇÃO FRONTEND (15 min)

### 4.1 Copiar Arquivos

```bash
# Hooks
cp -r notification-system/hooks/* seu-projeto/src/hooks/

# Componentes
cp -r notification-system/components/* seu-projeto/src/components/

# Lib
cp -r notification-system/lib/* seu-projeto/src/lib/
```

### 4.2 Instalar Dependências

```bash
cd seu-projeto

# Se não tiver shadcn/ui configurado
npx shadcn-ui@latest init

# Instalar componentes necessários
npx shadcn-ui@latest add button
npx shadcn-ui@latest add badge
npx shadcn-ui@latest add card
npx shadcn-ui@latest add popover
npx shadcn-ui@latest add scroll-area
npx shadcn-ui@latest add switch
npx shadcn-ui@latest add input
npx shadcn-ui@latest add label
npx shadcn-ui@latest add select
npx shadcn-ui@latest add slider
npx shadcn-ui@latest add separator
npx shadcn-ui@latest add dialog
npx shadcn-ui@latest add table
npx shadcn-ui@latest add checkbox
npx shadcn-ui@latest add textarea

# Outras dependências
npm install date-fns sonner
```

### 4.3 Adicionar NotificationCenter ao Layout

```tsx
// src/layouts/MainLayout.tsx (ou seu layout principal)
import { NotificationCenter } from '@/components/NotificationCenter';

export function MainLayout({ children }) {
  return (
    <div className="min-h-screen">
      <header className="border-b">
        <div className="container mx-auto flex items-center justify-between p-4">
          <h1>Seu App</h1>
          
          {/* Adicionar aqui */}
          <div className="flex items-center gap-4">
            <NotificationCenter />
            {/* ... outros itens do header ... */}
          </div>
        </div>
      </header>
      
      <main>{children}</main>
    </div>
  );
}
```

### 4.4 Criar Página de Preferências

```tsx
// src/pages/settings/notifications.tsx
import { NotificationPreferences } from '@/components/NotificationPreferences';

export default function NotificationsSettingsPage() {
  return (
    <div className="container mx-auto py-8">
      <NotificationPreferences />
    </div>
  );
}
```

### 4.5 Som de Notificação (Opcional)

```bash
# Baixar som (ou use seu próprio)
mkdir -p public/sounds
curl -o public/sounds/notification.mp3 \
  https://assets.mixkit.co/active_storage/sfx/2354/2354-preview.mp3
```

**✅ Validação:**
```bash
npm run dev

# Abrir navegador em http://localhost:3000
# Deve ver o ícone de sino no header
# Clicar deve abrir a central de notificações
```

---

## 🧪 FASE 5: TESTAR O SISTEMA (10 min)

### 5.1 Teste Manual

```tsx
// Criar uma página de teste: src/pages/test-notifications.tsx
import { NotificationHelpers } from '@/lib/notifications';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

export default function TestNotificationsPage() {
  const handleTest = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      alert('Faça login primeiro');
      return;
    }

    // Teste 1: Notificação simples
    await NotificationHelpers.success(
      user.id,
      'Teste de Notificação',
      'Sistema funcionando perfeitamente!'
    );

    // Teste 2: Notificação urgente
    await NotificationHelpers.urgent(
      user.id,
      'Teste Urgente',
      'Esta é uma notificação de alta prioridade',
      'test',
      '/test'
    );

    // Teste 3: Com email
    await NotificationHelpers.approval(
      user.id,
      'Teste de Aprovação',
      '/test'
    );
  };

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-2xl font-bold mb-4">Teste de Notificações</h1>
      <Button onClick={handleTest}>Enviar Notificações de Teste</Button>
    </div>
  );
}
```

### 5.2 Checklist de Validação

- [ ] Clicar em "Enviar Notificações de Teste"
- [ ] Badge do sino deve atualizar (3 não lidas)
- [ ] Abrir central de notificações
- [ ] Ver 3 notificações
- [ ] Marcar uma como lida
- [ ] Badge deve atualizar (2 não lidas)
- [ ] Verificar email (se configurou Resend)
- [ ] Som deve tocar (se configurou)

### 5.3 Teste de Preferências

1. Acessar `/settings/notifications`
2. Desabilitar email
3. Enviar nova notificação de teste
4. Verificar que email NÃO foi enviado
5. Reabilitar email

### 5.4 Teste de Digest

```sql
-- No SQL Editor do Supabase
-- Atualizar suas preferências para testar digest
UPDATE notification_preferences
SET 
  digest_enabled = true,
  digest_frequency = 'daily',
  digest_time = '09:00'
WHERE user_id = 'SEU-USER-UUID';

-- Executar digest manualmente
SELECT * FROM send_notification_digest();
```

---

## 🔄 FASE 6: AUTOMAÇÃO (5 min)

### 6.1 Agendar Digest Diário

```sql
-- No SQL Editor do Supabase
-- Instalar pg_cron
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Agendar digest para 9h todos os dias
SELECT cron.schedule(
  'process-daily-digest',
  '0 9 * * *',
  $$
  SELECT net.http_post(
    url := 'https://SEU-PROJECT-REF.supabase.co/functions/v1/process-digest',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer SEU-SERVICE-ROLE-KEY"}'::jsonb
  );
  $$
);

-- Verificar agendamento
SELECT * FROM cron.job;
```

### 6.2 Trigger para Webhooks

```sql
-- Criar trigger para disparar webhooks quando notificação é criada
CREATE OR REPLACE FUNCTION trigger_webhook_on_notification()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM net.http_post(
    url := 'https://SEU-PROJECT-REF.supabase.co/functions/v1/webhook-dispatcher',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := json_build_object(
      'notification_id', NEW.id,
      'event_type', 'notification.created'
    )::jsonb
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_notification_created
AFTER INSERT ON notifications
FOR EACH ROW
EXECUTE FUNCTION trigger_webhook_on_notification();
```

---

## 📊 FASE 7: MONITORAMENTO (5 min)

### 7.1 Dashboard Básico

```sql
-- Criar view para métricas
CREATE OR REPLACE VIEW notification_metrics AS
SELECT
  DATE_TRUNC('day', created_at) as day,
  COUNT(*) as total,
  COUNT(CASE WHEN is_read THEN 1 END) as read,
  COUNT(CASE WHEN NOT is_read THEN 1 END) as unread,
  COUNT(CASE WHEN priority = 3 THEN 1 END) as urgent,
  jsonb_array_elements_text(channels) as channel
FROM notifications
WHERE created_at > NOW() - INTERVAL '30 days'
GROUP BY day, channel
ORDER BY day DESC;

-- Consultar
SELECT * FROM notification_metrics
WHERE day = CURRENT_DATE;
```

### 7.2 Alertas

```sql
-- Alerta se taxa de falha > 10%
CREATE OR REPLACE FUNCTION check_notification_health()
RETURNS TABLE (
  alert_type TEXT,
  value NUMERIC,
  threshold NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    'high_failure_rate'::TEXT,
    (COUNT(CASE WHEN delivery_status->>'email' = 'failed' THEN 1 END)::NUMERIC / COUNT(*) * 100),
    10.0
  FROM notifications
  WHERE created_at > NOW() - INTERVAL '24 hours'
  HAVING (COUNT(CASE WHEN delivery_status->>'email' = 'failed' THEN 1 END)::NUMERIC / COUNT(*) * 100) > 10;
END;
$$ LANGUAGE plpgsql;
```

---

## 🚀 PRÓXIMOS PASSOS

### Integração em Sistemas Específicos

Agora que o sistema base está funcionando, integre em cada sistema:

#### Finance Hub
```tsx
// Em src/pages/finance/lancamentos/[id].tsx
import { SystemNotifications } from '@/lib/notifications';

async function handleSolicitarAprovacao() {
  await SystemNotifications.financeApproval(
    aprovadorId,
    lancamentoId,
    valor
  );
}
```

#### WMS
```tsx
// Em src/services/estoque.ts
import { SystemNotifications } from '@/lib/notifications';

async function verificarEstoqueBaixo() {
  const produtos = await buscarProdutosBaixos();
  
  for (const produto of produtos) {
    await SystemNotifications.wmsLowStock(
      gestorId,
      produto.id,
      produto.nome,
      produto.quantidade
    );
  }
}
```

### Features Avançadas

1. **Push Notifications Web**
   - Implementar service worker
   - Solicitar permissão do usuário
   - Integrar com web-push

2. **Analytics**
   - Dashboard de métricas
   - Taxa de abertura por canal
   - Tempo médio de resposta

3. **A/B Testing**
   - Testar templates diferentes
   - Otimizar horários de envio

---

## ❓ TROUBLESHOOTING

### Problema: Notificações não aparecem em tempo real

**Solução:**
```tsx
// Verificar se realtime está habilitado
const { notifications } = useNotifications({
  realtime: true // ✅ Deve estar true
});
```

### Problema: Email não enviado

**Solução:**
```bash
# Verificar secrets
supabase secrets list

# Ver logs da edge function
supabase functions logs send-notification

# Testar Resend diretamente
curl https://api.resend.com/emails \
  -H "Authorization: Bearer re_your_key" \
  -H "Content-Type: application/json" \
  -d '{
    "from": "test@yourdomain.com",
    "to": "your@email.com",
    "subject": "Test",
    "html": "<p>Test</p>"
  }'
```

### Problema: SMS não enviado

**Solução:**
```bash
# Verificar se número está no formato correto
# Formato: +55 11 99999-9999 (com + e código do país)

# Testar Twilio diretamente
curl -X POST https://api.twilio.com/2010-04-01/Accounts/ACxxx/Messages.json \
  --data-urlencode "To=+5511999999999" \
  --data-urlencode "From=+15551234567" \
  --data-urlencode "Body=Test" \
  -u ACxxx:your_auth_token
```

---

## ✅ CHECKLIST FINAL

Antes de ir para produção:

- [ ] Todas as migrations aplicadas
- [ ] 3 Edge Functions deployadas
- [ ] Secrets configurados
- [ ] NotificationCenter no layout
- [ ] Página de preferências criada
- [ ] Testes manuais passando
- [ ] Digest agendado (pg_cron)
- [ ] Webhooks trigger criado
- [ ] Monitoramento configurado
- [ ] Documentação revisada
- [ ] Treinamento da equipe feito

---

**🎉 PARABÉNS!** Sistema de notificações instalado e funcionando!

**Tempo Total:** ~60 minutos  
**Próximo Sistema:** Replicar para outros 15 sistemas (2-3h cada)

---

**Dúvidas?** Consulte o README.md principal ou a documentação de troubleshooting.
