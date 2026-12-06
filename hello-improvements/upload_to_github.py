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
        """Obter SHA do arquivo se já existir"""
        url = f'{self.base_url}/contents/{path}'
        try:
            response = self.session.get(url, params={'ref': BRANCH})
            if response.status_code == 200:
                return response.json().get('sha')
        except:
            pass
        return None
    
    def upload_file(self, local_path, github_path, message):
        """Upload de arquivo individual via API"""
        try:
            # Ler arquivo
            with open(local_path, 'rb') as f:
                content = base64.b64encode(f.read()).decode('utf-8')
            
            # Verificar se arquivo já existe
            sha = self.get_file_sha(github_path)
            
            # Preparar payload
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
            
            # Fazer upload
            url = f'{self.base_url}/contents/{github_path}'
            response = self.session.put(url, json=data)
            
            if response.status_code in [200, 201]:
                print(f'  ✅ {action}: {github_path}')
                self.uploaded += 1
                return True
            else:
                print(f'  ❌ Erro {response.status_code}: {github_path}')
                print(f'     {response.json().get("message", "Erro desconhecido")}')
                self.failed += 1
                return False
                
        except Exception as e:
            print(f'  ❌ Exceção: {github_path} - {str(e)}')
            self.failed += 1
            return False
    
    def upload_directory(self, local_dir, github_dir, category):
        """Upload de diretório completo"""
        print(f'\n📁 Uploading {category}: {github_dir}/')
        
        local_path = Path(local_dir)
        if not local_path.exists():
            print(f'  ⚠️  Diretório não existe: {local_dir}')
            self.skipped += 1
            return
        
        files = list(local_path.rglob('*'))
        files = [f for f in files if f.is_file()]
        
        if not files:
            print(f'  ⚠️  Nenhum arquivo encontrado em {local_dir}')
            self.skipped += 1
            return
        
        print(f'  📊 {len(files)} arquivos para upload')
        
        for file_path in sorted(files):
            relative_path = file_path.relative_to(local_path)
            github_path = f'{github_dir}/{relative_path}'.replace('\\', '/')
            
            message = f'feat({category.lower()}): add {relative_path.name}'
            self.upload_file(str(file_path), github_path, message)
    
    def stats(self):
        """Estatísticas de upload"""
        print(f'\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
        print(f'📊 ESTATÍSTICAS DE UPLOAD')
        print(f'━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
        print(f'✅ Uploadados: {self.uploaded}')
        print(f'❌ Falharam: {self.failed}')
        print(f'⚠️  Pulados: {self.skipped}')
        print(f'📈 Total: {self.uploaded + self.failed + self.skipped}')
        print(f'━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n')

if __name__ == '__main__':
    uploader = GitHubUploader()
    
    print('🔐 CATEGORIA 1: SEGURANÇA (Prioridade CRÍTICA)')
    print('=' * 60)
    
    # Security
    uploader.upload_directory('src/lib/security', 'src/lib/security', 'security')
    uploader.upload_directory('src/lib/password', 'src/lib/password', 'security')
    uploader.upload_directory('src/lib/upload', 'src/lib/upload', 'security')
    uploader.upload_directory('src/lib/secrets', 'src/lib/secrets', 'security')
    uploader.upload_directory('src/lib/mfa', 'src/lib/mfa', 'security')
    uploader.upload_directory('src/lib/session', 'src/lib/session', 'security')
    uploader.upload_directory('src/lib/audit', 'src/lib/audit', 'security')
    uploader.upload_directory('src/middleware', 'src/middleware', 'security')
    
    print('\n⚡ CATEGORIA 2: PERFORMANCE (Prioridade ALTA)')
    print('=' * 60)
    
    # Performance
    uploader.upload_directory('src/router', 'src/router', 'performance')
    uploader.upload_directory('src/lib/cache', 'src/lib/cache', 'performance')
    uploader.upload_directory('src/lib/performance', 'src/lib/performance', 'performance')
    uploader.upload_directory('src/lib/pwa', 'src/lib/pwa', 'performance')
    uploader.upload_directory('src/workers', 'src/workers', 'performance')
    
    # Componentes performance
    uploader.upload_directory('src/components/lazy', 'src/components/lazy', 'performance')
    uploader.upload_directory('src/components/virtual', 'src/components/virtual', 'performance')
    
    # SQL
    uploader.upload_directory('supabase/query-analysis', 'supabase/query-analysis', 'performance')
    
    uploader.stats()
