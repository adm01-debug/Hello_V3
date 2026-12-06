# 🔍 ANÁLISE MOCK→PRODUÇÃO - SISTEMA DE NOTIFICAÇÕES
## Parte 1: Edge Function send-notification

**Data:** 02/01/2026  
**Sistema:** Sistema Unificado de Notificações  
**Arquivo Analisado:** `edge-functions/send-notification/index.ts`  
**Status Atual:** 85% Produção-Ready ⚠️

---

## 📸 SNAPSHOT DO ARQUIVO

**Propósito:** Envio omnichannel de notificações (in-app, email, push, sms, whatsapp)  
**Tecnologia:** Deno Edge Function (Supabase)  
**Linhas de Código:** 329  
**Dependências Externas:**
- Resend API (email)
- Twilio API (sms + whatsapp)
- Web Push API (não implementado)

---

## 🟡 MOCKS E PLACEHOLDERS IDENTIFICADOS

### ❌ CRÍTICO - BLOQUEIA PRODUÇÃO

| # | Linha | Problema | Impacto | Prioridade |
|---|-------|----------|---------|------------|
| 1 | 220 | `from: 'Notificações <noreply@yourdomain.com>'` | Email aparece como "yourdomain.com" | 🔴 P0 |
| 2 | 258-262 | `sendPush()` implementado apenas com `console.log` | Push notifications NÃO funcionam (crítico Finance Hub) | 🔴 P0 |
| 3 | 221 | Fallback `notification.user_email` inexistente | Pode quebrar envio de email | 🔴 P0 |

### ⚠️ IMPORTANTE - PRECISA CORREÇÃO

| # | Linha | Problema | Impacto | Prioridade |
|---|-------|----------|---------|------------|
| 4 | 66 | Horário DND hardcoded `8:00` | Usuário não pode personalizar | 🟡 P1 |
| 5 | 209-256 | Template HTML sem sanitização | Risco XSS se `title` ou `message` tiverem HTML | 🟡 P1 |
| 6 | Geral | Sem validação de formato email/telefone | Pode enviar para destinos inválidos | 🟡 P1 |
| 7 | Geral | Sem timeout nas chamadas HTTP | Função pode travar indefinidamente | 🟡 P1 |
| 8 | Geral | Sem retry com exponential backoff | Falha temporária = perda de notificação | 🟡 P1 |

### 📝 MELHORIAS DESEJÁVEIS

| # | Problema | Impacto | Prioridade |
|----|----------|---------|------------|
| 9 | Sem rate limiting | Pode ser abusado | 🟢 P2 |
| 10 | Logs não estruturados | Dificulta debugging | 🟢 P2 |
| 11 | Métricas não coletadas | Sem visibilidade de falhas | 🟢 P2 |

---

## ✅ CORREÇÕES NECESSÁRIAS

### 🔴 P0 - CRÍTICO (Deploy Bloqueado)

#### 1. Configurar Domínio Real de Email

**Problema:**
```typescript
// ❌ MOCK
from: 'Notificações <noreply@yourdomain.com>'
```

**Solução:**
```typescript
// ✅ PRODUÇÃO
const FROM_EMAIL = Deno.env.get('FROM_EMAIL') || 'Notificações <noreply@promobrindes.com.br>';

// No .env
FROM_EMAIL=Notificações <noreply@promobrindes.com.br>
```

**Checklist:**
- [ ] Adicionar variável `FROM_EMAIL` no `.env`
- [ ] Configurar domínio no Resend (adicionar DNS records)
- [ ] Verificar domínio no dashboard Resend
- [ ] Testar envio de email

---

#### 2. Implementar Push Notifications Real

**Problema:**
```typescript
// ❌ MOCK
async function sendPush(notification: any, prefs: any) {
  console.log('Push enviado:', notification.id);
  // TODO: Implementar com web-push library
}
```

**Impacto:** Finance Hub DEPENDE de push para aprovações urgentes!

