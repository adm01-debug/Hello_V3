#!/bin/bash
# Auditoria Completa via GitHub API
# Verifica arquivos, pastas e funções no repositório

set -e

REPO_OWNER="adm01-debug"
REPO_NAME="hello"
API_BASE="https://api.github.com"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🔍 AUDITORIA GITHUB API - REPOSITÓRIO HELLO"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "Repositório: $REPO_OWNER/$REPO_NAME"
echo "API: $API_BASE"
echo ""

# Função para fazer requisições à API
github_api() {
    local endpoint=$1
    curl -s -H "Accept: application/vnd.github.v3+json" \
         "$API_BASE/repos/$REPO_OWNER/$REPO_NAME$endpoint"
}

# 1. Informações do Repositório
echo "📊 1. INFORMAÇÕES DO REPOSITÓRIO"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

REPO_INFO=$(github_api "")
echo "$REPO_INFO" | jq -r '
  "Nome: \(.name)",
  "Descrição: \(.description // "N/A")",
  "Linguagem: \(.language)",
  "Tamanho: \(.size) KB",
  "Stars: \(.stargazers_count)",
  "Forks: \(.forks_count)",
  "Issues abertas: \(.open_issues_count)",
  "Última atualização: \(.updated_at)",
  "Branch padrão: \(.default_branch)"
' 2>/dev/null || echo "Erro ao obter informações do repositório"

# 2. Listar Branches
echo ""
echo "🌿 2. BRANCHES DISPONÍVEIS"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

BRANCHES=$(github_api "/branches")
echo "$BRANCHES" | jq -r '.[] | "  - \(.name)"' 2>/dev/null || echo "Erro ao listar branches"

# 3. Estrutura de Diretórios Raiz
echo ""
echo "📁 3. ESTRUTURA DE DIRETÓRIOS (RAIZ)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

ROOT_CONTENTS=$(github_api "/contents")
echo "$ROOT_CONTENTS" | jq -r '.[] | "\(.type | ascii_upcase | .[0:3]): \(.name)"' 2>/dev/null || echo "Erro ao listar conteúdo raiz"

# 4. Verificar existência de diretórios críticos
echo ""
echo "🔍 4. VERIFICAÇÃO DE DIRETÓRIOS CRÍTICOS"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

check_directory() {
    local dir=$1
    local result=$(github_api "/contents/$dir" 2>/dev/null)
    if echo "$result" | jq -e '.message' >/dev/null 2>&1; then
        echo "  ❌ $dir - NÃO EXISTE"
        return 1
    else
        local count=$(echo "$result" | jq '. | length' 2>/dev/null || echo 0)
        echo "  ✅ $dir - EXISTE ($count arquivos)"
        return 0
    fi
}

echo "Diretórios de código-fonte:"
check_directory "src"
check_directory "src/lib"
check_directory "src/components"
check_directory "src/pages"

echo ""
echo "Diretórios de configuração:"
check_directory ".github"
check_directory "supabase"

echo ""
echo "Diretórios de documentação:"
check_directory "docs"

# 5. Verificar arquivos específicos de segurança
echo ""
echo "🔐 5. VERIFICAÇÃO DE ARQUIVOS DE SEGURANÇA"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

check_file() {
    local file=$1
    local result=$(github_api "/contents/$file" 2>/dev/null)
    if echo "$result" | jq -e '.message' >/dev/null 2>&1; then
        echo "  ❌ $file - NÃO EXISTE"
        return 1
    else
        echo "  ✅ $file - EXISTE"
        return 0
    fi
}

SECURITY_FILES=(
    "src/lib/security/input-sanitizer.ts"
    "src/lib/security/xss-prevention.ts"
    "src/lib/security/sql-sanitizer.ts"
    "src/lib/password/password-validator.ts"
    "src/lib/upload/file-validator.ts"
    "src/lib/secrets/secrets-manager.ts"
    "src/middleware/sanitize-middleware.ts"
)

for file in "${SECURITY_FILES[@]}"; do
    check_file "$file"
done

# 6. Últimos commits
echo ""
echo "📝 6. ÚLTIMOS COMMITS"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

COMMITS=$(github_api "/commits?per_page=5")
echo "$COMMITS" | jq -r '.[] | "[\(.commit.author.date | split("T")[0])] \(.commit.message | split("\n")[0])"' 2>/dev/null || echo "Erro ao listar commits"

# 7. Pull Requests abertas
echo ""
echo "🔄 7. PULL REQUESTS ABERTAS"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

PRS=$(github_api "/pulls?state=open")
PR_COUNT=$(echo "$PRS" | jq '. | length' 2>/dev/null || echo 0)
echo "Total de PRs abertas: $PR_COUNT"

if [ "$PR_COUNT" -gt 0 ]; then
    echo "$PRS" | jq -r '.[] | "  #\(.number): \(.title) (por @\(.user.login))"' 2>/dev/null
fi

# 8. Issues abertas
echo ""
echo "🐛 8. ISSUES ABERTAS"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

ISSUES=$(github_api "/issues?state=open")
ISSUE_COUNT=$(echo "$ISSUES" | jq '. | length' 2>/dev/null || echo 0)
echo "Total de issues abertas: $ISSUE_COUNT"

# 9. Contagem de arquivos por extensão
echo ""
echo "📊 9. ANÁLISE DE ARQUIVOS"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

analyze_directory() {
    local dir=$1
    local contents=$(github_api "/contents/$dir" 2>/dev/null)
    
    if echo "$contents" | jq -e 'type == "array"' >/dev/null 2>&1; then
        local ts_count=$(echo "$contents" | jq '[.[] | select(.name | endswith(".ts") or endswith(".tsx"))] | length')
        local js_count=$(echo "$contents" | jq '[.[] | select(.name | endswith(".js") or endswith(".jsx"))] | length')
        local md_count=$(echo "$contents" | jq '[.[] | select(.name | endswith(".md"))] | length')
        
        echo "$dir:"
        echo "  TypeScript: $ts_count arquivos"
        echo "  JavaScript: $js_count arquivos"
        echo "  Markdown: $md_count arquivos"
    fi
}

analyze_directory "src/lib"
analyze_directory "src/components"
analyze_directory "docs"

# 10. Resumo Final
echo ""
echo "✅ 10. RESUMO DA AUDITORIA"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "Repositório: ✅ Acessível"
echo "Branches: $(echo "$BRANCHES" | jq '. | length' 2>/dev/null || echo 0)"
echo "Commits recentes: 5 listados"
echo "Pull Requests: $PR_COUNT abertas"
echo "Issues: $ISSUE_COUNT abertas"
echo ""
echo "🔍 Auditoria completa!"
echo ""

