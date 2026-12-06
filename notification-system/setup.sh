#!/bin/bash

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 🚀 SETUP AUTOMÁTICO - SISTEMA DE NOTIFICAÇÕES
# Script para instalação rápida em 5 minutos
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

set -e  # Exit on error

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Emojis
SUCCESS="✅"
ERROR="❌"
INFO="ℹ️"
ROCKET="🚀"
GEAR="⚙️"

# Função para log
log_info() {
    echo -e "${BLUE}${INFO} $1${NC}"
}

log_success() {
    echo -e "${GREEN}${SUCCESS} $1${NC}"
}

log_error() {
    echo -e "${RED}${ERROR} $1${NC}"
}

log_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

# Banner
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "   ${ROCKET} INSTALAÇÃO AUTOMÁTICA - SISTEMA DE NOTIFICAÇÕES"
echo "   Tempo estimado: 5 minutos"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Verificar pré-requisitos
log_info "Verificando pré-requisitos..."

if ! command -v node &> /dev/null; then
    log_error "Node.js não encontrado. Instale: https://nodejs.org"
    exit 1
fi
log_success "Node.js: $(node -v)"

if ! command -v npm &> /dev/null; then
    log_error "npm não encontrado. Instale Node.js completo"
    exit 1
fi
log_success "npm: $(npm -v)"

if ! command -v git &> /dev/null; then
    log_error "Git não encontrado. Instale: https://git-scm.com"
    exit 1
fi
log_success "Git: $(git --version | cut -d' ' -f3)"

# Verificar Supabase CLI
if ! command -v supabase &> /dev/null; then
    log_warning "Supabase CLI não encontrado. Instalando..."
    npm install -g supabase
    log_success "Supabase CLI instalado"
else
    log_success "Supabase CLI: $(supabase --version | head -n1)"
fi

# Perguntar informações
echo ""
log_info "Configure suas credenciais:"
echo ""

read -p "Project Ref do Supabase (ex: abcdefghijklmnop): " PROJECT_REF
read -p "Resend API Key (ex: re_xxxxxx) [ENTER para pular]: " RESEND_KEY
read -p "Twilio Account SID [ENTER para pular]: " TWILIO_SID
read -p "Twilio Auth Token [ENTER para pular]: " TWILIO_TOKEN
read -p "Twilio Phone Number [ENTER para pular]: " TWILIO_PHONE
read -p "URL do seu app (ex: https://app.com): " APP_URL

# Confirmar
echo ""
log_info "Resumo da configuração:"
echo "  Project Ref: $PROJECT_REF"
echo "  Resend: ${RESEND_KEY:+Configurado}"
echo "  Twilio: ${TWILIO_SID:+Configurado}"
echo "  App URL: $APP_URL"
echo ""
read -p "Continuar? (y/n): " -n 1 -r
echo ""
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    log_error "Instalação cancelada"
    exit 1
fi

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# FASE 1: SUPABASE
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

echo ""
log_info "━━━ FASE 1: Configurando Supabase ━━━"
echo ""

# Verificar se já está no projeto
if [ ! -d "supabase" ]; then
    log_info "Inicializando Supabase..."
    supabase init
fi

# Linkar projeto
log_info "Linkando com projeto remoto..."
if ! supabase link --project-ref "$PROJECT_REF" 2>/dev/null; then
    log_warning "Projeto já linkado ou erro ao linkar. Continuando..."
fi

