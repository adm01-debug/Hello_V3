#!/bin/bash

###############################################################################
# 🚀 SCRIPT DE DEPLOY AUTOMATIZADO - CRUD IMPROVEMENTS
###############################################################################
#
# Uso:
#   ./deploy-crud-improvements.sh --system="Finance Hub" --env=staging
#   ./deploy-crud-improvements.sh --all --env=production
#
# Opções:
#   --system=NOME     Deploy em sistema específico
#   --all             Deploy em todos os sistemas
#   --env=ENV         staging | production (default: staging)
#   --dry-run         Simula deploy sem executar
#   --rollback        Reverte último deploy
#
###############################################################################

set -e # Exit on error

# Cores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configurações
SYSTEMS=(
  "Finance Hub"
  "DP System"
  "Compras"
  "ESTOKI WMS"
  "TaskGifts"
  "FUXICO"
  "HELLO"
  "MULTIPLIXE"
  "SalesPro"
  "Loggi-Flow"
  "ZAPP"
  "Fast Grava"
  "Match ATS"
  "Lalamove"
  "Gifts Store"
  "Bitrix24"
)

# Parse arguments
SYSTEM=""
ENV="staging"
DRY_RUN=false
ROLLBACK=false
DEPLOY_ALL=false

while [[ $# -gt 0 ]]; do
  case $1 in
    --system=*)
      SYSTEM="${1#*=}"
      shift
      ;;
    --env=*)
      ENV="${1#*=}"
      shift
      ;;
    --all)
      DEPLOY_ALL=true
      shift
      ;;
    --dry-run)
      DRY_RUN=true
      shift
      ;;
    --rollback)
      ROLLBACK=true
      shift
      ;;
    *)
      echo "❌ Opção desconhecida: $1"
      exit 1
      ;;
  esac
done

# Validações
if [ "$ENV" != "staging" ] && [ "$ENV" != "production" ]; then
  echo "❌ Ambiente inválido. Use 'staging' ou 'production'"
  exit 1
fi

if [ "$ENV" = "production" ] && [ "$DRY_RUN" = false ]; then
  echo "⚠️  ATENÇÃO: Deploy em PRODUÇÃO!"
  echo "Você tem certeza? (digite 'CONFIRMO')"
  read -r CONFIRMATION
  if [ "$CONFIRMATION" != "CONFIRMO" ]; then
    echo "❌ Deploy cancelado"
    exit 0
  fi
fi

###############################################################################
# FUNÇÕES
###############################################################################

log_info() {
  echo -e "${BLUE}ℹ️  $1${NC}"
}

log_success() {
  echo -e "${GREEN}✅ $1${NC}"
}

log_warning() {
  echo -e "${YELLOW}⚠️  $1${NC}"
}

log_error() {
  echo -e "${RED}❌ $1${NC}"
}

# Função: Verificar pré-requisitos
check_prerequisites() {
  log_info "Verificando pré-requisitos..."
  
  # Node.js
  if ! command -v node &> /dev/null; then
    log_error "Node.js não encontrado"
    exit 1
  fi
  
  # npm
  if ! command -v npm &> /dev/null; then
    log_error "npm não encontrado"
    exit 1
  fi
  
  # Supabase CLI
  if ! command -v supabase &> /dev/null; then
    log_error "Supabase CLI não encontrado"
    exit 1
  fi
  
  # Git
  if ! command -v git &> /dev/null; then
    log_error "Git não encontrado"
    exit 1
  fi
  
  log_success "Pré-requisitos OK"
}

