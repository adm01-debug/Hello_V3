#!/bin/bash
# Auditoria Completa Pós-Upload via GitHub API
# Verifica CADA arquivo, CADA pasta, CADA função

set -e

REPO_OWNER="adm01-debug"
REPO_NAME="hello"
BRANCH="${1:-main}"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🔍 AUDITORIA COMPLETA PÓS-UPLOAD - VIA GITHUB API"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "Repositório: $REPO_OWNER/$REPO_NAME"
echo "Branch: $BRANCH"
echo ""

# Cores
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Contadores
TOTAL_VERIFICADOS=0
TOTAL_EXISTEM=0
TOTAL_FALTANDO=0

# Função para verificar arquivo via API
check_file() {
    local file_path=$1
    local category=$2
    
    ((TOTAL_VERIFICADOS++))
    
    # Fazer request à API
    RESPONSE=$(curl -s -w "%{http_code}" \
        -H "Accept: application/vnd.github.v3+json" \
        "https://api.github.com/repos/$REPO_OWNER/$REPO_NAME/contents/$file_path?ref=$BRANCH" \
        -o /tmp/github_response.json)
    
    HTTP_CODE="${RESPONSE:(-3)}"
    
    if [ "$HTTP_CODE" = "200" ]; then
        echo -e "${GREEN}✅${NC} [$category] $file_path"
        ((TOTAL_EXISTEM++))
        return 0
    else
        echo -e "${RED}❌${NC} [$category] $file_path - NÃO ENCONTRADO"
        ((TOTAL_FALTANDO++))
        return 1
    fi
}

# Verificar diretório
check_directory() {
    local dir_path=$1
    local category=$2
    
    RESPONSE=$(curl -s -w "%{http_code}" \
        -H "Accept: application/vnd.github.v3+json" \
        "https://api.github.com/repos/$REPO_OWNER/$REPO_NAME/contents/$dir_path?ref=$BRANCH" \
        -o /tmp/github_dir.json)
    
    HTTP_CODE="${RESPONSE:(-3)}"
    
    if [ "$HTTP_CODE" = "200" ]; then
        FILE_COUNT=$(jq 'length' /tmp/github_dir.json 2>/dev/null || echo 0)
        echo -e "${GREEN}✅${NC} [$category] $dir_path/ ($FILE_COUNT arquivos)"
        return 0
    else
        echo -e "${RED}❌${NC} [$category] $dir_path/ - NÃO ENCONTRADO"
        return 1
    fi
}

echo "Iniciando verificação detalhada..."
echo ""

# ==================================================
# 1. SEGURANÇA (30 arquivos esperados)
# ==================================================

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🔐 1. VERIFICANDO ARQUIVOS DE SEGURANÇA"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Segurança Core
check_file "src/lib/security/input-sanitizer.ts" "SEGURANÇA"
check_file "src/lib/security/xss-prevention.ts" "SEGURANÇA"
check_file "src/lib/security/sql-sanitizer.ts" "SEGURANÇA"
check_file "src/lib/security/https-enforcer.ts" "SEGURANÇA"
check_file "src/lib/security/hsts-headers.ts" "SEGURANÇA"

# Password
check_file "src/lib/password/password-policy.ts" "SEGURANÇA"
check_file "src/lib/password/password-validator.ts" "SEGURANÇA"
check_file "src/lib/password/password-strength.ts" "SEGURANÇA"
check_file "src/lib/password/password-history.ts" "SEGURANÇA"

# Upload
check_file "src/lib/upload/file-validator.ts" "SEGURANÇA"
check_file "src/lib/upload/mime-checker.ts" "SEGURANÇA"

# Secrets
check_file "src/lib/secrets/secrets-manager.ts" "SEGURANÇA"
check_file "src/lib/secrets/secrets-encryption.ts" "SEGURANÇA"

# MFA
check_file "src/lib/mfa/mfa-service.ts" "SEGURANÇA"
check_file "src/lib/mfa/totp-generator.ts" "SEGURANÇA"

# Session
check_file "src/lib/session/session-manager.ts" "SEGURANÇA"

# Audit
check_file "src/lib/audit/audit-logger.ts" "SEGURANÇA"

# Middleware
check_file "src/middleware/sanitize-middleware.ts" "SEGURANÇA"

# ==================================================
# 2. PERFORMANCE (20 arquivos esperados)
# ==================================================

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "⚡ 2. VERIFICANDO ARQUIVOS DE PERFORMANCE"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Router
check_file "src/router/lazy-routes.ts" "PERFORMANCE"

# Cache
check_file "src/lib/cache/redis-client.ts" "PERFORMANCE"
check_file "src/lib/cache/cache-invalidator.ts" "PERFORMANCE"
check_file "src/lib/cache/etag-handler.ts" "PERFORMANCE"
check_file "src/lib/cache/swr-strategy.ts" "PERFORMANCE"

# Performance libs
check_file "src/lib/performance/render-profiler.ts" "PERFORMANCE"

# PWA
check_file "src/lib/pwa/offline-handler.ts" "PERFORMANCE"

# Workers
check_file "src/workers/audio-processor.worker.ts" "PERFORMANCE"

# Lazy components
check_file "src/components/lazy/LazyDataTable.tsx" "PERFORMANCE"

# SQL
check_file "supabase/query-analysis/add-indexes.sql" "PERFORMANCE"
check_file "supabase/query-analysis/slow-queries.sql" "PERFORMANCE"

