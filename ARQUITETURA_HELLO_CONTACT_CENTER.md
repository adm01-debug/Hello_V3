# 📐 DOCUMENTAÇÃO DE ARQUITETURA - PROJETO HELLO
## Sistema de Gerenciamento de Contact Center / Call Center

**Repositório:** https://github.com/adm01-debug/hello  
**Criado em:** 23/12/2025  
**Status:** Privado  
**Linguagem Principal:** TypeScript  

---

## 📋 ÍNDICE

1. [Visão Geral](#1-visão-geral)
2. [Arquitetura em Camadas](#2-arquitetura-em-camadas)
3. [Stack Tecnológica](#3-stack-tecnológica)
4. [Modelo de Dados (Database Schema)](#4-modelo-de-dados-database-schema)
5. [Componentes da Aplicação](#5-componentes-da-aplicação)
6. [Integrações Externas](#6-integrações-externas)
7. [Edge Functions (Backend Serverless)](#7-edge-functions-backend-serverless)
8. [Hooks Customizados (Lógica de Negócio)](#8-hooks-customizados-lógica-de-negócio)
9. [Fluxo de Dados](#9-fluxo-de-dados)
10. [Processos de Negócio](#10-processos-de-negócio)
11. [Segurança e Autenticação](#11-segurança-e-autenticação)
12. [Performance e Otimizações](#12-performance-e-otimizações)
13. [Roadmap e Próximos Passos](#13-roadmap-e-próximos-passos)

---

## 1. VISÃO GERAL

### 1.1. Objetivo do Sistema

**HELLO** é um **sistema completo de gerenciamento de contact center** que integra:

- ✅ Gestão de chamadas telefônicas (inbound/outbound)
- ✅ Análise em tempo real com IA (sentimento, urgência, emoção)
- ✅ Gravação e transcrição de conversas
- ✅ Dashboard executivo e analytics
- ✅ Integração com CRM (Bitrix24)
- ✅ Assistente de voz com IA (ElevenLabs)
- ✅ Sistema de alertas e notificações
- ✅ Gestão de contatos e leads
- ✅ Métricas de performance de agentes

### 1.2. Casos de Uso Principais

1. **Atendimento ao Cliente**
   - Receber chamadas inbound
   - Realizar chamadas outbound
   - Registrar interações no CRM

2. **Supervisão e Gestão**
   - Monitorar chamadas em tempo real
   - Acompanhar performance de agentes
   - Gerar relatórios e dashboards

3. **Análise e Inteligência**
   - Análise de sentimento durante chamadas
   - Detecção de riscos e urgências
   - Sugestões automáticas para agentes
   - Sumários automáticos de conversas

4. **Qualidade e Compliance**
   - Gravação de todas as chamadas
   - Transcrição automática
   - Alertas de qualidade e hold time

---

## 2. ARQUITETURA EM CAMADAS

```
┌─────────────────────────────────────────────────────────────┐
│                    CAMADA DE APRESENTAÇÃO                    │
│  (React + TypeScript + Tailwind CSS + shadcn/ui)           │
│                                                              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │Dashboard │  │Chamadas  │  │Contatos  │  │Analytics │   │
│  │Executive │  │& Gravação│  │& Leads   │  │& Reports │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
└─────────────────────────────────────────────────────────────┘
                           ↕ React Query
┌─────────────────────────────────────────────────────────────┐
│                  CAMADA DE LÓGICA DE NEGÓCIO                │
│              (Custom Hooks + State Management)              │
│                                                              │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐           │
│  │useCallSess │  │useBitrix   │  │useVoice    │           │
│  │useCallRec  │  │useContacts │  │useAlerts   │           │
│  │useMultiCh  │  │useAgentSts │  │useHoldRem  │           │
│  └────────────┘  └────────────┘  └────────────┘           │
└─────────────────────────────────────────────────────────────┘
                           ↕ Supabase Client
┌─────────────────────────────────────────────────────────────┐
│                  CAMADA DE BACKEND SERVERLESS               │
│                    (Supabase Edge Functions)                │
│                                                              │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐           │
│  │analyze-call│  │bitrix-api  │  │voice-cmd   │           │
│  │transcribe  │  │sentiment   │  │wavoip-call │           │
│  │elevenlabs  │  │check-alert │  │realtime    │           │
│  └────────────┘  └────────────┘  └────────────┘           │
└─────────────────────────────────────────────────────────────┘
                           ↕ PostgreSQL
┌─────────────────────────────────────────────────────────────┐
│                    CAMADA DE PERSISTÊNCIA                    │
│                  (Supabase PostgreSQL Database)             │
│                                                              │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐           │
│  │call_sessions│ │call_trans  │  │call_analyses│          │
│  │agents      │  │contacts    │  │call_alerts │           │
│  │recordings  │  │summaries   │  │agent_goals │           │
│  └────────────┘  └────────────┘  └────────────┘           │
└─────────────────────────────────────────────────────────────┘
                           ↕ APIs
┌─────────────────────────────────────────────────────────────┐
│                   CAMADA DE INTEGRAÇÕES                      │
│                                                              │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐           │
│  │Bitrix24 API│  │ElevenLabs  │  │Wavoip API  │           │
│  │(CRM/Phone) │  │(Voice AI)  │  │(Telephony) │           │
│  └────────────┘  └────────────┘  └────────────┘           │
└─────────────────────────────────────────────────────────────┘
```

### 2.1. Descrição das Camadas

**Camada 1 - Apresentação (Frontend)**
- Framework: React 18 + TypeScript
- Roteamento: React Router v6
- UI: shadcn/ui (Radix UI primitives)
- Estilo: Tailwind CSS
- Notificações: Sonner + Toaster

**Camada 2 - Lógica de Negócio**
- State Management: React Query (TanStack)
- Custom Hooks para cada módulo
- Validação: Zod + React Hook Form

**Camada 3 - Backend Serverless**
- Supabase Edge Functions (Deno runtime)
- Análise de IA (OpenAI/Anthropic)
- Processamento de áudio e transcrição

**Camada 4 - Persistência**
- PostgreSQL (via Supabase)
- Row Level Security (RLS)
- Realtime subscriptions

**Camada 5 - Integrações**
- Bitrix24 (CRM + Telefonia)
- ElevenLabs (IA de Voz)
- Wavoip (Telefonia VoIP)

---

## 3. STACK TECNOLÓGICA

### 3.1. Frontend

| Tecnologia | Versão | Uso |
|-----------|--------|-----|
| **React** | 18.3.x | Framework UI |
| **TypeScript** | 5.x | Linguagem |
| **Vite** | 6.x | Build tool + Dev server |
| **Tailwind CSS** | 3.x | Estilização |
| **shadcn/ui** | Latest | Componentes UI |
| **React Router** | 6.x | Roteamento SPA |
| **React Query** | 5.x | Server state management |
| **React Hook Form** | 7.x | Formulários |
| **Zod** | 3.x | Validação de schemas |

### 3.2. Backend & Database

| Tecnologia | Versão | Uso |
|-----------|--------|-----|
| **Supabase** | Latest | BaaS (Database + Auth + Functions) |
| **PostgreSQL** | 14.1 | Banco de dados relacional |
| **Edge Functions** | Deno | Serverless backend |

### 3.3. Integrações

| Serviço | Uso |
|---------|-----|
| **Bitrix24 API** | CRM, Contatos, Deals, Telefonia |
| **ElevenLabs** | Síntese de voz + IA conversacional |
| **Wavoip** | Chamadas telefônicas VoIP |
| **OpenAI / Anthropic** | Análise de sentimento e IA |

### 3.4. Bibliotecas de UI (Radix UI)

- `@radix-ui/react-accordion`
- `@radix-ui/react-alert-dialog`
- `@radix-ui/react-avatar`
- `@radix-ui/react-checkbox`
- `@radix-ui/react-dialog`
- `@radix-ui/react-dropdown-menu`
- `@radix-ui/react-label`
- `@radix-ui/react-select`
- `@radix-ui/react-tabs`
- ... (total: 20+ componentes)

---

## 4. MODELO DE DADOS (DATABASE SCHEMA)

### 4.1. Diagrama Entidade-Relacionamento (Textual)

```
┌──────────────────┐
│  call_sessions   │◄────┐
├──────────────────┤     │
│ id (PK)          │     │
│ caller_name      │     │
│ caller_phone     │     │
│ agent_name       │     │
│ started_at       │     │
│ ended_at         │     │
│ duration_seconds │     │
│ status           │     │
└──────────────────┘     │
         ▲               │
         │ 1             │
         │               │
         │ N             │
┌────────┴─────────┐     │
│call_transcriptions│    │
├──────────────────┤     │
│ id (PK)          │     │
│ call_session_id  │─────┘
│ speaker          │
│ text             │
│ start_time       │
│ end_time         │
└──────────────────┘

         ▲
         │ 1
         │
         │ N
┌────────┴─────────┐
│  call_analyses   │
├──────────────────┤
│ id (PK)          │
│ call_session_id  │─────┐
│ sentiment        │     │
│ urgency          │     │
│ emotion          │     │
│ suggestion       │     │
│ risk_alert       │     │
│ message_analyzed │     │
│ speaker_role     │     │
└──────────────────┘     │
                         │
┌────────────────────────┘
│
│
┌────────┴─────────┐
│  call_summaries  │
├──────────────────┤
│ id (PK)          │
│ call_session_id  │
│ summary          │
│ main_topics[]    │
│ overall_sentiment│
│ cust_satisfaction│
│ agent_perf_score │
│ next_steps[]     │
└──────────────────┘

┌──────────────────┐       ┌──────────────────┐
│     agents       │       │   call_alerts    │
├──────────────────┤       ├──────────────────┤
│ id (PK)          │       │ id (PK)          │
│ name             │       │ call_session_id  │
│ extension        │       │ alert_type       │
│ status           │       │ severity         │
│ department       │       │ title            │
│ email            │       │ message          │
│ avatar_url       │       │ is_read          │
└──────────────────┘       └──────────────────┘

┌──────────────────┐       ┌──────────────────┐
│   agent_goals    │       │    contacts      │
├──────────────────┤       ├──────────────────┤
│ id (PK)          │       │ id (PK)          │
│ agent_name       │       │ name             │
│ calls_target     │       │ phone            │
│ performance_tgt  │       │ email            │
│ satisfaction_tgt │       │ company          │
└──────────────────┘       │ last_contact     │
                           │ contact_count    │
                           │ tags[]           │
                           │ bitrix_id        │
                           └──────────────────┘

┌──────────────────┐       ┌──────────────────┐
│   call_recordings│       │  hold_alerts     │
├──────────────────┤       ├──────────────────┤
│ id (PK)          │       │ id (PK)          │
│ call_session_id  │       │ call_session_id  │
│ audio_url        │       │ hold_duration    │
│ duration         │       │ threshold        │
│ file_size        │       │ alert_sent       │
│ transcription_id │       │ resolved         │
└──────────────────┘       └──────────────────┘
```

### 4.2. Tabelas Principais

#### **call_sessions** (Sessões de Chamadas)
Armazena informações sobre cada chamada realizada.

```sql
CREATE TABLE public.call_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  caller_name TEXT,
  caller_phone TEXT,
  agent_name TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ,
  duration_seconds INTEGER,
  status TEXT DEFAULT 'active', -- active, completed, missed, abandoned
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

**Status possíveis:**
- `active`: Chamada em andamento
- `completed`: Chamada finalizada com sucesso
- `missed`: Chamada perdida
- `abandoned`: Cliente desligou antes de atender

#### **call_transcriptions** (Transcrições)
Armazena segmentos de transcrição da conversa.

```sql
CREATE TABLE public.call_transcriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  call_session_id UUID REFERENCES public.call_sessions(id) ON DELETE CASCADE NOT NULL,
  speaker TEXT NOT NULL, -- 'agent' ou 'customer'
  text TEXT NOT NULL,
  start_time NUMERIC,
  end_time NUMERIC,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### **call_analyses** (Análises de IA)
Análises em tempo real durante a chamada.

```sql
CREATE TABLE public.call_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  call_session_id UUID REFERENCES public.call_sessions(id) ON DELETE CASCADE NOT NULL,
  sentiment TEXT, -- positive, neutral, negative
  urgency TEXT, -- low, medium, high, critical
  emotion TEXT, -- happy, frustrated, angry, neutral, confused
  suggestion TEXT, -- Sugestão para o agente
  risk_alert TEXT, -- Alerta de risco (cancelamento, reclamação, etc)
  message_analyzed TEXT,
  speaker_role TEXT, -- agent ou customer
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### **call_summaries** (Sumários)
Resumo final gerado após a chamada.

```sql
CREATE TABLE public.call_summaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  call_session_id UUID REFERENCES public.call_sessions(id) ON DELETE CASCADE NOT NULL,
  summary TEXT,
  main_topics TEXT[],
  overall_sentiment TEXT,
  customer_satisfaction INTEGER, -- 1-10
  agent_performance_score INTEGER, -- 1-10
  next_steps TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### **agents** (Agentes/Operadores)
Cadastro de agentes do contact center.

```sql
CREATE TABLE public.agents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  extension TEXT NOT NULL,
  status TEXT DEFAULT 'offline', -- online, busy, offline, away
  department TEXT,
  email TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### **contacts** (Contatos)
Cadastro de clientes/leads.

```sql
CREATE TABLE public.contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  company TEXT,
  last_contact TIMESTAMPTZ,
  contact_count INTEGER DEFAULT 0,
  tags TEXT[],
  bitrix_id TEXT, -- ID no Bitrix24 CRM
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### **call_alerts** (Alertas)
Sistema de notificações e alertas.

```sql
CREATE TABLE public.call_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  call_session_id UUID REFERENCES public.call_sessions(id) NOT NULL,
  alert_type TEXT NOT NULL, -- hold_time, sentiment, quality, etc
  severity TEXT DEFAULT 'low', -- low, medium, high, critical
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### 4.3. Índices para Performance

```sql
-- Índices nas chaves estrangeiras
CREATE INDEX idx_transcriptions_session ON public.call_transcriptions(call_session_id);
CREATE INDEX idx_analyses_session ON public.call_analyses(call_session_id);
CREATE INDEX idx_summaries_session ON public.call_summaries(call_session_id);
CREATE INDEX idx_alerts_session ON public.call_alerts(call_session_id);

-- Índices para queries comuns
CREATE INDEX idx_sessions_started_at ON public.call_sessions(started_at DESC);
CREATE INDEX idx_sessions_agent ON public.call_sessions(agent_name);
CREATE INDEX idx_sessions_status ON public.call_sessions(status);
CREATE INDEX idx_contacts_phone ON public.contacts(phone);
CREATE INDEX idx_alerts_unread ON public.call_alerts(is_read) WHERE is_read = false;
```

### 4.4. Row Level Security (RLS)

```sql
-- Ativar RLS em todas as tabelas
ALTER TABLE public.call_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_transcriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_alerts ENABLE ROW LEVEL SECURITY;

-- Política de acesso público (para demo/desenvolvimento)
-- NOTA: Em produção, implementar autenticação adequada
CREATE POLICY "Allow all access" ON public.call_sessions FOR ALL USING (true) WITH CHECK (true);
-- ... (repetir para todas as tabelas)
```

---

## 5. COMPONENTES DA APLICAÇÃO

### 5.1. Estrutura de Pastas Frontend

```
src/
├── components/               # Componentes reutilizáveis
│   ├── ai/                  # Componentes de IA
│   ├── alerts/              # Sistema de alertas
│   ├── calls/               # Componentes de chamadas
│   ├── contacts/            # Gestão de contatos
│   ├── dashboard/           # Widgets de dashboard
│   ├── layout/              # Layout e navegação
│   ├── notifications/       # Notificações
│   ├── ui/                  # Componentes base (shadcn/ui)
│   ├── NavLink.tsx          # Link de navegação
│   ├── VoiceCommandButton.tsx
│   └── VoiceCommandPanel.tsx
│
├── pages/                   # Páginas/Rotas (18 páginas)
│   ├── Index.tsx            # Dashboard principal
│   ├── Calls.tsx            # Gestão de chamadas
│   ├── Contacts.tsx         # Gestão de contatos
│   ├── ContactInsights.tsx  # Insights de contatos
│   ├── History.tsx          # Histórico geral
│   ├── CallHistory.tsx      # Histórico de chamadas
│   ├── CallAnalytics.tsx    # Analytics de chamadas
│   ├── Alerts.tsx           # Central de alertas
│   ├── AgentRanking.tsx     # Ranking de agentes
│   ├── ExecutiveDashboard.tsx # Dashboard C-Level
│   ├── AIAssistant.tsx      # Assistente de IA
│   ├── Voice.tsx            # Interface de voz
│   ├── Reports.tsx          # Relatórios
│   ├── Recordings.tsx       # Gravações
│   ├── HoldMetrics.tsx      # Métricas de espera
│   ├── HoldAlerts.tsx       # Alertas de espera
│   ├── Settings.tsx         # Configurações
│   └── NotFound.tsx         # Página 404
│
├── hooks/                   # Custom Hooks (14 hooks)
│   ├── use-mobile.tsx
│   ├── use-toast.ts
│   ├── useAgentStatus.ts
│   ├── useBitrix.ts
│   ├── useCallRecording.ts
│   ├── useCallSession.ts
│   ├── useConferenceRecording.ts
│   ├── useContactAlerts.ts
│   ├── useContacts.ts
│   ├── useHoldReminder.ts
│   ├── useMultiChannelCall.ts
│   ├── useRealtimeHoldAlerts.ts
│   ├── useVoiceCommand.ts
│   └── useWavoipCall.ts
│
├── integrations/            # Integrações externas
│   └── supabase/
│       ├── client.ts        # Cliente Supabase
│       └── types.ts         # Tipos TypeScript gerados
│
├── lib/                     # Utilitários
│   └── utils.ts             # Funções auxiliares
│
├── data/                    # Dados mockados
│   └── mockData.ts
│
├── App.tsx                  # Componente raiz
├── main.tsx                 # Entry point
└── index.css                # Estilos globais
```

### 5.2. Páginas e suas Funções

| Página | Rota | Função | Tamanho |
|--------|------|--------|---------|
| **Index** | `/` | Dashboard principal com visão geral | 2.1 KB |
| **Calls** | `/calls` | Gestão de chamadas ativas | 7.0 KB |
| **Contacts** | `/contacts` | CRUD de contatos | 12.8 KB |
| **ContactInsights** | `/contacts/insights` | Análise profunda de contatos | 26.4 KB |
| **History** | `/history` | Histórico de interações | 8.4 KB |
| **CallHistory** | `/call-history` | Histórico detalhado de chamadas | 34.0 KB |
| **CallAnalytics** | `/analytics` | Analytics e métricas | 16.4 KB |
| **Alerts** | `/alerts` | Central de alertas | 31.8 KB |
| **AgentRanking** | `/ranking` | Performance e ranking | 38.7 KB |
| **ExecutiveDashboard** | `/executive` | Dashboard C-Level | 40.4 KB |
| **AIAssistant** | `/ai` | Assistente de IA | 3.0 KB |
| **Voice** | `/voice` | Interface de comandos de voz | 406 bytes |
| **Reports** | `/reports` | Geração de relatórios | 9.7 KB |
| **Recordings** | `/recordings` | Player de gravações | 31.7 KB |
| **HoldMetrics** | `/hold-metrics` | Métricas de hold time | 21.3 KB |
| **HoldAlerts** | `/hold-alerts` | Alertas de hold | 16.0 KB |
| **Settings** | `/settings` | Configurações do sistema | 18.0 KB |
| **NotFound** | `*` | Página 404 | 727 bytes |

### 5.3. Componentes UI (shadcn/ui)

Todos os componentes estão em `/src/components/ui/` e incluem:

- **Formulários:** Button, Input, Label, Select, Checkbox, RadioGroup, Textarea, Switch
- **Navegação:** Tabs, NavigationMenu, Menubar, Breadcrumb
- **Feedback:** Toast, Sonner, AlertDialog, Dialog, Popover, Tooltip
- **Layout:** Card, Separator, ScrollArea, Accordion, Collapsible, Sheet
- **Dados:** Table, DataTable, Badge, Avatar, Progress
- **Especializados:** Calendar, DatePicker, ContextMenu, HoverCard, AspectRatio

---

## 6. INTEGRAÇÕES EXTERNAS

### 6.1. Bitrix24 CRM

**Hook:** `useBitrix.ts`

**Funcionalidades:**
- ✅ Buscar contatos por telefone
- ✅ Criar leads automaticamente
- ✅ Listar deals (negociações)
- ✅ Registrar chamadas telefônicas
- ✅ Finalizar chamadas com status
- ✅ Sincronização bidirecional

**API Methods:**

```typescript
interface BitrixAPI {
  // CRM
  getContacts(filter?: object): Promise<BitrixContact[]>
  getLeads(filter?: object): Promise<BitrixLead[]>
  createLead(data: Partial<BitrixLead>): Promise<BitrixLead>
  getDeals(filter?: object): Promise<BitrixDeal[]>
  
  // Telefonia
  registerCall(callData: BitrixCallData): Promise<CallRegistration>
  finishCall(callId: string, duration: number, status: string): Promise<void>
  
  // Utilities
  findContactByPhone(phone: string): Promise<BitrixContact | null>
  checkConfiguration(): Promise<boolean>
}
```

**Fluxo de Integração:**

```
1. Chamada recebida/iniciada
   ↓
2. Hook useBitrix.findContactByPhone()
   ↓
3. Se não existir → useBitrix.createLead()
   ↓
4. useBitrix.registerCall()
   ↓
5. [Conversa acontece]
   ↓
6. useBitrix.finishCall() + duração + status
```

**Edge Function:** `/supabase/functions/bitrix-api/`

Responsável por fazer as chamadas à API REST do Bitrix24.

### 6.2. ElevenLabs (IA de Voz)

**Hook:** `useVoiceCommand.ts`

**Funcionalidades:**
- ✅ Conversação de voz com IA
- ✅ Text-to-Speech (TTS)
- ✅ Speech-to-Text (STT)
- ✅ Assistente conversacional

**Edge Function:** `/supabase/functions/elevenlabs-conversation-token/`

Gera tokens de acesso para a API da ElevenLabs.

**Biblioteca Frontend:** `@elevenlabs/react`

```typescript
import { Conversation } from "@elevenlabs/react"

// Componente de conversação
<Conversation
  agentId="..."
  auth={{ type: "token", value: token }}
  onConnect={() => console.log('Conectado')}
  onDisconnect={() => console.log('Desconectado')}
/>
```

### 6.3. Wavoip (Telefonia VoIP)

**Hook:** `useWavoipCall.ts`

**Funcionalidades:**
- ✅ Iniciar chamadas outbound
- ✅ Receber chamadas inbound
- ✅ Gerenciar status da chamada
- ✅ Transferência de chamadas
- ✅ Hold/Unhold

**Edge Function:** `/supabase/functions/wavoip-call/`

**Fluxo de Chamada:**

```
┌─────────────┐
│ Usuário     │
│ clica em    │
│ "Ligar"     │
└──────┬──────┘
       │
       ▼
┌──────────────────────┐
│ useWavoipCall.       │
│ initiateCall(phone)  │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Edge Function        │
│ wavoip-call          │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Wavoip API           │
│ Inicia chamada       │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Chamada conectada    │
│ Grava session no DB  │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Real-time transcribe │
│ + sentiment analysis │
└──────────────────────┘
```

---

## 7. EDGE FUNCTIONS (BACKEND SERVERLESS)

### 7.1. Funções Disponíveis (13 Functions)

| Function | Responsabilidade |
|----------|------------------|
| **analyze-call** | Análise completa de uma chamada |
| **analyze-contact-profile** | Análise do perfil de um contato |
| **analyze-sentiment** | Análise de sentimento em tempo real |
| **bitrix-api** | Proxy para API do Bitrix24 |
| **check-alerts** | Verificação de alertas gerais |
| **check-contact-alerts** | Alertas específicos de contatos |
| **check-hold-alerts** | Alertas de tempo de espera |
| **elevenlabs-conversation-token** | Geração de token ElevenLabs |
| **generate-summary** | Geração de sumário pós-chamada |
| **realtime-analysis** | Análise em tempo real durante chamada |
| **transcribe-recording** | Transcrição de gravações |
| **voice-command** | Processamento de comandos de voz |
| **voice-transcribe** | Transcrição de áudio em texto |
| **wavoip-call** | Gestão de chamadas VoIP |

### 7.2. Arquitetura das Edge Functions

```typescript
// Exemplo genérico de Edge Function
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from '@supabase/supabase-js'

serve(async (req) => {
  try {
    // 1. Parse request
    const { action, params } = await req.json()
    
    // 2. Create Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )
    
    // 3. Execute business logic
    const result = await processAction(action, params, supabaseClient)
    
    // 4. Return response
    return new Response(
      JSON.stringify({ success: true, data: result }),
      { headers: { "Content-Type": "application/json" } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    )
  }
})
```

### 7.3. Fluxo de Análise em Tempo Real

```
┌──────────────────────────────────────────────────────┐
│                                                       │
│  CHAMADA EM ANDAMENTO                                │
│  ┌────────────────┐         ┌────────────────┐      │
│  │ Agente         │◄───────►│ Cliente        │      │
│  └────────────────┘         └────────────────┘      │
│         │                            │               │
│         └────────────┬───────────────┘               │
│                      ▼                                │
│         ┌────────────────────────┐                   │
│         │  Audio Stream          │                   │
│         │  (Real-time capture)   │                   │
│         └────────────┬───────────┘                   │
│                      │                                │
│                      ▼                                │
│         ┌────────────────────────┐                   │
│         │  voice-transcribe      │                   │
│         │  Edge Function         │                   │
│         └────────────┬───────────┘                   │
│                      │                                │
│                      ▼                                │
│         ┌────────────────────────┐                   │
│         │  Texto transcrito      │                   │
│         │  Speaker: agent/cust   │                   │
│         └────────────┬───────────┘                   │
│                      │                                │
│         ┌────────────┴───────────┐                   │
│         │                        │                   │
│         ▼                        ▼                   │
│  ┌─────────────┐        ┌──────────────┐            │
│  │ Salvar em   │        │ realtime-    │            │
│  │ call_       │        │ analysis     │            │
│  │ transcripts │        │ Edge Function│            │
│  └─────────────┘        └──────┬───────┘            │
│                                 │                    │
│                                 ▼                    │
│                      ┌──────────────────┐           │
│                      │ Análise de IA    │           │
│                      │ - Sentimento     │           │
│                      │ - Emoção         │           │
│                      │ - Urgência       │           │
│                      │ - Sugestões      │           │
│                      │ - Alertas        │           │
│                      └──────┬───────────┘           │
│                             │                       │
│         ┌───────────────────┴──────────────┐       │
│         │                                   │       │
│         ▼                                   ▼       │
│  ┌─────────────┐                  ┌──────────────┐ │
│  │ Salvar em   │                  │ Exibir no    │ │
│  │ call_       │                  │ Frontend     │ │
│  │ analyses    │                  │ (Real-time)  │ │
│  └─────────────┘                  └──────────────┘ │
│                                                     │
└─────────────────────────────────────────────────────┘
```

---

## 8. HOOKS CUSTOMIZADOS (LÓGICA DE NEGÓCIO)

### 8.1. useCallSession

**Responsabilidade:** Gerenciar o ciclo de vida de uma sessão de chamada.

**Métodos principais:**

```typescript
const {
  sessionId,          // ID da sessão atual
  isActive,           // Se há chamada ativa
  startCall,          // Iniciar nova chamada
  endCall,            // Finalizar chamada
  updateCallData,     // Atualizar dados da chamada
  getTranscriptions,  // Buscar transcrições
  getAnalyses,        // Buscar análises
} = useCallSession()
```

**Fluxo de uso:**

```typescript
// 1. Iniciar chamada
const session = await startCall({
  caller_phone: "+5562999999999",
  caller_name: "João Silva",
  agent_name: "Maria Santos"
})

// 2. Durante a chamada, dados são atualizados automaticamente
// via Realtime subscriptions do Supabase

// 3. Finalizar chamada
await endCall(session.id, {
  duration_seconds: 180,
  status: 'completed'
})
```

### 8.2. useBitrix

**Responsabilidade:** Integração com CRM Bitrix24.

**Métodos principais:**

```typescript
const {
  isConfigured,         // Se Bitrix está configurado
  contacts,             // Lista de contatos
  leads,                // Lista de leads
  deals,                // Lista de negociações
  getContacts,          // Buscar contatos
  createLead,           // Criar lead
  registerCall,         // Registrar chamada
  finishCall,           // Finalizar chamada
  findContactByPhone,   // Buscar por telefone
} = useBitrix()
```

### 8.3. useCallRecording

**Responsabilidade:** Gerenciar gravações de chamadas.

**Métodos principais:**

```typescript
const {
  isRecording,          // Se está gravando
  recordingUrl,         // URL da gravação
  startRecording,       // Iniciar gravação
  stopRecording,        // Parar gravação
  uploadRecording,      // Upload para storage
  getRecording,         // Buscar gravação
  transcribeRecording,  // Transcrever áudio
} = useCallRecording()
```

### 8.4. useMultiChannelCall

**Responsabilidade:** Gerenciar chamadas multi-canal (VoIP, PSTN, etc).

**Métodos principais:**

```typescript
const {
  activeChannels,       // Canais ativos
  makeCall,             // Realizar chamada
  answerCall,           // Atender chamada
  transferCall,         // Transferir
  holdCall,             // Colocar em espera
  resumeCall,           // Retomar chamada
  conferenceCall,       // Chamada em conferência
  endCall,              // Encerrar
} = useMultiChannelCall()
```

### 8.5. useHoldReminder

**Responsabilidade:** Sistema de lembretes para chamadas em espera.

**Métodos principais:**

```typescript
const {
  holdAlerts,           // Alertas ativos
  createReminder,       // Criar lembrete
  clearReminder,        // Limpar lembrete
  getHoldMetrics,       // Métricas de hold
} = useHoldReminder()
```

### 8.6. useVoiceCommand

**Responsabilidade:** Comandos de voz e assistente IA.

**Métodos principais:**

```typescript
const {
  isListening,          // Se está ouvindo
  transcript,           // Transcrição atual
  startListening,       // Iniciar escuta
  stopListening,        // Parar escuta
  executeCommand,       // Executar comando
  availableCommands,    // Comandos disponíveis
} = useVoiceCommand()
```

### 8.7. useRealtimeHoldAlerts

**Responsabilidade:** Alertas em tempo real de hold time.

**Métodos principais:**

```typescript
const {
  alerts,               // Lista de alertas
  subscribe,            // Inscrever em alertas
  unsubscribe,          // Desinscrever
  acknowledgeAlert,     // Marcar como lido
} = useRealtimeHoldAlerts()
```

---

## 9. FLUXO DE DADOS

### 9.1. Fluxo de Chamada Completa (End-to-End)

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                  │
│  FASE 1: INÍCIO DA CHAMADA                                      │
│  ──────────────────────────                                     │
│                                                                  │
│  1. Usuário clica em "Ligar" ou recebe chamada                 │
│  2. useMultiChannelCall.makeCall(phone)                         │
│  3. Edge Function: wavoip-call                                  │
│  4. Cria registro em call_sessions (status: 'active')           │
│  5. useBitrix.registerCall() → Registra no CRM                  │
│  6. useBitrix.findContactByPhone() → Busca contato             │
│  7. Se não existe → useBitrix.createLead()                      │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                                                                  │
│  FASE 2: DURANTE A CHAMADA (TEMPO REAL)                        │
│  ────────────────────────────────────────                       │
│                                                                  │
│  1. Audio Stream → Edge Function: voice-transcribe              │
│  2. Salva em call_transcriptions (cada segmento)                │
│  3. Edge Function: realtime-analysis                            │
│     ├─ Análise de sentimento                                    │
│     ├─ Detecção de emoção                                       │
│     ├─ Avaliação de urgência                                    │
│     ├─ Geração de sugestões                                     │
│     └─ Identificação de riscos                                  │
│  4. Salva em call_analyses                                      │
│  5. Frontend recebe via Realtime Subscription                   │
│  6. Exibe alertas e sugestões para o agente                     │
│                                                                  │
│  [Paralelo]                                                      │
│  - useCallRecording.startRecording()                            │
│  - useHoldReminder (se colocar em espera)                       │
│  - useContactAlerts (alertas específicos do contato)            │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                                                                  │
│  FASE 3: FINALIZAÇÃO DA CHAMADA                                │
│  ────────────────────────────────────                           │
│                                                                  │
│  1. useCallSession.endCall(sessionId, duration, status)         │
│  2. Atualiza call_sessions (ended_at, duration, status)         │
│  3. Edge Function: generate-summary                             │
│     ├─ Analisa todas as transcrições                            │
│     ├─ Gera resumo                                              │
│     ├─ Identifica tópicos principais                            │
│     ├─ Calcula satisfação do cliente                            │
│     ├─ Avalia performance do agente                             │
│     └─ Define próximos passos                                   │
│  4. Salva em call_summaries                                     │
│  5. useBitrix.finishCall(callId, duration, status)              │
│  6. useCallRecording.uploadRecording() → Upload para storage    │
│  7. Edge Function: transcribe-recording (transcrição completa)  │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                                                                  │
│  FASE 4: PÓS-CHAMADA                                            │
│  ─────────────────────                                          │
│                                                                  │
│  1. Analytics atualizam dashboards                              │
│  2. Relatórios são atualizados                                  │
│  3. Ranking de agentes é recalculado                            │
│  4. Alertas são gerados se necessário                           │
│  5. Dados sincronizados com Bitrix24                            │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 9.2. Fluxo de Dados do Frontend

```
┌──────────────┐
│  Componente  │
│  (React)     │
└──────┬───────┘
       │
       │ 1. Chama Hook
       ▼
┌──────────────────┐
│  Custom Hook     │
│  (useCallSession)│
└──────┬───────────┘
       │
       │ 2. Usa React Query
       ▼
┌──────────────────┐
│  Supabase Client │
│  (Database/API)  │
└──────┬───────────┘
       │
       │ 3. HTTP Request
       ▼
┌──────────────────┐
│  Edge Function   │
│  (Backend Logic) │
└──────┬───────────┘
       │
       ├─ 4a. Database Query (PostgreSQL)
       │
       ├─ 4b. External API Call (Bitrix, ElevenLabs, etc)
       │
       └─ 4c. AI Processing (OpenAI, Anthropic)
       
       │
       │ 5. Response
       ▼
┌──────────────────┐
│  React Query     │
│  Cache + State   │
└──────┬───────────┘
       │
       │ 6. Update UI
       ▼
┌──────────────────┐
│  Componente      │
│  Re-render       │
└──────────────────┘
```

### 9.3. Realtime Subscriptions

```typescript
// Exemplo: Escutar transcrições em tempo real
useEffect(() => {
  const subscription = supabase
    .channel(`call_session_${sessionId}`)
    .on('postgres_changes', 
      { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'call_transcriptions',
        filter: `call_session_id=eq.${sessionId}`
      }, 
      (payload) => {
        // Nova transcrição recebida
        addTranscription(payload.new)
      }
    )
    .subscribe()

  return () => {
    subscription.unsubscribe()
  }
}, [sessionId])
```

---

## 10. PROCESSOS DE NEGÓCIO

### 10.1. Processo: Atendimento de Chamada Inbound

**Objetivo:** Receber e processar chamadas recebidas de clientes.

**Atores:**
- Cliente (quem liga)
- Agente (atendente)
- Sistema

**Gatilho:** Cliente disca para o número do contact center.

**Etapas:**

```
Início: Chamada recebida no sistema
  │
  ▼
1. Sistema identifica número do cliente
   ├─ Consulta Bitrix24 (findContactByPhone)
   ├─ Se encontrado: Carrega histórico
   └─ Se não: Prepara criação de lead
  │
  ▼
2. Sistema distribui para agente disponível
   ├─ Verifica status dos agentes (online/busy/away)
   ├─ Aplica regra de distribuição (round-robin, skill-based, etc)
   └─ Notifica agente selecionado
  │
  ▼
3. Agente atende a chamada
   ├─ Vê informações do cliente na tela
   ├─ Histórico de interações anteriores
   └─ Dados do CRM (se existir)
  │
  ▼
4. Sistema inicia gravação e transcrição
   ├─ useCallRecording.startRecording()
   ├─ Áudio é enviado para voice-transcribe
   └─ Transcrições aparecem em tempo real
  │
  ▼
5. Sistema analisa conversa em tempo real
   ├─ Edge Function: realtime-analysis
   ├─ Detecta sentimento (positivo/negativo/neutro)
   ├─ Identifica emoção (feliz/frustrado/irritado)
   ├─ Avalia urgência (baixa/média/alta/crítica)
   └─ Gera sugestões para o agente
  │
  ▼
6. Sistema exibe alertas para o agente
   ├─ Se sentimento negativo: Alerta de risco
   ├─ Se urgência alta: Destaque na tela
   ├─ Se palavras-chave detectadas: Sugestões de ação
   └─ Se hold time > limite: Alerta de espera
  │
  ▼
7. Agente conduz a conversa
   ├─ Utiliza sugestões do sistema
   ├─ Acessa informações do CRM
   ├─ Cria/atualiza registros conforme necessário
   └─ Resolve a questão do cliente
  │
  ▼
8. Agente finaliza a chamada
   ├─ Marca resolução no sistema
   ├─ Adiciona notas sobre a conversa
   └─ Classifica o tipo de atendimento
  │
  ▼
9. Sistema processa pós-chamada
   ├─ Edge Function: generate-summary
   ├─ Cria resumo automático
   ├─ Identifica tópicos principais
   ├─ Calcula scores de satisfação e performance
   ├─ Define próximos passos (follow-up)
   └─ Sincroniza com Bitrix24
  │
  ▼
10. Sistema atualiza métricas
    ├─ Tempo médio de atendimento
    ├─ Taxa de resolução no primeiro contato
    ├─ Satisfação do cliente (CSAT)
    └─ Performance do agente
  │
  ▼
Fim: Chamada processada e arquivada
```

**Regras de Negócio:**

- **RN01:** Se cliente estiver na fila por mais de 60 segundos, alerta supervisão.
- **RN02:** Se sentimento negativo detectado por 3 mensagens seguidas, sugerir escalonamento.
- **RN03:** Se urgência = "crítica", priorizar na fila.
- **RN04:** Se hold time > 2 minutos, enviar alerta para supervisor.
- **RN05:** Todas as chamadas devem ser gravadas (compliance).
- **RN06:** Transcrições devem ser armazenadas por no mínimo 90 dias.

**KPIs:**

- Tempo Médio de Atendimento (TMA)
- Tempo Médio de Espera (TME)
- Taxa de Abandono
- First Call Resolution (FCR)
- Customer Satisfaction (CSAT)
- Net Promoter Score (NPS)

### 10.2. Processo: Análise de Performance de Agentes

**Objetivo:** Avaliar e rankear agentes com base em métricas.

**Atores:**
- Sistema
- Supervisor/Gestor

**Gatilho:** Executado diariamente às 23h59 ou sob demanda.

**Etapas:**

```
Início: Processo de análise iniciado
  │
  ▼
1. Sistema coleta dados do dia/período
   ├─ Total de chamadas atendidas por agente
   ├─ Tempo médio de atendimento
   ├─ Taxa de conversão (se aplicável)
   ├─ Scores de satisfação do cliente
   └─ Scores de análise de IA (sentimento, qualidade)
  │
  ▼
2. Sistema calcula métricas individuais
   ├─ Performance geral (0-100)
   ├─ Qualidade de atendimento (0-100)
   ├─ Eficiência (chamadas/hora)
   ├─ Satisfação média dos clientes
   └─ Comparação com metas estabelecidas
  │
  ▼
3. Sistema rankeia agentes
   ├─ Ordena por performance geral
   ├─ Identifica top performers
   ├─ Identifica agentes que precisam de suporte
   └─ Gera relatório comparativo
  │
  ▼
4. Sistema gera insights
   ├─ Padrões de sucesso
   ├─ Pontos de melhoria
   ├─ Comparação período anterior
   └─ Sugestões de treinamento
  │
  ▼
5. Disponibiliza dashboard para gestão
   ├─ Visualizações gráficas
   ├─ Detalhamento por agente
   ├─ Histórico de evolução
   └─ Exportação de relatórios
  │
  ▼
Fim: Análise concluída e disponível
```

### 10.3. Processo: Geração de Alerta de Hold Time

**Objetivo:** Notificar supervisores quando clientes ficam em espera por muito tempo.

**Atores:**
- Sistema
- Supervisor

**Gatilho:** Cliente colocado em hold por X segundos.

**Etapas:**

```
Início: Cliente colocado em hold
  │
  ▼
1. Sistema inicia timer de hold
   ├─ Registra timestamp inicial
   └─ Inicia contagem
  │
  ▼
2. Sistema monitora hold time em tempo real
   ├─ Atualiza contador a cada segundo
   └─ Compara com thresholds configurados
  │
  ▼
3. Verifica thresholds
   ├─ Threshold Amarelo: 1 minuto (aviso)
   ├─ Threshold Laranja: 2 minutos (alerta)
   └─ Threshold Vermelho: 3 minutos (crítico)
  │
  ▼
4. Se threshold atingido: Gera alerta
   ├─ Cria registro em call_alerts
   ├─ Severidade baseada no threshold
   ├─ Edge Function: check-hold-alerts
   └─ Notificação via Realtime
  │
  ▼
5. Sistema notifica supervisor
   ├─ Notificação na tela (toast)
   ├─ Som de alerta (se configurado)
   ├─ Badge de contador
   └─ Email/SMS (se configurado)
  │
  ▼
6. Supervisor toma ação
   ├─ Visualiza detalhes da chamada
   ├─ Decide intervenção (ou não)
   ├─ Pode transferir para outro agente
   └─ Marca alerta como resolvido
  │
  ▼
7. Sistema registra resolução
   ├─ Atualiza call_alerts (is_read = true)
   ├─ Registra ação tomada
   └─ Atualiza métricas
  │
  ▼
Fim: Alerta processado
```

---

## 11. SEGURANÇA E AUTENTICAÇÃO

### 11.1. Configuração Atual

**Estado:** Sistema em **modo demo** sem autenticação obrigatória.

**Row Level Security (RLS):** Ativado, mas com políticas permissivas (`allow all`).

```sql
CREATE POLICY "Allow all access" 
ON public.call_sessions 
FOR ALL 
USING (true) 
WITH CHECK (true);
```

**Motivação:** Facilitar desenvolvimento e demonstrações.

### 11.2. Recomendações para Produção

#### **1. Implementar Autenticação Supabase Auth**

```typescript
// Adicionar auth ao client
export const supabase = createClient<Database>(
  SUPABASE_URL, 
  SUPABASE_PUBLISHABLE_KEY, 
  {
    auth: {
      storage: localStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  }
)
```

#### **2. Criar Tabela de Usuários**

```sql
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'agent', -- agent, supervisor, admin
  department TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

#### **3. Atualizar Políticas RLS**

```sql
-- Exemplo: Agentes só veem suas próprias chamadas
CREATE POLICY "Agents see own calls" 
ON public.call_sessions 
FOR SELECT 
USING (
  agent_name = (
    SELECT email FROM public.users 
    WHERE id = auth.uid()
  )
);

-- Supervisores veem tudo
CREATE POLICY "Supervisors see all calls" 
ON public.call_sessions 
FOR ALL 
USING (
  (SELECT role FROM public.users WHERE id = auth.uid()) 
  IN ('supervisor', 'admin')
);
```

#### **4. Adicionar Middleware de Autenticação**

```typescript
// Em cada hook que acessa dados sensíveis
const { data: session } = await supabase.auth.getSession()

if (!session) {
  throw new Error('Não autenticado')
}
```

#### **5. Variáveis de Ambiente Seguras**

```env
# .env
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=xxx

# Servidor (Edge Functions)
SUPABASE_SERVICE_ROLE_KEY=xxx  # Nunca expor no frontend!
BITRIX24_WEBHOOK_URL=xxx
BITRIX24_CLIENT_ID=xxx
BITRIX24_CLIENT_SECRET=xxx
ELEVENLABS_API_KEY=xxx
WAVOIP_API_KEY=xxx
```

### 11.3. Proteção de Dados Sensíveis

**Dados Classificados como Sensíveis:**
- Gravações de chamadas
- Transcrições
- Dados pessoais de clientes (PII)
- Credenciais de integrações

**Medidas:**
1. **Criptografia em trânsito:** HTTPS obrigatório
2. **Criptografia em repouso:** Database encryption do Supabase
3. **Logs de auditoria:** Registrar acessos a dados sensíveis
4. **LGPD/GDPR:** Implementar direito ao esquecimento
5. **Retenção de dados:** Política de exclusão automática após período

---

## 12. PERFORMANCE E OTIMIZAÇÕES

### 12.1. Otimizações Implementadas

#### **Frontend**

1. **Code Splitting**
   - Lazy loading de páginas via React.lazy()
   - Chunks separados por rota

2. **React Query Caching**
   - Cache de queries por 5 minutos
   - Invalidação automática em mutações
   - Background refetching

3. **Virtualização de Listas**
   - Para grandes listas de chamadas/contatos
   - Renderização apenas dos itens visíveis

4. **Memoização**
   - useMemo para cálculos pesados
   - useCallback para funções passadas como props
   - React.memo em componentes pesados

#### **Backend**

1. **Índices de Database**
   - Índices em foreign keys
   - Índices em campos de busca frequente
   - Índices compostos para queries complexas

2. **Connection Pooling**
   - Gerenciado pelo Supabase
   - Limite de conexões configurado

3. **Edge Functions Otimizadas**
   - Warm starts via keep-alive
   - Reutilização de conexões
   - Caching de resultados quando possível

### 12.2. Métricas Alvos

| Métrica | Alvo | Atual |
|---------|------|-------|
| First Contentful Paint (FCP) | < 1.5s | - |
| Largest Contentful Paint (LCP) | < 2.5s | - |
| Time to Interactive (TTI) | < 3.5s | - |
| Cumulative Layout Shift (CLS) | < 0.1 | - |
| Database Query Time (avg) | < 50ms | - |
| Edge Function Cold Start | < 500ms | - |
| Edge Function Warm Start | < 100ms | - |
| Realtime Latency | < 200ms | - |

### 12.3. Planos de Escalabilidade

**Cenário 1: 10 agentes simultâneos**
- Setup atual (Supabase Free Tier) é suficiente

**Cenário 2: 50 agentes simultâneos**
- Upgrade para Supabase Pro ($25/mês)
- Considerar CDN para assets estáticos

**Cenário 3: 500+ agentes simultâneos**
- Supabase Team ($599/mês)
- Database read replicas
- Load balancer para Edge Functions
- CDN obrigatório (Cloudflare)
- Monitoramento APM (DataDog, New Relic)

---

## 13. ROADMAP E PRÓXIMOS PASSOS

### 13.1. Curto Prazo (1-3 meses)

#### **1. Segurança e Autenticação**
- [ ] Implementar Supabase Auth
- [ ] Criar sistema de roles (agent/supervisor/admin)
- [ ] Atualizar políticas RLS
- [ ] Adicionar logs de auditoria

#### **2. Melhorias de UX**
- [ ] Onboarding para novos agentes
- [ ] Tour guiado do sistema
- [ ] Temas claro/escuro
- [ ] Atalhos de teclado

#### **3. Analytics Avançados**
- [ ] Dashboard de métricas em tempo real
- [ ] Relatórios customizáveis
- [ ] Exportação para Excel/PDF
- [ ] Integração com Google Analytics

#### **4. Qualidade**
- [ ] Testes unitários (Jest + Testing Library)
- [ ] Testes E2E (Playwright)
- [ ] CI/CD com GitHub Actions
- [ ] Code coverage > 80%

### 13.2. Médio Prazo (3-6 meses)

#### **5. Integrações Adicionais**
- [ ] WhatsApp Business API
- [ ] Telegram
- [ ] Email (Gmail/Outlook)
- [ ] Slack para notificações
- [ ] Zapier/Make para automações

#### **6. IA e Automação**
- [ ] Chatbot para triagem inicial
- [ ] Respostas sugeridas automáticas
- [ ] Detecção de intenção do cliente
- [ ] Roteamento inteligente de chamadas

#### **7. Compliance**
- [ ] Conformidade LGPD
- [ ] Conformidade GDPR
- [ ] Certificação ISO 27001
- [ ] Logs de auditoria completos

#### **8. Mobile**
- [ ] App mobile (React Native)
- [ ] Notificações push
- [ ] Modo offline

### 13.3. Longo Prazo (6-12 meses)

#### **9. Escalabilidade**
- [ ] Migração para arquitetura multi-tenant
- [ ] Sharding de database
- [ ] Microserviços (se necessário)
- [ ] Kubernetes para orquestração

#### **10. Produto**
- [ ] Marketplace de integrações
- [ ] API pública para terceiros
- [ ] Webhooks configuráveis
- [ ] SDK para desenvolvedores

#### **11. Business Intelligence**
- [ ] Predictive analytics
- [ ] Machine learning para churn prediction
- [ ] Recomendações personalizadas
- [ ] A/B testing framework

---

## 📊 DIAGRAMA CONCEITUAL FINAL

```
┌─────────────────────────────────────────────────────────────────────┐
│                                                                      │
│                       SISTEMA HELLO - VISÃO GERAL                   │
│                                                                      │
│  ┌────────────────────────────────────────────────────────────┐    │
│  │                                                             │    │
│  │  FRONTEND (React + TypeScript + shadcn/ui)                 │    │
│  │                                                             │    │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐        │    │
│  │  │Dashboard│ │Chamadas │ │Contatos │ │Analytics│        │    │
│  │  └─────────┘ └─────────┘ └─────────┘ └─────────┘        │    │
│  │                                                             │    │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐        │    │
│  │  │Gravações│ │Alertas  │ │Ranking  │ │Executive│        │    │
│  │  └─────────┘ └─────────┘ └─────────┘ └─────────┘        │    │
│  │                                                             │    │
│  └────────────────────┬────────────────────────────────────────┘    │
│                       │                                             │
│                       │ React Query + Realtime                     │
│                       │                                             │
│  ┌────────────────────┴────────────────────────────────────────┐    │
│  │                                                             │    │
│  │  CUSTOM HOOKS (Lógica de Negócio)                         │    │
│  │                                                             │    │
│  │  useCallSession  useBitrix  useCallRecording              │    │
│  │  useMultiChannelCall  useVoiceCommand  useAlerts          │    │
│  │                                                             │    │
│  └────────────────────┬────────────────────────────────────────┘    │
│                       │                                             │
│                       │ Supabase Client SDK                        │
│                       │                                             │
│  ┌────────────────────┴────────────────────────────────────────┐    │
│  │                                                             │    │
│  │  SUPABASE (BaaS)                                           │    │
│  │                                                             │    │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐               │    │
│  │  │PostgreSQL│  │Edge Func │  │Realtime  │               │    │
│  │  │Database  │  │(Deno)    │  │WebSocket │               │    │
│  │  └──────────┘  └──────────┘  └──────────┘               │    │
│  │                                                             │    │
│  └────────────────────┬────────────────────────────────────────┘    │
│                       │                                             │
│                       │ REST APIs                                  │
│                       │                                             │
│  ┌────────────────────┴────────────────────────────────────────┐    │
│  │                                                             │    │
│  │  INTEGRAÇÕES EXTERNAS                                      │    │
│  │                                                             │    │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐               │    │
│  │  │Bitrix24  │  │ElevenLabs│  │Wavoip    │               │    │
│  │  │CRM+Phone │  │Voice AI  │  │Telephony │               │    │
│  │  └──────────┘  └──────────┘  └──────────┘               │    │
│  │                                                             │    │
│  └─────────────────────────────────────────────────────────────┘    │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 📝 CONCLUSÃO

O projeto **HELLO** é uma solução **completa, moderna e escalável** para gerenciamento de contact centers, integrando:

✅ **Frontend moderno** com React, TypeScript e shadcn/ui  
✅ **Backend serverless** com Supabase Edge Functions  
✅ **Análise de IA em tempo real** para qualidade de atendimento  
✅ **Integrações robustas** com CRM (Bitrix24), IA de Voz (ElevenLabs) e Telefonia (Wavoip)  
✅ **Arquitetura em camadas** bem definida e escalável  
✅ **Processos de negócio** documentados e otimizados  

### Próximos Passos Recomendados:

1. **Implementar autenticação** para ambiente de produção
2. **Adicionar testes automatizados** (unitários e E2E)
3. **Configurar CI/CD** para deploys automáticos
4. **Monitorar métricas** de performance e uso
5. **Iterar com feedback** dos usuários reais

---

**Documento criado em:** 23/12/2025  
**Versão:** 1.0  
**Autor:** Claude (Anthropic) via análise de repositório  
**Status:** ✅ Completo  