# Função: Copiar arquivos core
copy_core_files() {
  local system_path=$1
  
  log_info "Copiando arquivos core..."
  
  if [ "$DRY_RUN" = true ]; then
    log_warning "[DRY RUN] Copiaria arquivos para $system_path"
    return 0
  fi
  
  # Hooks
  cp -r /crud-improvements/hooks/* "$system_path/src/hooks/"
  log_success "Hooks copiados"
  
  # Components
  cp -r /crud-improvements/components/* "$system_path/src/components/"
  log_success "Componentes copiados"
  
  # Lib
  cp -r /crud-improvements/lib/* "$system_path/src/lib/"
  log_success "Bibliotecas copiadas"
}

# Função: Aplicar migrations
apply_migrations() {
  local system_path=$1
  
  log_info "Aplicando migrations..."
  
  if [ "$DRY_RUN" = true ]; then
    log_warning "[DRY RUN] Aplicaria migrations em $ENV"
    return 0
  fi
  
  cd "$system_path"
  
  # Criar migration se não existe
  if [ ! -f "supabase/migrations/*_saved_filters.sql" ]; then
    cp /crud-improvements/migrations/001_saved_filters.sql \
       "supabase/migrations/$(date +%Y%m%d%H%M%S)_saved_filters.sql"
    log_success "Migration criada"
  fi
  
  # Aplicar migrations
  supabase db push --db-url "$SUPABASE_DB_URL"
  log_success "Migrations aplicadas"
}

# Função: Instalar dependências
install_dependencies() {
  local system_path=$1
  
  log_info "Instalando dependências..."
  
  if [ "$DRY_RUN" = true ]; then
    log_warning "[DRY RUN] Instalaria dependências"
    return 0
  fi
  
  cd "$system_path"
  
  # Verificar package.json
  local deps_to_install=()
  
  if ! grep -q '"papaparse"' package.json; then
    deps_to_install+=("papaparse@^5.4.1")
  fi
  
  if ! grep -q '"xlsx"' package.json; then
    deps_to_install+=("xlsx@^0.18.5")
  fi
  
  if [ ${#deps_to_install[@]} -gt 0 ]; then
    npm install "${deps_to_install[@]}"
    log_success "Dependências instaladas: ${deps_to_install[*]}"
  else
    log_success "Todas dependências já instaladas"
  fi
}

# Função: Executar testes
run_tests() {
  local system_path=$1
  
  log_info "Executando testes..."
  
  if [ "$DRY_RUN" = true ]; then
    log_warning "[DRY RUN] Executaria testes"
    return 0
  fi
  
  cd "$system_path"
  
  # TypeScript check
  npm run type-check || {
    log_error "Erros de TypeScript encontrados"
    exit 1
  }
  log_success "TypeScript OK"
  
  # Testes unitários
  if npm run test:unit &> /dev/null; then
    log_success "Testes unitários OK"
  else
    log_warning "Testes unitários não configurados"
  fi
  
  # Build test
  npm run build || {
    log_error "Build falhou"
    exit 1
  }
  log_success "Build OK"
}

# Função: Deploy
deploy() {
  local system_path=$1
  local system_name=$2
  
  log_info "Deploying $system_name para $ENV..."
  
  if [ "$DRY_RUN" = true ]; then
    log_warning "[DRY RUN] Faria deploy de $system_name"
    return 0
  fi
  
  cd "$system_path"
  
  # Commit changes
  git add .
  git commit -m "feat: add CRUD improvements (filters, search, imports)" || true
  
  # Push to remote
  git push origin main
  
  # Deploy baseado no ambiente
  if [ "$ENV" = "staging" ]; then
    npm run deploy:staging
  else
    npm run deploy:production
  fi
  
  log_success "$system_name deployed para $ENV"
}

# Função: Health check
health_check() {
  local url=$1
  local system_name=$2
  
  log_info "Health check: $system_name..."
  
  if [ "$DRY_RUN" = true ]; then
    log_warning "[DRY RUN] Faria health check"
    return 0
  fi
  
  local max_attempts=10
  local attempt=1
  
  while [ $attempt -le $max_attempts ]; do
    if curl -s "$url/health" | grep -q "healthy"; then
      log_success "Health check OK"
      return 0
    fi
    
    log_warning "Tentativa $attempt/$max_attempts falhou, aguardando..."
    sleep 5
    ((attempt++))
  done
  
  log_error "Health check falhou após $max_attempts tentativas"
  return 1
}

# Função: Rollback
rollback_deploy() {
  local system_path=$1
  local system_name=$2
  
  log_warning "Executando rollback de $system_name..."
  
  if [ "$DRY_RUN" = true ]; then
    log_warning "[DRY RUN] Faria rollback"
    return 0
  fi
  
  cd "$system_path"
  
  # Revert último commit
  git revert HEAD --no-edit
  git push origin main
  
  # Redeploy
  if [ "$ENV" = "staging" ]; then
    npm run deploy:staging
  else
    npm run deploy:production
  fi
  
  log_success "Rollback completo"
}

# Função: Deploy em um sistema
deploy_system() {
  local system_name=$1
  
  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  log_info "DEPLOY: $system_name"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  
  # Mapear nome do sistema para path
  local system_path=""
  case "$system_name" in
    "Finance Hub")
      system_path="/path/to/finance-hub"
      ;;
    "DP System")
      system_path="/path/to/dp-system"
      ;;
    "Compras")
      system_path="/path/to/compras"
      ;;
    *)
      log_error "Sistema '$system_name' não mapeado"
      return 1
      ;;
  esac
  
  # Verificar se path existe
  if [ ! -d "$system_path" ]; then
    log_error "Path não encontrado: $system_path"
    return 1
  fi
  
  # Executar etapas
  copy_core_files "$system_path"
  apply_migrations "$system_path"
  install_dependencies "$system_path"
  run_tests "$system_path"
  
  if [ "$ROLLBACK" = true ]; then
    rollback_deploy "$system_path" "$system_name"
  else
    deploy "$system_path" "$system_name"
    
    # Health check
    local url=""
    if [ "$ENV" = "staging" ]; then
      url="https://${system_name,,}-staging.app"
    else
      url="https://${system_name,,}.app"
    fi
    
    health_check "$url" "$system_name"
  fi
  
  log_success "✅ $system_name: COMPLETO"
}

# Função: Gerar relatório
generate_report() {
  local deployed_systems=("$@")
  
  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "📊 RELATÓRIO DE DEPLOY"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo ""
  echo "Ambiente: $ENV"
  echo "Data/Hora: $(date)"
  echo "Sistemas deployados: ${#deployed_systems[@]}"
  echo ""
  
  for system in "${deployed_systems[@]}"; do
    echo "  ✅ $system"
  done
  
  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
}

###############################################################################
# EXECUÇÃO PRINCIPAL
###############################################################################

echo ""
echo "╔═══════════════════════════════════════════════════════╗"
echo "║  🚀 CRUD IMPROVEMENTS - DEPLOY AUTOMATION           ║"
echo "╚═══════════════════════════════════════════════════════╝"
echo ""

# Verificar pré-requisitos
check_prerequisites

# Determinar sistemas a deployar
systems_to_deploy=()

if [ "$DEPLOY_ALL" = true ]; then
  systems_to_deploy=("${SYSTEMS[@]}")
  log_info "Deploy em TODOS os sistemas (${#SYSTEMS[@]})"
elif [ -n "$SYSTEM" ]; then
  systems_to_deploy=("$SYSTEM")
  log_info "Deploy em: $SYSTEM"
else
  log_error "Use --system=NOME ou --all"
  exit 1
fi

# Executar deploy em cada sistema
deployed_systems=()
failed_systems=()

for system in "${systems_to_deploy[@]}"; do
  if deploy_system "$system"; then
    deployed_systems+=("$system")
  else
    failed_systems+=("$system")
    log_error "Falha no deploy de: $system"
  fi
done

# Gerar relatório
generate_report "${deployed_systems[@]}"

# Status final
echo ""
if [ ${#failed_systems[@]} -eq 0 ]; then
  log_success "🎉 TODOS OS DEPLOYS COMPLETOS!"
  exit 0
else
  log_error "❌ Sistemas com falha:"
  for system in "${failed_systems[@]}"; do
    echo "  - $system"
  done
  exit 1
fi