**Solução Completa:**
```typescript
// ✅ PRODUÇÃO
import webpush from 'npm:web-push@3.6.6';

// Configurar VAPID keys (fazer uma vez)
const VAPID_PUBLIC_KEY = Deno.env.get('VAPID_PUBLIC_KEY');
const VAPID_PRIVATE_KEY = Deno.env.get('VAPID_PRIVATE_KEY');
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') || 'mailto:admin@promobrindes.com.br';

if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(
    VAPID_SUBJECT,
    VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY
  );
}

async function sendPush(notification: any, prefs: any) {
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    console.warn('VAPID keys não configuradas. Push desabilitado.');
    return;
  }

  // Buscar subscriptions ativas do usuário
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  const { data: subscriptions } = await supabase
    .from('push_subscriptions')
    .select('*')
    .eq('user_id', notification.user_id)
    .eq('is_active', true);

  if (!subscriptions || subscriptions.length === 0) {
    throw new Error('Nenhuma subscription ativa para push');
  }

  // Payload do push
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

  // Enviar para todas as subscriptions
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
            TTL: 24 * 60 * 60, // 24 horas
          }
        );

        // Atualizar last_used_at
        await supabase
          .from('push_subscriptions')
          .update({ last_used_at: new Date().toISOString() })
          .eq('id', sub.id);

      } catch (error: any) {
        // Se 410 Gone = subscription expirou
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

  console.log(`Push enviado: ${successful} sucesso, ${failed} falhas`);

  if (successful === 0) {
    throw new Error('Todas as subscriptions falharam');
  }
}
```

**Checklist:**
- [ ] Gerar VAPID keys: `npx web-push generate-vapid-keys`
- [ ] Adicionar keys no secrets: `supabase secrets set VAPID_PUBLIC_KEY=...`
- [ ] Adicionar keys no secrets: `supabase secrets set VAPID_PRIVATE_KEY=...`
- [ ] Criar service worker no frontend (ver próxima seção)
- [ ] Testar push em navegador
- [ ] Testar push em mobile (PWA)

---

#### 3. Buscar Email do Usuário Corretamente

**Problema:**
```typescript
// ❌ MOCK - campo user_email não existe na notification
to: prefs?.email || notification.user_email
```

**Solução:**
```typescript
// ✅ PRODUÇÃO
async function sendEmail(notification: any, prefs: any) {
  const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
  if (!RESEND_API_KEY) throw new Error('RESEND_API_KEY não configurada');

  // Buscar email do usuário via Supabase Auth
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  const { data: user } = await supabase.auth.admin.getUserById(notification.user_id);
  
  if (!user?.user?.email) {
    throw new Error('Email do usuário não encontrado');
  }

  const toEmail = user.user.email;

  // Validar formato de email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(toEmail)) {
    throw new Error(`Email inválido: ${toEmail}`);
  }

  // ... resto do código de envio
}
```

**Checklist:**
- [ ] Remover referência a `notification.user_email`
- [ ] Sempre buscar via `supabase.auth.admin.getUserById()`
- [ ] Adicionar validação de formato
- [ ] Testar com usuários sem email

---

### 🟡 P1 - IMPORTANTE (Deploy Permitido, mas Ajustar Logo)

#### 4. Tornar Horário DND Configurável

**Problema:**
```typescript
// ❌ HARDCODED
nextTime.setHours(8, 0, 0, 0); // Próximo dia às 8h
```

**Solução:**
```typescript
// ✅ CONFIGURÁVEL
const nextMorningHour = parseInt(Deno.env.get('DND_NEXT_MORNING_HOUR') || '8');
const nextMorningMinute = parseInt(Deno.env.get('DND_NEXT_MORNING_MINUTE') || '0');

nextTime.setHours(nextMorningHour, nextMorningMinute, 0, 0);
```

**Checklist:**
- [ ] Adicionar variáveis no `.env`
- [ ] Documentar no README
- [ ] Permitir override por preferência do usuário (futuro)

---

#### 5. Sanitizar HTML no Template de Email

**Problema:**
```typescript
// ❌ XSS se title/message contiverem HTML malicioso
<h2>${notification.title}</h2>
<p>${notification.message}</p>
```

