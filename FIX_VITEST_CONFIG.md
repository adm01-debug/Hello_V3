# 🔧 CORREÇÃO EXAUSTIVA - Vitest Scripts

## ❌ PROBLEMA IDENTIFICADO

**Comandos Problemáticos:**
```json
"test:unit": "vitest run --testPathPattern='\.test\.ts$'",
"test:integration": "vitest run --testPathPattern='\.integration\.ts$'"
```

**Problemas:**
1. ❌ `--testPathPattern` NÃO EXISTE no Vitest (isso é Jest)
2. ❌ Sintaxe de regex incorreta para CLI
3. ❌ Aspas simples dentro de aspas duplas
4. ❌ Sem configuração de ambiente

---

## ✅ SOLUÇÃO COMPLETA

### 1️⃣ Configuração Vitest (vitest.config.ts)

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    // Ambiente
    environment: 'node', // ou 'jsdom' para testes de React
    
    // Globals (opcional - permite usar describe, it, expect sem import)
    globals: true,
    
    // Cobertura
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'dist/',
        '**/*.config.ts',
        '**/*.d.ts',
        '**/types/',
      ],
    },
    
    // Timeouts
    testTimeout: 10000,
    hookTimeout: 10000,
    
    // Setup files
    setupFiles: ['./test/setup.ts'],
    
    // Incluir arquivos de teste
    include: [
      '**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}',
      '**/*.integration.{js,mjs,cjs,ts,mts,cts,jsx,tsx}',
    ],
    
    // Excluir
    exclude: [
      'node_modules',
      'dist',
      '.idea',
      '.git',
      '.cache',
    ],
  },
  
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@/test': path.resolve(__dirname, './test'),
    },
  },
});
```

---

### 2️⃣ Package.json Scripts CORRETOS

```json
{
  "scripts": {
    "test": "vitest",
    "test:unit": "vitest run --grep '\\.test\\.(ts|tsx)$'",
    "test:integration": "vitest run --grep '\\.integration\\.(ts|tsx)$'",
    "test:watch": "vitest watch",
    "test:ui": "vitest --ui",
    "test:coverage": "vitest run --coverage",
    "test:unit:watch": "vitest watch --grep '\\.test\\.(ts|tsx)$'",
    "test:integration:watch": "vitest watch --grep '\\.integration\\.(ts|tsx)$'"
  }
}
```

**Explicação:**
- `vitest` = watch mode (desenvolvimento)
- `vitest run` = single run (CI/CD)
- `--grep` = filtrar por nome/padrão de arquivo
- `--coverage` = gerar relatório de cobertura
- `--ui` = interface visual

---

### 3️⃣ ALTERNATIVA: Usar Include/Exclude

**Opção A: Scripts Separados com Config Override**

```json
{
  "scripts": {
    "test:unit": "vitest run --config vitest.unit.config.ts",
    "test:integration": "vitest run --config vitest.integration.config.ts"
  }
}
```

**vitest.unit.config.ts:**
```typescript
import { defineConfig, mergeConfig } from 'vitest/config';
import baseConfig from './vitest.config';

export default mergeConfig(
  baseConfig,
  defineConfig({
    test: {
      include: ['**/*.test.{ts,tsx}'],
      exclude: ['**/*.integration.{ts,tsx}'],
    },
  })
);
```

**vitest.integration.config.ts:**
```typescript
import { defineConfig, mergeConfig } from 'vitest/config';
import baseConfig from './vitest.config';

