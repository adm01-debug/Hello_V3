#!/usr/bin/env python3
import requests
import sys
from pathlib import Path

TOKEN = "github_pat_REMOVIDO_NA_TRIAGEM"
REPO_OWNER = "adm01-debug"
REPO_NAME = "hello"
BRANCH = "main"

class GitHubAuditor:
    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update({
            'Authorization': f'token {TOKEN}',
            'Accept': 'application/vnd.github.v3+json'
        })
        self.base_url = f'https://api.github.com/repos/{REPO_OWNER}/{REPO_NAME}'
        self.total_verificados = 0
        self.total_existem = 0
        self.total_faltando = 0
        self.arquivos_faltando = []
        
    def check_file(self, path, category):
        """Verifica se arquivo existe no GitHub"""
        self.total_verificados += 1
        
        url = f'{self.base_url}/contents/{path}'
        try:
            response = self.session.get(url, params={'ref': BRANCH})
            
            if response.status_code == 200:
                data = response.json()
                size = data.get('size', 0)
                print(f'  ✅ {path} ({size} bytes)')
                self.total_existem += 1
                return True
            else:
                print(f'  ❌ {path} - NÃO ENCONTRADO')
                self.total_faltando += 1
                self.arquivos_faltando.append((category, path))
                return False
        except Exception as e:
            print(f'  ❌ {path} - ERRO: {str(e)[:30]}')
            self.total_faltando += 1
            self.arquivos_faltando.append((category, path))
            return False
    
    def check_directory(self, path, category):
        """Verifica conteúdo de diretório"""
        url = f'{self.base_url}/contents/{path}'
        try:
            response = self.session.get(url, params={'ref': BRANCH})
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    count = len(data)
                    print(f'  ✅ {path}/ - {count} arquivos')
                    return count
                else:
                    print(f'  ⚠️  {path}/ - não é diretório')
                    return 0
            else:
                print(f'  ❌ {path}/ - NÃO ENCONTRADO')
                return 0
        except Exception as e:
            print(f'  ❌ {path}/ - ERRO: {str(e)[:30]}')
            return 0
    
    def audit_category(self, files, category_name):
        """Audita uma categoria de arquivos"""
        print(f'\n{"="*70}')
        print(f'{category_name}')
        print(f'{"="*70}')
        
        for file_path in files:
            self.check_file(file_path, category_name)
    
    def print_stats(self):
        """Imprime estatísticas finais"""
        print(f'\n{"━"*70}')
        print(f'📊 ESTATÍSTICAS FINAIS DA AUDITORIA')
        print(f'{"━"*70}')
        print(f'✅ Arquivos existentes: {self.total_existem}')
        print(f'❌ Arquivos faltando: {self.total_faltando}')
        print(f'📈 Total verificado: {self.total_verificados}')
        
        if self.total_verificados > 0:
            taxa = (self.total_existem / self.total_verificados) * 100
            print(f'📊 Taxa de sucesso: {taxa:.1f}%')
        
        if self.arquivos_faltando:
            print(f'\n⚠️  ARQUIVOS FALTANDO ({len(self.arquivos_faltando)}):')
            for categoria, arquivo in self.arquivos_faltando:
                print(f'  [{categoria}] {arquivo}')
        else:
            print(f'\n🎉 TODOS OS ARQUIVOS FORAM UPADOS COM SUCESSO!')
        
        print(f'{"━"*70}\n')