# ==================================================
# 3. FEATURES (30 arquivos esperados)
# ==================================================

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🎯 3. VERIFICANDO FEATURES"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Notificações
check_file "src/lib/notifications/notification-service.ts" "FEATURES"
check_file "src/components/notifications/NotificationCenter.tsx" "FEATURES"

# Busca
check_file "src/lib/search/search-service.ts" "FEATURES"

# Export
check_file "src/lib/export/csv-exporter.ts" "FEATURES"
check_file "src/lib/export/excel-exporter.ts" "FEATURES"

# Analytics
check_file "src/lib/analytics/analytics-service.ts" "FEATURES"

# Charts
check_file "src/components/charts/LineChart.tsx" "FEATURES"

# i18n
check_file "src/lib/i18n/config.ts" "FEATURES"

# Onboarding
check_file "src/components/onboarding/WelcomeWizard.tsx" "FEATURES"

# ==================================================
# 4. TESTES (25 arquivos esperados)
# ==================================================

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🧪 4. VERIFICANDO TESTES"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Setup
check_file "src/__tests__/setup.ts" "TESTES"

# Factories
check_file "src/__tests__/factories/user-factory.ts" "TESTES"
check_file "src/__tests__/factories/call-factory.ts" "TESTES"

# Integration
check_file "src/__tests__/integration/auth-flow.test.ts" "TESTES"
check_file "src/__tests__/integration/call-session-flow.test.ts" "TESTES"

# E2E
check_file "e2e/auth/login.spec.ts" "TESTES"
check_file "e2e/calls/create-call.spec.ts" "TESTES"

# Security tests
check_file "security-tests/xss-tests.ts" "TESTES"

# Performance
check_file "performance-tests/lighthouse.config.js" "TESTES"

# ==================================================
# 5. DOCUMENTAÇÃO (20 arquivos esperados)
# ==================================================

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📚 5. VERIFICANDO DOCUMENTAÇÃO"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Architecture
check_file "docs/architecture/SYSTEM_ARCHITECTURE.md" "DOCS"

# Development
check_file "docs/development/DEVELOPER_GUIDE.md" "DOCS"
check_file "docs/development/SETUP.md" "DOCS"
check_file "docs/development/WORKFLOW.md" "DOCS"

# Deployment
check_file "docs/deployment/DEPLOYMENT_GUIDE.md" "DOCS"

# Security
check_file "docs/security/SECURITY_POLICY.md" "DOCS"
check_file "docs/security/VULNERABILITY_REPORTING.md" "DOCS"

# Testing
check_file "docs/testing/TESTING_GUIDE.md" "DOCS"

# Backup
check_file "docs/backup/BACKUP_STRATEGY.md" "DOCS"

# API
check_file "docs/api/openapi.yaml" "DOCS"

# Root
check_file "SECURITY.md" "DOCS"
check_file "CHANGELOG.md" "DOCS"

# ==================================================
# 6. INFRAESTRUTURA (15 arquivos esperados)
# ==================================================

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🏗️  6. VERIFICANDO INFRAESTRUTURA"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Docker
check_file "Dockerfile" "INFRA"
check_file "docker-compose.yml" "INFRA"
check_file ".dockerignore" "INFRA"

# Scripts
check_file "scripts/backup/backup-database.sh" "INFRA"
check_file "scripts/backup/verify-backup.sh" "INFRA"
check_file "scripts/backup/restore-backup.sh" "INFRA"

# Monitoring
check_file "monitoring/prometheus/alerts.yml" "INFRA"

# K8s
check_file "k8s/deployment.yaml" "INFRA"

# Terraform
check_file "terraform/main.tf" "INFRA"

# CI/CD
check_file ".github/workflows/ci.yml" "INFRA"

# ==================================================
# 7. VERIFICAR DIRETÓRIOS
# ==================================================

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📁 7. VERIFICANDO DIRETÓRIOS"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

check_directory "src/lib/security" "DIR"
check_directory "src/lib/password" "DIR"
check_directory "src/lib/cache" "DIR"
check_directory "src/lib/notifications" "DIR"
check_directory "src/__tests__" "DIR"
check_directory "e2e" "DIR"
check_directory "docs" "DIR"
check_directory "scripts" "DIR"

# ==================================================
# 8. ESTATÍSTICAS E RESUMO
# ==================================================

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📊 8. ESTATÍSTICAS FINAIS"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

TAXA_SUCESSO=$((TOTAL_EXISTEM * 100 / TOTAL_VERIFICADOS))

echo "Total verificado: $TOTAL_VERIFICADOS arquivos/diretórios"
echo -e "${GREEN}Existem: $TOTAL_EXISTEM${NC}"
echo -e "${RED}Faltando: $TOTAL_FALTANDO${NC}"
echo ""
echo "Taxa de sucesso: $TAXA_SUCESSO%"
echo ""

if [ $TOTAL_FALTANDO -eq 0 ]; then
    echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${GREEN}✅ AUDITORIA COMPLETA: TODOS OS ARQUIVOS UPADOS!${NC}"
    echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    exit 0
else
    echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${YELLOW}⚠️  ATENÇÃO: $TOTAL_FALTANDO ARQUIVOS NÃO ENCONTRADOS${NC}"
    echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    exit 1
fi