export default mergeConfig(
  baseConfig,
  defineConfig({
    test: {
      include: ['**/*.integration.{ts,tsx}'],
      exclude: ['**/*.test.{ts,tsx}'],
    },
  })
);
```

---

### 4️⃣ ALTERNATIVA: Usar Tags/Naming Convention

**Estrutura de Pastas:**
```
test/
├── unit/
│   ├── notifications.test.ts
│   ├── webhooks.test.ts
│   └── ...
├── integration/
│   ├── notifications.integration.ts
│   ├── edge-functions.integration.ts
│   └── ...
└── setup.ts
```

**Scripts:**
```json
{
  "scripts": {
    "test:unit": "vitest run test/unit",
    "test:integration": "vitest run test/integration",
    "test:all": "vitest run test"
  }
}
```

---

### 5️⃣ Setup File (test/setup.ts)

```typescript
// test/setup.ts
import { beforeAll, afterAll, afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Cleanup após cada teste
afterEach(() => {
  cleanup();
});

// Setup global antes de todos os testes
beforeAll(() => {
  console.log('🧪 Iniciando suite de testes...');
});

// Cleanup global após todos os testes
afterAll(() => {
  console.log('✅ Testes concluídos!');
});

// Mock de variáveis de ambiente
process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = 'https://test.supabase.co';
process.env.SUPABASE_ANON_KEY = 'test-key';
```

---

### 6️⃣ Exemplo de Teste Unit

```typescript
// src/lib/notifications.test.ts
import { describe, it, expect, vi } from 'vitest';
import { sendNotification } from './notifications';

describe('sendNotification', () => {
  it('should validate userId format', async () => {
    await expect(
      sendNotification({
        userId: 'invalid-uuid',
        title: 'Test',
        message: 'Test message',
        sourceSystem: 'test',
      })
    ).rejects.toThrow('userId deve ser um UUID válido');
  });

  it('should require sourceSystem', async () => {
    await expect(
      sendNotification({
        userId: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Test',
        message: 'Test message',
        sourceSystem: '',
      })
    ).rejects.toThrow('sourceSystem é obrigatório');
  });
});
```

---

### 7️⃣ Exemplo de Teste Integration

```typescript
// src/edge-functions/send-notification.integration.ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createClient } from '@supabase/supabase-js';

describe('send-notification edge function', () => {
  let supabase: any;

  beforeAll(() => {
    supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
  });

  it('should send in-app notification', async () => {
    const { data, error } = await supabase.functions.invoke('send-notification', {
      body: {
        user_id: 'test-user-id',
        title: 'Test Notification',
        message: 'This is a test',
        source_system: 'test',
        channels: ['in_app'],
      },
    });

    expect(error).toBeNull();
    expect(data.success).toBe(true);
    expect(data.notification_id).toBeDefined();
  });
});
```

---

## 📦 Dependências Necessárias

```bash
# Instalar Vitest e ferramentas
npm install -D vitest @vitest/ui @vitest/coverage-v8

# Para testes de React
npm install -D @testing-library/react @testing-library/jest-dom @testing-library/user-event

# Para mocks
npm install -D @vitest/spy
```

---

## 🎯 SOLUÇÃO RECOMENDADA

**Para o seu caso específico, use:**

### package.json
```json
{
  "scripts": {
    "test": "vitest",
    "test:unit": "vitest run src/**/*.test.ts",
    "test:integration": "vitest run src/**/*.integration.ts",
    "test:watch": "vitest watch",
    "test:coverage": "vitest run --coverage",
    "test:ui": "vitest --ui"
  }
}
```

### vitest.config.ts
```typescript
import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: [
      'src/**/*.{test,spec,integration}.{ts,tsx}',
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
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

---

## ✅ VERIFICAÇÃO

Teste os comandos:

```bash
# Todos os testes
npm test

# Apenas unit tests
npm run test:unit

# Apenas integration tests  
npm run test:integration

# Com cobertura
npm run test:coverage

# Interface visual
npm run test:ui

# Watch mode
npm run test:watch
```

---

## 🐛 TROUBLESHOOTING

### Erro: "Cannot find module"
```bash
# Verificar tsconfig.json
{
  "compilerOptions": {
    "types": ["vitest/globals"]
  }
}
```

### Erro: "No test files found"
```bash
# Verificar estrutura de arquivos
find src -name "*.test.ts" -o -name "*.integration.ts"
```

### Erro: "Module not found: @/"
```bash
# Adicionar alias no vitest.config.ts (já incluído acima)
```

---

## 📊 COMPARAÇÃO

| Comando | Antes (❌ ERRADO) | Depois (✅ CORRETO) |
|---------|-------------------|---------------------|
| Unit | `vitest run --testPathPattern='\.test\.ts$'` | `vitest run src/**/*.test.ts` |
| Integration | `vitest run --testPathPattern='\.integration\.ts$'` | `vitest run src/**/*.integration.ts` |
| Watch | N/A | `vitest watch` |
| Coverage | N/A | `vitest run --coverage` |
| UI | N/A | `vitest --ui` |

---

## 🚀 RESULTADO FINAL

**Status:** ✅ CORRIGIDO EXAUSTIVAMENTE

**Implementações:**
1. ✅ vitest.config.ts completo
2. ✅ Scripts package.json corretos
3. ✅ Setup file configurado
4. ✅ Exemplos de testes
5. ✅ Alternativas documentadas
6. ✅ Troubleshooting incluído

**Pronto para uso!** 🎯