if __name__ == '__main__':
    auditor = GitHubAuditor()
    
    print('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
    print('🔍 AUDITORIA COMPLETA - REPOSITÓRIO HELLO')
    print('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
    
    # 1. SEGURANÇA (30 arquivos esperados)
    security_files = [
        'src/lib/security/input-sanitizer.ts',
        'src/lib/security/xss-prevention.ts',
        'src/lib/security/sql-sanitizer.ts',
        'src/lib/security/https-enforcer.ts',
        'src/lib/security/hsts-headers.ts',
        'src/lib/security/csrf-token.ts',
        'src/lib/password/password-policy.ts',
        'src/lib/password/password-validator.ts',
        'src/lib/password/password-strength.ts',
        'src/lib/password/password-history.ts',
        'src/lib/upload/file-validator.ts',
        'src/lib/upload/mime-checker.ts',
        'src/lib/secrets/secrets-manager.ts',
        'src/lib/secrets/secrets-encryption.ts',
        'src/lib/mfa/mfa-service.ts',
        'src/lib/mfa/totp-generator.ts',
        'src/lib/session/session-manager.ts',
        'src/lib/audit/audit-logger.ts',
        'src/middleware/sanitize-middleware.ts',
        'src/middleware/security-headers.ts',
    ]
    auditor.audit_category(security_files, '🔐 SEGURANÇA')
    
    # 2. PERFORMANCE (20 arquivos esperados)
    performance_files = [
        'src/router/lazy-routes.ts',
        'src/lib/cache/redis-client.ts',
        'src/lib/cache/cache-invalidator.ts',
        'src/lib/cache/etag-handler.ts',
        'src/lib/cache/swr-strategy.ts',
        'src/lib/cache/react-query-config.ts',
        'src/lib/performance/render-profiler.ts',
        'src/lib/pwa/offline-handler.ts',
        'src/workers/audio-processor.worker.ts',
        'src/components/lazy/LazyDataTable.tsx',
        'supabase/query-analysis/add-indexes.sql',
        'supabase/query-analysis/slow-queries.sql',
    ]
    auditor.audit_category(performance_files, '⚡ PERFORMANCE')
    
    # 3. FEATURES (15 arquivos esperados)
    features_files = [
        'src/lib/export/excel-exporter.ts',
        'src/lib/i18n/config.ts',
        'src/components/notifications/NotificationCenter.tsx',
        'src/components/charts/LineChart.tsx',
        'src/components/onboarding/WelcomeWizard.tsx',
    ]
    auditor.audit_category(features_files, '🎯 FEATURES')
    
    # 4. TESTES (50 arquivos esperados)
    test_files = [
        'src/__tests__/setup.ts',
        'src/__tests__/factories/user-factory.ts',
        'src/__tests__/factories/call-factory.ts',
        'src/__tests__/integration/call-session-flow.test.ts',
        'src/__tests__/integration/transcription-flow.test.ts',
        'src/__tests__/integration/analysis-flow.test.ts',
        'src/__tests__/integration/api-integration.test.ts',
        'src/__tests__/unit/lib/sanitizer.test.ts',
        'e2e/auth/logout.spec.ts',
        'e2e/auth/signup.spec.ts',
        'e2e/calls/call-details.spec.ts',
        'e2e/calls/list-calls.spec.ts',
        'e2e/transcription/start-transcription.spec.ts',
        'e2e/dashboard.spec.ts',
        'security-tests/xss-tests.ts',
        'performance-tests/lighthouse.config.js',
    ]
    auditor.audit_category(test_files, '🧪 TESTES')
    
    # 5. DOCUMENTAÇÃO (20 arquivos esperados)
    docs_files = [
        'docs/architecture/SYSTEM_ARCHITECTURE.md',
        'docs/development/WORKFLOW.md',
        'docs/development/CONTRIBUTING.md',
        'docs/development/CODE_REVIEW.md',
        'docs/development/GIT_WORKFLOW.md',
        'docs/deployment/DEPLOYMENT_GUIDE.md',
        'docs/backup/BACKUP_STRATEGY.md',
        'docs/api/openapi.yaml',
        'docs/api/API_REFERENCE.md',
        'docs/api/API_EXAMPLES.md',
        'docs/user/USER_MANUAL.md',
        'docs/user/FAQ.md',
        'docs/troubleshooting/COMMON_ISSUES.md',
        'docs/troubleshooting/ERROR_CODES.md',
        'docs/legal/PRIVACY_POLICY.md',
        'docs/legal/TERMS_OF_SERVICE.md',
        'docs/runbooks/INCIDENT_RESPONSE.md',
        'docs/releases/VERSION_HISTORY.md',
        'docs/adr/0001-use-react.md',
        'SECURITY.md',
        'CHANGELOG.md',
    ]
    auditor.audit_category(docs_files, '📚 DOCUMENTAÇÃO')
    
    # 6. INFRAESTRUTURA (15 arquivos esperados)
    infra_files = [
        'Dockerfile',
        'docker-compose.yml',
        '.dockerignore',
        'scripts/backup/backup-database.sh',
        'scripts/backup/verify-backup.sh',
        'scripts/backup/restore-backup.sh',
        'scripts/README.md',
        'monitoring/prometheus/alerts.yml',
        'k8s/deployment.yaml',
        'terraform/main.tf',
    ]
    auditor.audit_category(infra_files, '🏗️ INFRAESTRUTURA')
    
    # Verificar diretórios principais
    print(f'\n{"="*70}')
    print('📁 VERIFICANDO DIRETÓRIOS')
    print(f'{"="*70}')
    
    directories = [
        ('src/lib/security', 'SEGURANÇA'),
        ('src/lib/password', 'SEGURANÇA'),
        ('src/lib/cache', 'PERFORMANCE'),
        ('src/__tests__', 'TESTES'),
        ('e2e', 'TESTES'),
        ('docs', 'DOCUMENTAÇÃO'),
        ('scripts', 'INFRAESTRUTURA'),
    ]
    
    for dir_path, category in directories:
        auditor.check_directory(dir_path, category)
    
    # Estatísticas finais
    auditor.print_stats()
    
    # Exit code
    sys.exit(0 if auditor.total_faltando == 0 else 1)

