# 🎯 HELLO - Contact Center System

Sistema completo de gerenciamento de contact center com IA em tempo real, análise de sentimento e integrações robustas.

[![CI/CD](https://github.com/adm01-debug/hello/actions/workflows/ci.yml/badge.svg)](https://github.com/adm01-debug/hello/actions)
[![Coverage](https://codecov.io/gh/adm01-debug/hello/branch/main/graph/badge.svg)](https://codecov.io/gh/adm01-debug/hello)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18.3-blue)](https://reactjs.org/)

---

## 📋 Índice

- [Features](#-features)
- [Stack Tecnológica](#-stack-tecnológica)
- [Pré-requisitos](#-pré-requisitos)
- [Instalação](#-instalação)
- [Configuração](#-configuração)
- [Desenvolvimento](#-desenvolvimento)
- [Testes](#-testes)
- [Deploy](#-deploy)
- [Arquitetura](#-arquitetura)
- [Contribuindo](#-contribuindo)

---

## ✨ Features

- ✅ **Gestão de Chamadas** - Receber/fazer chamadas com VoIP
- ✅ **Transcrição em Tempo Real** - Speech-to-text automático
- ✅ **Análise de IA** - Sentimento, emoção, urgência
- ✅ **Integração CRM** - Bitrix24 nativo
- ✅ **Gravações** - Todas as chamadas gravadas
- ✅ **Analytics** - Dashboards e métricas de performance
- ✅ **Alertas** - Sistema de notificações em tempo real
- ✅ **Multi-usuário** - Agentes, supervisores, admins

---

## 🛠️ Stack Tecnológica

### Frontend
- **React 18** - UI framework
- **TypeScript 5.8** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **shadcn/ui** - Component library
- **React Router** - Routing
- **React Query** - Server state
- **Zod** - Schema validation

### Backend
- **Supabase** - BaaS (Database + Auth + Functions)
- **PostgreSQL** - Database
- **Edge Functions** - Serverless backend (Deno)

### Integrações
- **Bitrix24** - CRM + Telefonia
- **ElevenLabs** - IA de Voz
- **Wavoip** - Telefonia VoIP

### DevOps
- **GitHub Actions** - CI/CD
- **Vitest** - Testing
- **ESLint** - Linting
- **Prettier** - Code formatting

---

## 📦 Pré-requisitos

- Node.js 20+
- npm ou pnpm
- Conta Supabase (free tier funciona)
- (Opcional) Conta Bitrix24
- (Opcional) Conta ElevenLabs

---

## 🚀 Instalação

```bash
# Clonar repositório
git clone https://github.com/adm01-debug/hello.git
cd hello

# Instalar dependências
npm install

# Copiar .env.example
cp .env.example .env

# Editar .env com suas credenciais
# vim .env ou code .env
```

---

## ⚙️ Configuração

### 1. Supabase

1. Criar projeto em [supabase.com](https://supabase.com)
2. Copiar `URL` e `anon key`
3. Adicionar ao `.env`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-key-here
```

4. Rodar migrations:

```bash
cd supabase
supabase db push
```

### 2. Bitrix24 (Opcional)

1. Criar webhook no Bitrix24
2. Adicionar ao `.env`:

```env
BITRIX_WEBHOOK_URL=https://your-domain.bitrix24.com.br/rest/1/webhook/
```

---

## 💻 Desenvolvimento

```bash
# Iniciar dev server
npm run dev

# Rodar em outra porta
npm run dev -- --port 3000

# Build para produção
npm run build

# Preview da build
npm run preview
```

Acesse: http://localhost:8080

---

## 🧪 Testes

```bash
# Rodar todos os testes
npm test

# Testes com coverage
npm run test:coverage

# Testes em watch mode
npm run test:watch

# Testes com UI
npm run test:ui
```

### Coverage Alvo

- **Branches:** 80%+
- **Functions:** 80%+
- **Lines:** 80%+
- **Statements:** 80%+

---

## 📤 Deploy

### Vercel (Recomendado)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Deploy para produção
vercel --prod
```

### Manual

```bash
# Build
npm run build

# Dist será criado em ./dist
# Upload para seu hosting preferido
```

---

## 🏗️ Arquitetura

```
src/
├── components/          # Componentes React
│   ├── ui/             # shadcn/ui components
│   ├── dashboard/      # Dashboard widgets
│   └── ...
├── pages/              # Páginas/Rotas (18 páginas)
├── hooks/              # Custom hooks (14 hooks)
├── lib/                # Utilitários
│   ├── schemas/        # Zod schemas
│   ├── constants.ts    # Constantes
│   ├── logger.ts       # Sistema de logs
│   └── errors.ts       # Error classes
├── integrations/       # Integrações externas
│   └── supabase/       # Supabase client
└── __tests__/          # Testes

supabase/
├── functions/          # Edge Functions (13 functions)
└── migrations/         # Database migrations (10 migrations)
```

Ver [ARQUITETURA.md](./docs/ARQUITETURA.md) para detalhes completos.

---

## 🤝 Contribuindo

1. Fork o projeto
2. Crie sua branch (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

### Convenções

- **Commits:** Use [Conventional Commits](https://www.conventionalcommits.org/)
- **Code Style:** ESLint + Prettier (automático)
- **Testes:** Obrigatório para novas features

---

## 📝 Licença

Este projeto é proprietário e confidencial.

---

## 👥 Time

- **Desenvolvedor Principal:** [Seu Nome]
- **Tech Lead:** [Nome]
- **Product Owner:** [Nome]

---

## 📞 Suporte

- 📧 Email: suporte@yourdomain.com
- 💬 Slack: #hello-support
- 📖 Docs: [docs.yourdomain.com](https://docs.yourdomain.com)

---

**Feito com ❤️ pela equipe Hello**
