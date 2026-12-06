#!/bin/bash
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 🔧 AUTO-FIX VITEST CONFIG
# Corrige configuração Vitest e faz commit/push automático
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

set -e  # Exit on error

echo "🔧 Iniciando correção Vitest..."

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 1. CRIAR vitest.config.ts
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

cat > vitest.config.ts << 'EOF'
import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: [
      'src/**/*.{test,spec}.{ts,tsx}',
      'src/**/*.integration.{ts,tsx}',
    ],
    exclude: [
      'node_modules',
      'dist',
      'coverage',
      '**/*.d.ts',
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.d.ts',
        'src/**/*.config.ts',
        'src/**/types/**',
      ],
    },
    testTimeout: 10000,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
EOF

echo "✅ vitest.config.ts criado"

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 2. ATUALIZAR package.json
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

# Backup
cp package.json package.json.backup

# Usar Node.js para editar JSON corretamente
node << 'NODESCRIPT'
const fs = require('fs');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));

// Corrigir scripts
pkg.scripts = pkg.scripts || {};
pkg.scripts.test = 'vitest';
pkg.scripts['test:unit'] = 'vitest run src/**/*.test.ts';
pkg.scripts['test:integration'] = 'vitest run src/**/*.integration.ts';
pkg.scripts['test:watch'] = 'vitest watch';
pkg.scripts['test:coverage'] = 'vitest run --coverage';
pkg.scripts['test:ui'] = 'vitest --ui';

fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n');
console.log('✅ package.json atualizado');
NODESCRIPT

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 3. CRIAR test/setup.ts
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

mkdir -p test

cat > test/setup.ts << 'EOF'
import { beforeAll, afterAll } from 'vitest';

beforeAll(() => {
  console.log('🧪 Iniciando testes...');
  process.env.NODE_ENV = 'test';
});

afterAll(() => {
  console.log('✅ Testes concluídos!');
});
EOF

echo "✅ test/setup.ts criado"

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 4. VERIFICAR tsconfig.json
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

if [ -f "tsconfig.json" ]; then
  if ! grep -q "vitest/globals" tsconfig.json; then
    echo "⚠️  Adicione 'vitest/globals' aos types no tsconfig.json"
  fi
fi

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 5. GIT COMMIT & PUSH
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

echo ""
echo "📦 Arquivos modificados:"
git status --short

echo ""
read -p "Fazer commit e push? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
  git add vitest.config.ts package.json test/setup.ts
  git commit -m "fix: corrigir configuração Vitest

- Adicionar vitest.config.ts completo
- Corrigir scripts package.json (remover --testPathPattern)
- Adicionar test/setup.ts
- Configurar cobertura e timeouts

Closes: vitest configuration error"
  
  echo ""
  echo "Push para qual branch?"
  read -p "Branch (default: main): " BRANCH
  BRANCH=${BRANCH:-main}
  
  git push origin $BRANCH
  
  echo ""
  echo "✅ CONCLUÍDO!"
  echo "🚀 Mudanças enviadas para GitHub"
else
  echo "❌ Commit cancelado"
  echo "💡 Revise os arquivos e faça commit manual"
fi

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 6. INSTALAR DEPENDÊNCIAS
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

echo ""
read -p "Instalar/atualizar dependências Vitest? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
  npm install -D vitest @vitest/ui @vitest/coverage-v8
  echo "✅ Dependências instaladas"
fi

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# 7. TESTAR
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

echo ""
read -p "Rodar testes agora? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
  npm test
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ CORREÇÃO VITEST COMPLETA!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "Comandos disponíveis:"
echo "  npm test              # Watch mode"
echo "  npm run test:unit     # Apenas unit tests"
echo "  npm run test:integration  # Apenas integration"
echo "  npm run test:coverage # Com cobertura"
echo "  npm run test:ui       # Interface visual"
echo ""