**Solução:**
```typescript
// ✅ SANITIZADO
function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// No template
<h2>${escapeHtml(notification.title)}</h2>
<p>${escapeHtml(notification.message)}</p>
```

**Checklist:**
- [ ] Criar função `escapeHtml()`
- [ ] Aplicar em todos os campos dinâmicos
- [ ] Testar com payload malicioso

---

#### 6. Validar Formato de Telefone

**Problema:**
```typescript
// ❌ Sem validação
To: prefs.phone_number
```

**Solução:**
```typescript
// ✅ VALIDADO
function validatePhoneNumber(phone: string): boolean {
  // Formato internacional: +55 11 99999-9999
  const phoneRegex = /^\+\d{1,3}\s?\d{2,3}\s?\d{4,5}-?\d{4}$/;
  return phoneRegex.test(phone);
}

async function sendSMS(notification: any, prefs: any) {
  if (!prefs?.phone_number) {
    throw new Error('Número não configurado');
  }

  if (!validatePhoneNumber(prefs.phone_number)) {
    throw new Error(`Telefone inválido: ${prefs.phone_number}`);
  }

  // ... resto do código
}
```

**Checklist:**
- [ ] Criar função `validatePhoneNumber()`
- [ ] Aplicar em SMS e WhatsApp
- [ ] Documentar formato esperado

---

#### 7. Adicionar Timeout nas Chamadas HTTP

**Problema:**
```typescript
// ❌ Sem timeout - pode travar
const res = await fetch('https://api.resend.com/emails', { ... });
```

**Solução:**
```typescript
// ✅ COM TIMEOUT
async function fetchWithTimeout(url: string, options: any, timeoutMs = 30000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(timeout);
  }
}

// Usar em todos os fetch()
const res = await fetchWithTimeout('https://api.resend.com/emails', {
  method: 'POST',
  headers: { ... },
  body: ...
}, 30000); // 30 segundos
```

**Checklist:**
- [ ] Criar função `fetchWithTimeout()`
- [ ] Aplicar em Resend, Twilio
- [ ] Configurar timeout via env

---

#### 8. Implementar Retry com Exponential Backoff

**Problema:**
```typescript
// ❌ Uma falha = notificação perdida
await sendEmail(notification, prefs);
```

**Solução:**
```typescript
// ✅ RETRY AUTOMÁTICO
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  initialDelay = 1000
): Promise<T> {
  let lastError: Error;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      
      // Não retry em erros 4xx (exceto 429)
      if (error.statusCode && error.statusCode >= 400 && error.statusCode < 500 && error.statusCode !== 429) {
        throw error;
      }

      if (attempt < maxRetries) {
        const delay = initialDelay * Math.pow(2, attempt - 1);
        console.log(`Tentativa ${attempt} falhou. Retry em ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError!;
}

// Usar nos envios
case 'email':
  await retryWithBackoff(() => sendEmail(notification, prefs));
  deliveryStatus.email = 'sent';
  break;
```

**Checklist:**
- [ ] Criar função `retryWithBackoff()`
- [ ] Aplicar em email, sms, whatsapp, push
- [ ] Configurar max retries via env
- [ ] Logar todas as tentativas

---

## 📊 RESUMO DE IMPACTO

### Antes das Correções:
- ❌ Push notifications NÃO funcionam (Finance Hub bloqueado)
- ❌ Email aparece como "yourdomain.com"
- ⚠️ Sem retry = notificações perdidas em falhas temporárias
- ⚠️ Sem timeout = função pode travar

### Depois das Correções:
- ✅ Push funcionando 100%
- ✅ Email com domínio correto
- ✅ Retry automático em falhas
- ✅ Timeout em todas chamadas
- ✅ Validações de segurança
- ✅ Pronto para produção!

---

## 🚀 PRÓXIMA AÇÃO

**CRIAR ARQUIVO CORRIGIDO:**
`send-notification-PRODUCTION.ts` com TODAS as correções aplicadas!

---

**Continua na Parte 2...**
