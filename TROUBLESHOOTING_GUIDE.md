# 🔧 TROUBLESHOOTING GUIDE - CRUD IMPROVEMENTS

Guia completo de resolução de problemas para implementação das melhorias CRUD.

---

## 🔍 ÍNDICE DE PROBLEMAS

1. [Busca Fulltext](#1-busca-fulltext)
2. [Filtros Salvos](#2-filtros-salvos)
3. [Import CSV/Excel](#3-import-csvexcel)
4. [Performance](#4-performance)
5. [Database/Supabase](#5-databasesupabase)
6. [TypeScript/Build](#6-typescriptbuild)
7. [Deploy](#7-deploy)

---

## 1. BUSCA FULLTEXT

### ❌ Problema: "Busca não retorna resultados"

**Sintomas:**
- Digito na busca mas nada aparece
- Console sem erros

**Possíveis Causas e Soluções:**

#### Causa 1: Menos de 2 caracteres
```typescript
// ❌ ERRADO: enabled sempre true
enabled: true

// ✅ CORRETO: só busca com 2+ chars
enabled: searchTerm.length >= 2
```

#### Causa 2: Colunas erradas
```typescript
// Verificar se colunas existem na tabela
const { data } = await supabase
  .from('produtos')
  .select('*')
  .limit(1);

console.log('Colunas disponíveis:', Object.keys(data[0]));
```

#### Causa 3: RLS bloqueando
```sql
-- Testar query diretamente no Supabase Dashboard
SELECT * FROM produtos WHERE nome ILIKE '%teste%' LIMIT 10;

-- Se funciona no dashboard mas não no app, é RLS
-- Verificar policies:
SELECT * FROM pg_policies WHERE tablename = 'produtos';
```

**Solução Definitiva:**
```typescript
// Adicionar logging detalhado
const { data, error } = await supabase
  .from('produtos')
  .select(colunas.join(','))
  .or(/* ... */);

if (error) {
  console.error('Erro na busca:', {
    error,
    tabela,
    colunas,
    searchTerm,
  });
  throw error;
}

console.log(`Busca retornou ${data?.length || 0} resultados`);
```

---

### ❌ Problema: "Busca muito lenta (>2s)"

**Diagnóstico:**
```sql
-- Verificar query plan
EXPLAIN ANALYZE
SELECT * FROM produtos
WHERE nome ILIKE '%teste%' OR codigo ILIKE '%teste%';
```

**Soluções:**

#### Solução 1: Adicionar índices
```sql
-- Índice GIN para full-text search
CREATE INDEX idx_produtos_fulltext ON produtos
USING GIN (to_tsvector('portuguese', nome || ' ' || descricao));

-- Usar na query:
WHERE to_tsvector('portuguese', nome || ' ' || descricao) @@ plainto_tsquery('portuguese', 'termo');
```

#### Solução 2: Limitar resultados
```typescript
// Adicionar limit
.limit(100) // Máximo 100 resultados
```

#### Solução 3: Paginação
```typescript
const { data } = useBuscaFulltextPaginated(
  'produtos',
  searchTerm,
  page,
  20 // 20 por página
);
```

---

### ❌ Problema: "Highlight não funciona com acentos"

**Solução:**
```typescript
export function highlightSearchTerm(text: string, term: string): string {
  if (!term || term.length < 2) return text;
  
  // Normalizar termo (remover acentos)
  const normalizedTerm = term
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  
  // Regex case-insensitive com unicode
  const regex = new RegExp(`(${normalizedTerm})`, 'giu');
  
  return text.replace(regex, '<mark>$1</mark>');
}
```

---

## 2. FILTROS SALVOS

### ❌ Problema: "Filtros não salvam"

**Diagnóstico:**
```typescript
// Adicionar logging
const saveMutation = useMutation({
  mutationFn: async (filter) => {
    console.log('Tentando salvar filtro:', filter);
    
    const { data: { user } } = await supabase.auth.getUser();
    console.log('User ID:', user?.id);
    
    const { data, error } = await supabase
      .from('saved_filters')
      .insert({ /* ... */ });
    
    console.log('Resultado:', { data, error });
    
    if (error) throw error;
    return data;
  },
});
```

**Possíveis Causas:**

#### Causa 1: Tabela não existe
```sql
-- Verificar se tabela existe
SELECT * FROM saved_filters LIMIT 1;

-- Se der erro, criar migration
-- Ver: /migrations/001_saved_filters.sql
```

#### Causa 2: RLS muito restritivo
```sql
-- Verificar policies
SELECT * FROM pg_policies WHERE tablename = 'saved_filters';

-- Deve ter policy para INSERT
CREATE POLICY "Users can create own filters"
ON saved_filters FOR INSERT
WITH CHECK (auth.uid() = user_id);
```

#### Causa 3: Nome duplicado
```typescript
// Erro 23505 = unique constraint violation
onError: (error: any) => {
  if (error.code === '23505') {
    toast.error('Já existe um filtro com esse nome');
  } else {
    toast.error('Erro ao salvar filtro');
    console.error(error);
  }
}
```

---

### ❌ Problema: "Filtro padrão não carrega automaticamente"

**Solução:**
```typescript
// Usar useEffect para aplicar filtro padrão
const { defaultFilter } = useSavedFilters(entityType);

useEffect(() => {
  if (defaultFilter && Object.keys(filtros).length === 0) {
    console.log('Aplicando filtro padrão:', defaultFilter);
    setFiltros(defaultFilter.filters);
  }
}, [defaultFilter?.id]); // Só aplica se ID mudar
```

---

### ❌ Problema: "Múltiplos filtros com is_default = true"

**Causa:** Trigger não está funcionando

**Solução:**
```sql
-- Verificar se trigger existe
SELECT * FROM pg_trigger WHERE tgname = 'ensure_single_default';

-- Recriar trigger
DROP TRIGGER IF EXISTS ensure_single_default ON saved_filters;

CREATE TRIGGER ensure_single_default
BEFORE INSERT OR UPDATE ON saved_filters
FOR EACH ROW
WHEN (NEW.is_default = true)
EXECUTE FUNCTION ensure_single_default_filter();

-- Limpar filtros duplicados manualmente
UPDATE saved_filters
SET is_default = false
WHERE entity_type = 'produtos'
  AND user_id = 'xxx'
  AND id != (
    SELECT id FROM saved_filters
    WHERE entity_type = 'produtos' AND user_id = 'xxx'
    ORDER BY updated_at DESC
    LIMIT 1
  );
```

---

## 3. IMPORT CSV/EXCEL

### ❌ Problema: "Upload não funciona"

**Causa 1: Tipo de arquivo errado**
```typescript
// Validar extensão antes de processar
const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file) return;
  
  const validExtensions = ['.csv', '.xlsx', '.xls'];
  const fileExt = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
  
  if (!validExtensions.includes(fileExt)) {
    toast.error(`Arquivo inválido. Use: ${validExtensions.join(', ')}`);
    return;
  }
  
  // Processar arquivo...
};
```

**Causa 2: Arquivo muito grande**
```typescript
// Limitar tamanho (5MB)
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

if (file.size > MAX_FILE_SIZE) {
  toast.error('Arquivo muito grande. Máximo: 5MB');
  return;
}
```

---

### ❌ Problema: "Encoding errado (caracteres estranhos)"

**Solução:**
```typescript
// Tentar múltiplos encodings
import Papa from 'papaparse';

export async function importCSVWithEncoding(file: File, schema: any) {
  // Tentar UTF-8 primeiro
  try {
    const result = await importCSV(file, schema, { encoding: 'UTF-8' });
    if (result.success.length > 0) return result;
  } catch (e) {
    console.warn('UTF-8 falhou, tentando ISO-8859-1');
  }
  
  // Fallback para ISO-8859-1 (Latin1)
  return importCSV(file, schema, { encoding: 'ISO-8859-1' });
}
```

---

### ❌ Problema: "Validação falhando em campos válidos"

**Exemplo:** Campo "preco" não valida

**Diagnóstico:**
```typescript
// CSV tem: preco = "100,50"
// Schema espera: number

// Solução: usar transformers
export const produtoTransformers = {
  preco: (val: string) => {
    // Remove R$, pontos, espaços
    // Substitui vírgula por ponto
    return parseFloat(val.replace(/[R$\s.]/g, '').replace(',', '.'));
  },
};

// Usar no import
const result = await importCSV(file, schema, {
  transformers: produtoTransformers,
});
```

---

### ❌ Problema: "Import trava em arquivos grandes"

**Solução: Chunking**
```typescript
export async function importCSVChunked<T>(
  file: File,
  schema: z.ZodSchema<T>,
  onImport: (chunk: T[]) => Promise<void>,
  chunkSize = 1000
) {
  return new Promise((resolve) => {
    let chunk: T[] = [];
    
    Papa.parse(file, {
      header: true,
      step: async (row, parser) => {
        try {
          const validated = schema.parse(row.data);
          chunk.push(validated);
          
          // Import chunk quando atingir tamanho
          if (chunk.length >= chunkSize) {
            parser.pause();
            await onImport(chunk);
            chunk = [];
            parser.resume();
          }
        } catch (error) {
          // Log erro mas continua
        }
      },
      complete: async () => {
        // Import último chunk
        if (chunk.length > 0) {
          await onImport(chunk);
        }
        resolve();
      },
    });
  });
}

// Usar:
await importCSVChunked(file, schema, async (chunk) => {
  await supabase.from('produtos').insert(chunk);
  toast.info(`Importados ${chunk.length} registros...`);
}, 500); // Chunks de 500
```

---

## 4. PERFORMANCE

### ❌ Problema: "Página lenta ao carregar"

**Diagnóstico:**
```typescript
// Adicionar performance logging
console.time('Load Produtos');

const { data, isLoading } = useQuery({
  queryKey: ['produtos'],
  queryFn: async () => {
    console.time('Query Supabase');
    const { data } = await supabase.from('produtos').select('*');
    console.timeEnd('Query Supabase');
    return data;
  },
});

useEffect(() => {
  if (!isLoading) {
    console.timeEnd('Load Produtos');
  }
}, [isLoading]);
```

**Soluções:**

#### 1. Pagination Server-side
```typescript
const { data } = useQuery({
  queryKey: ['produtos', page],
  queryFn: async () => {
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    
    const { data } = await supabase
      .from('produtos')
      .select('*', { count: 'exact' })
      .range(from, to);
    
    return data;
  },
});
```

#### 2. Select apenas colunas necessárias
```typescript
// ❌ ERRADO: select tudo
.select('*')

// ✅ CORRETO: select apenas o necessário
.select('id, nome, preco, estoque')
```

#### 3. Cache mais agressivo
```typescript
staleTime: 5 * 60 * 1000, // 5 minutos
cacheTime: 10 * 60 * 1000, // 10 minutos
```

---

### ❌ Problema: "Memory leak / página trava após uso prolongado"

**Diagnóstico:**
```typescript
// Verificar subscriptions não canceladas
useEffect(() => {
  const subscription = supabase
    .channel('produtos')
    .on('postgres_changes', { /* ... */ }, handler)
    .subscribe();
  
  // ✅ IMPORTANTE: cleanup
  return () => {
    subscription.unsubscribe();
  };
}, []);
```

**Solução para React Query:**
```typescript
// Limpar cache periodicamente
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      cacheTime: 5 * 60 * 1000, // 5min
      gcTime: 10 * 60 * 1000, // GC após 10min
    },
  },
});
```

---

## 5. DATABASE/SUPABASE

### ❌ Problema: "RLS bloqueando queries legítimas"

**Diagnóstico:**
```sql
-- Testar query como user específico
SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claims" = '{"sub": "user-id-aqui"}';

SELECT * FROM produtos LIMIT 10;
-- Se funciona, RLS está OK
-- Se falha, policy está errada
```

**Solução:**
```sql
-- Policy mais permissiva (se apropriado)
CREATE POLICY "Users can view all products"
ON produtos FOR SELECT
USING (true); -- ⚠️ Cuidado: permite tudo

-- Ou policy baseada em role
USING (
  CASE
    WHEN current_setting('request.jwt.claims', true)::json->>'role' = 'admin'
    THEN true
    ELSE /* condição específica */
  END
);
```

---

### ❌ Problema: "Error: relation does not exist"

**Causa:** Tabela não criada ou migration não aplicada

**Solução:**
```bash
# Verificar migrations pendentes
npx supabase db push --dry-run

# Aplicar migrations
npx supabase db push

# Se não funcionar, verificar
npx supabase status

# Verificar no dashboard
https://supabase.com/dashboard/project/xxx/editor
```

---

## 6. TYPESCRIPT/BUILD

### ❌ Problema: "Type errors após adicionar novos arquivos"

**Solução:**
```bash
# Regenerar types do Supabase
npx supabase gen types typescript --local > src/integrations/supabase/types.ts

# Ou do projeto remoto
npx supabase gen types typescript --project-id xxx > src/integrations/supabase/types.ts

# Restart TS server no VSCode
Cmd+Shift+P > TypeScript: Restart TS Server
```

---

### ❌ Problema: "Module not found"

**Causa comum:** Path alias não configurado

**Solução:**
```json
// tsconfig.json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}

// vite.config.ts
import path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

---

## 7. DEPLOY

### ❌ Problema: "Build funciona local mas falha em produção"

**Causa 1: Environment variables**
```bash
# Verificar variáveis
echo $VITE_SUPABASE_URL
echo $VITE_SUPABASE_ANON_KEY

# Configurar na plataforma (Vercel/Netlify)
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJxxx
```

**Causa 2: Node version diferente**
```json
// package.json
{
  "engines": {
    "node": ">=18.0.0",
    "npm": ">=9.0.0"
  }
}
```

---

### ❌ Problema: "Migration não aplicada em produção"

**Solução:**
```bash
# Aplicar migrations remotamente
npx supabase db push --db-url postgresql://xxx

# Verificar migrations aplicadas
SELECT * FROM supabase_migrations.schema_migrations ORDER BY version DESC;
```

---

## 🆘 EMERGÊNCIA: ROLLBACK RÁPIDO

Se algo der muito errado em produção:

```bash
# 1. Reverter último commit
git revert HEAD --no-edit
git push origin main

# 2. Rollback database
# Encontrar migration anterior
SELECT * FROM supabase_migrations.schema_migrations
ORDER BY version DESC LIMIT 5;

# Reverter migration específica
DELETE FROM supabase_migrations.schema_migrations
WHERE version = 'xxx';

# Re-aplicar estado anterior
npx supabase db reset --db-url postgresql://xxx

# 3. Limpar cache
# React Query
queryClient.clear();

# Supabase realtime
await supabase.removeAllChannels();
```

---

## 📞 QUANDO PEDIR AJUDA

Antes de escalar o problema, tenha em mãos:

1. **Logs completos** (browser console + network tab)
2. **Código relevante** (query, mutation, component)
3. **Steps para reproduzir**
4. **O que já tentou**
5. **Screenshots/GIFs** se aplicável

**Canais:**
- Slack: #crud-improvements-help
- GitHub Issues: crud-improvements/issues
- Email: tech-support@empresa.com

---

## 🎯 CHECKLIST DE DEBUG

Quando algo não funciona:

```markdown
- [ ] Verificar console do browser (errors?)
- [ ] Verificar network tab (request failed?)
- [ ] Testar query no Supabase Dashboard
- [ ] Verificar RLS policies
- [ ] Verificar environment variables
- [ ] Restart dev server
- [ ] Clear browser cache
- [ ] Check React Query DevTools
- [ ] Verificar migrations aplicadas
- [ ] Testar em incognito mode
- [ ] Perguntar no Slack
```

---

**Lembre-se:** 90% dos problemas são:
1. RLS bloqueando (30%)
2. TypeScript types errados (20%)
3. Environment variables (15%)
4. Migrations não aplicadas (15%)
5. Cache do browser (10%)
6. Outros (10%)

🔧 **Debug metódico = problema resolvido!** 🔧
