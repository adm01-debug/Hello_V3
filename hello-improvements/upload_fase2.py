#!/usr/bin/env python3
import os
import sys
import json
import base64
import requests
from pathlib import Path

TOKEN = "github_pat_REMOVIDO_NA_TRIAGEM"
REPO_OWNER = "adm01-debug"
REPO_NAME = "hello"
BRANCH = "main"

class GitHubUploader:
    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update({
            'Authorization': f'token {TOKEN}',
            'Accept': 'application/vnd.github.v3+json'
        })
        self.base_url = f'https://api.github.com/repos/{REPO_OWNER}/{REPO_NAME}'
        self.uploaded = 0
        self.failed = 0
        self.skipped = 0
        
    def get_file_sha(self, path):
        url = f'{self.base_url}/contents/{path}'
        try:
            response = self.session.get(url, params={'ref': BRANCH})
            if response.status_code == 200:
                return response.json().get('sha')
        except:
            pass
        return None
    
    def upload_file(self, local_path, github_path, message):
        try:
            with open(local_path, 'rb') as f:
                content = base64.b64encode(f.read()).decode('utf-8')
            
            sha = self.get_file_sha(github_path)
            
            data = {
                'message': message,
                'content': content,
                'branch': BRANCH
            }
            
            if sha:
                data['sha'] = sha
                action = "Atualizado"
            else:
                action = "Criado"
            
            url = f'{self.base_url}/contents/{github_path}'
            response = self.session.put(url, json=data)
            
            if response.status_code in [200, 201]:
                print(f'  ✅ {action}: {github_path}')
                self.uploaded += 1
                return True
            else:
                print(f'  ❌ Erro {response.status_code}: {github_path}')
                self.failed += 1
                return False
                
        except Exception as e:
            print(f'  ❌ Exceção: {github_path} - {str(e)[:50]}')
            self.failed += 1
            return False
    
    def upload_directory(self, local_dir, github_dir, category):
        print(f'\n📁 Uploading {category}: {github_dir}/')
        
        local_path = Path(local_dir)
        if not local_path.exists():
            print(f'  ⚠️  Diretório não existe: {local_dir}')
            self.skipped += 1
            return
        
        files = list(local_path.rglob('*'))
        files = [f for f in files if f.is_file()]
        
        if not files:
            print(f'  ⚠️  Nenhum arquivo encontrado')
            self.skipped += 1
            return
        
        print(f'  📊 {len(files)} arquivos para upload')
        
        for file_path in sorted(files):
            relative_path = file_path.relative_to(local_path)
            github_path = f'{github_dir}/{relative_path}'.replace('\\', '/')
            
            message = f'feat({category.lower()}): add {relative_path.name}'
            self.upload_file(str(file_path), github_path, message)
    
    def stats(self):
        print(f'\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
        print(f'📊 ESTATÍSTICAS FASE 2')
        print(f'━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
        print(f'✅ Uploadados: {self.uploaded}')
        print(f'❌ Falharam: {self.failed}')
        print(f'⚠️  Pulados: {self.skipped}')
        print(f'━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n')

if __name__ == '__main__':
    uploader = GitHubUploader()
    
    print('🎯 CATEGORIA 3: FEATURES')
    print('=' * 60)
    
    uploader.upload_directory('src/lib/notifications', 'src/lib/notifications', 'features')
    uploader.upload_directory('src/lib/search', 'src/lib/search', 'features')
    uploader.upload_directory('src/lib/export', 'src/lib/export', 'features')
    uploader.upload_directory('src/lib/import', 'src/lib/import', 'features')
    uploader.upload_directory('src/lib/analytics', 'src/lib/analytics', 'features')
    uploader.upload_directory('src/lib/i18n', 'src/lib/i18n', 'features')
    
    uploader.upload_directory('src/components/notifications', 'src/components/notifications', 'features')
    uploader.upload_directory('src/components/charts', 'src/components/charts', 'features')
    uploader.upload_directory('src/components/onboarding', 'src/components/onboarding', 'features')
    
    print('\n🧪 CATEGORIA 4: TESTES')
    print('=' * 60)
    
    uploader.upload_directory('src/__tests__', 'src/__tests__', 'tests')
    uploader.upload_directory('e2e', 'e2e', 'tests')
    uploader.upload_directory('security-tests', 'security-tests', 'tests')
    uploader.upload_directory('performance-tests', 'performance-tests', 'tests')
    
    print('\n📚 CATEGORIA 5: DOCUMENTAÇÃO')
    print('=' * 60)
    
    uploader.upload_directory('docs', 'docs', 'docs')
    
    # Arquivos raiz
    for file in ['SECURITY.md', 'CHANGELOG.md', 'Dockerfile', 'docker-compose.yml', '.dockerignore']:
        if Path(file).exists():
            uploader.upload_file(file, file, f'docs: add {file}')
    
    print('\n🏗️ CATEGORIA 6: INFRAESTRUTURA')
    print('=' * 60)
    
    uploader.upload_directory('scripts', 'scripts', 'infra')
    uploader.upload_directory('monitoring', 'monitoring', 'infra')
    uploader.upload_directory('k8s', 'k8s', 'infra')
    uploader.upload_directory('terraform', 'terraform', 'infra')
    
    uploader.stats()