# Copiar migrations
log_info "Copiando migrations..."
mkdir -p supabase/migrations
cp notification-system/migrations/*.sql supabase/migrations/ 2>/dev/null || {
    log_error "Arquivos de migration não encontrados. Certifique-se de estar no diretório correto."
    exit 1
}
log_success "Migrations copiadas"

# Aplicar migrations
log_info "Aplicando migrations no banco..."
if supabase db push; then
    log_success "Migrations aplicadas com sucesso"
else
    log_error "Erro ao aplicar migrations. Verifique manualmente."
    exit 1
fi

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# FASE 2: EDGE FUNCTIONS
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

echo ""
log_info "━━━ FASE 2: Deployando Edge Functions ━━━"
echo ""

mkdir -p supabase/functions

# send-notification
log_info "Deployando send-notification..."
cp -r notification-system/edge-functions/send-notification supabase/functions/
if supabase functions deploy send-notification --no-verify-jwt; then
    log_success "send-notification deployada"
else
    log_error "Erro ao deployar send-notification"
    exit 1
fi

# process-digest
log_info "Deployando process-digest..."
cp -r notification-system/edge-functions/process-digest supabase/functions/
if supabase functions deploy process-digest --no-verify-jwt; then
    log_success "process-digest deployada"
else
    log_warning "Erro ao deployar process-digest (não crítico)"
fi

# webhook-dispatcher
log_info "Deployando webhook-dispatcher..."
cp -r notification-system/edge-functions/webhook-dispatcher supabase/functions/
if supabase functions deploy webhook-dispatcher --no-verify-jwt; then
    log_success "webhook-dispatcher deployada"
else
    log_warning "Erro ao deployar webhook-dispatcher (não crítico)"
fi

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# FASE 3: SECRETS
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

echo ""
log_info "━━━ FASE 3: Configurando Secrets ━━━"
echo ""

# App URL (sempre configurar)
log_info "Configurando APP_URL..."
supabase secrets set APP_URL="$APP_URL"
log_success "APP_URL configurado"

# Resend (opcional)
if [ -n "$RESEND_KEY" ]; then
    log_info "Configurando Resend..."
    supabase secrets set RESEND_API_KEY="$RESEND_KEY"
    log_success "Resend configurado"
else
    log_warning "Resend não configurado (emails desabilitados)"
fi

# Twilio (opcional)
if [ -n "$TWILIO_SID" ] && [ -n "$TWILIO_TOKEN" ]; then
    log_info "Configurando Twilio..."
    supabase secrets set TWILIO_ACCOUNT_SID="$TWILIO_SID"
    supabase secrets set TWILIO_AUTH_TOKEN="$TWILIO_TOKEN"
    
    if [ -n "$TWILIO_PHONE" ]; then
        supabase secrets set TWILIO_PHONE_NUMBER="$TWILIO_PHONE"
    fi
    
    log_success "Twilio configurado"
else
    log_warning "Twilio não configurado (SMS/WhatsApp desabilitados)"
fi

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# FASE 4: FRONTEND
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

echo ""
log_info "━━━ FASE 4: Copiando arquivos frontend ━━━"
echo ""

# Verificar se está em projeto React
if [ ! -f "package.json" ]; then
    log_error "package.json não encontrado. Execute este script na raiz do seu projeto React/Next.js"
    exit 1
fi

# Criar diretórios se não existirem
mkdir -p src/hooks
mkdir -p src/components
mkdir -p src/lib

# Copiar hooks
log_info "Copiando hooks..."
cp -r notification-system/hooks/* src/hooks/ 2>/dev/null || log_warning "Erro ao copiar hooks"
log_success "Hooks copiados"

# Copiar componentes
log_info "Copiando componentes..."
cp -r notification-system/components/* src/components/ 2>/dev/null || log_warning "Erro ao copiar componentes"
log_success "Componentes copiados"

# Copiar lib
log_info "Copiando bibliotecas..."
cp -r notification-system/lib/* src/lib/ 2>/dev/null || log_warning "Erro ao copiar bibliotecas"
log_success "Bibliotecas copiadas"

# Instalar dependências
log_info "Instalando dependências..."
npm install date-fns sonner

# Verificar shadcn/ui
if ! grep -q "@radix-ui" package.json; then
    log_warning "shadcn/ui não detectado. Execute manualmente:"
    echo "  npx shadcn-ui@latest init"
    echo "  npx shadcn-ui@latest add button badge card popover scroll-area switch input label select slider separator dialog table checkbox textarea"
fi

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# FINALIZAÇÃO
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

echo ""
log_success "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
log_success "   ${ROCKET} INSTALAÇÃO CONCLUÍDA COM SUCESSO!"
log_success "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

log_info "Próximos passos:"
echo ""
echo "1. Adicionar NotificationCenter ao seu layout:"
echo "   import { NotificationCenter } from '@/components/NotificationCenter';"
echo ""
echo "2. Criar página de preferências:"
echo "   import { NotificationPreferences } from '@/components/NotificationPreferences';"
echo ""
echo "3. Testar o sistema:"
echo "   import { NotificationHelpers } from '@/lib/notifications';"
echo "   await NotificationHelpers.success(userId, 'Teste', 'Funcionando!');"
echo ""
echo "4. Ver documentação completa:"
echo "   cat notification-system/README.md"
echo ""

log_info "Links úteis:"
echo "  📚 Documentação: notification-system/README.md"
echo "  📘 Instalação: notification-system/INSTALLATION.md"
echo "  🔧 Supabase: https://app.supabase.com/project/$PROJECT_REF"
echo ""

log_success "Bom trabalho! ${ROCKET}"
echo ""
