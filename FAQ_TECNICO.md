# ❓ FAQ TÉCNICO - CRUD IMPROVEMENTS

Perguntas frequentes sobre implementação das melhorias CRUD.

---

## 📚 ÍNDICE

1. [Geral](#geral)
2. [Busca Fulltext](#busca-fulltext)
3. [Filtros Salvos](#filtros-salvos)
4. [Import CSV/Excel](#import-csvexcel)
5. [Performance](#performance)
6. [Segurança](#segurança)
7. [Deploy](#deploy)

---

## GERAL

### ❓ P: Preciso implementar TODAS as 18 funcionalidades?

**R:** Não! Priorize baseado na matriz de status:
- **P1 (Urgente):** Filtros Salvos, Import CSV/Excel, Busca Fulltext
- **P2 (Alta):** Export melhorias, Bulk Actions
- **P3 (Média):** Infinite Scroll, Duplicação
- **P4 (Baixa):** Versionamento (apenas críticos)

Comece com P1, valide com usuários, depois avance.

---

### ❓ P: Quanto tempo leva para implementar em um sistema?

**R:** Depende do sistema:
- **Sistema simples** (1-2 entidades): 4-6 horas
- **Sistema médio** (3-5 entidades): 1-2 dias
- **Sistema complexo** (6+ entidades): 2-3 dias

Finance Hub levou 6 horas (incluindo schemas, testes, docs).

---

### ❓ P: Posso usar os hooks/componentes sem modificar?

**R:** Sim! São 100% reutilizáveis. Apenas:
1. Copie arquivos para seu projeto
2. Aplique migration `saved_filters`
3. Crie schemas Zod para suas entidades
4. Use os componentes nas páginas

Não precisa modificar os arquivos core.

---

### ❓ P: Como sei se um sistema já tem a funcionalidade?

**R:** Verifique o Dashboard de Status (`DASHBOARD_STATUS.md`):
- ✅ = Implementado e funcionando
- 🟡 = Parcialmente implementado
- ❌ = Não implementado

Ou teste manualmente:
- Busca fulltext: tente buscar algo
- Filtros salvos: procure botão "Filtros Salvos"
- Import: procure botão "Importar"

---

## BUSCA FULLTEXT

### ❓ P: Quantas colunas devo incluir na busca?

**R:** Recomendação:
- **Mínimo:** 3 colunas principais
- **Ideal:** 5-6 colunas relevantes
- **Máximo:** 10 colunas (mais que isso fica lento)

Exemplo para Produtos:
```typescript
colunas: [
  'nome',       // Principal
  'codigo',     // Principal
  'descricao',  // Secundário
  'categoria',  // Secundário
  'fornecedor', // Secundário
  'aplicacao',  // Terciário
]
```

**Não inclua:** IDs, UUIDs, timestamps, campos booleanos

---

### ❓ P: Posso usar busca fulltext em colunas de outras tabelas (JOIN)?

**R:** Sim, mas com cuidado:
```typescript
// Busca com JOIN
const { data } = await supabase
  .from('pedidos')
  .select(`
    *,
    cliente:clientes(nome, email)
  `)
  .or('numero.ilike.%termo%,cliente.nome.ilike.%termo%');
```

**Melhor:** Desnormalizar dados críticos para evitar JOINs em busca.

---

### ❓ P: Como fazer busca em português com acentuação?

**R:** Duas opções:

**Opção 1:** Full-text search nativo (mais rápido)
```sql
CREATE INDEX idx_produtos_fts ON produtos
USING GIN (to_tsvector('portuguese', nome || ' ' || descricao));

-- Usar:
.textSearch('fts', searchTerm, { type: 'websearch', config: 'portuguese' })
```

**Opção 2:** ILIKE com unaccent (mais simples)
```sql
CREATE EXTENSION IF NOT EXISTS unaccent;

-- Usar:
.ilike.unaccent(%termo%)
```

---

## FILTROS SALVOS

### ❓ P: Quantos filtros um usuário pode salvar?

**R:** Recomendação: **50 filtros por usuário**

Já implementado na migration:
```sql
ALTER TABLE saved_filters ADD CONSTRAINT max_filters_per_user
CHECK (
  (SELECT COUNT(*) FROM saved_filters WHERE user_id = auth.uid()) <= 50
);
```

Se precisar mais, ajuste o constraint.

---

### ❓ P: Como compartilhar filtro entre usuários da mesma empresa?

**R:** Use o campo `is_public`:
```typescript
saveFilter({
  name: 'Produtos em Estoque',
  filters: { estoque_gt: 0 },
  is_public: true, // ✅ Visível para todos
});
```

Usuários verão na seção "Filtros Compartilhados".

---

### ❓ P: Posso exportar/importar filtros entre ambientes?

**R:** Sim! Formato é JSON:
```typescript
// Export
const filters = await supabase
  .from('saved_filters')
  .select('*')
  .eq('user_id', userId);

const json = JSON.stringify(filters, null, 2);
// Salvar em arquivo

// Import
const filters = JSON.parse(jsonString);
await supabase.from('saved_filters').insert(filters);
```

---

### ❓ P: Como funciona o filtro "padrão"?

**R:** Quando usuário abre página:
1. Hook busca filtro com `is_default = true`
2. Se encontrar, aplica automaticamente
3. Trigger garante apenas 1 filtro padrão por entity/user

```typescript
// Auto-aplicar
useEffect(() => {
  if (defaultFilter && !filtrosAplicados) {
    setFiltros(defaultFilter.filters);
    setFiltrosAplicados(true);
  }
}, [defaultFilter]);
```

---

## IMPORT CSV/EXCEL

### ❓ P: Qual o tamanho máximo de arquivo suportado?

**R:** Recomendações:
- **CSV:** 5MB (~50.000 linhas)
- **Excel:** 10MB (~100.000 linhas)

Para arquivos maiores, use chunking ou import no backend.

---

### ❓ P: Como lidar com datas em diferentes formatos?

**R:** Use transformers:
```typescript
export const transformers = {
  data: (val: string) => {
    // Aceita DD/MM/YYYY, YYYY-MM-DD, DD-MM-YYYY
    if (val.includes('/')) {
      const [a, b, c] = val.split('/');
      // Se ano está no fim
      if (c.length === 4) {
        return `${c}-${b}-${a}`; // DD/MM/YYYY → YYYY-MM-DD
      }
      // Se ano está no início
      return `${a}-${b}-${c}`; // YYYY/MM/DD → YYYY-MM-DD
    }
    return val; // Já está YYYY-MM-DD
  },
};
```

---

### ❓ P: Como validar CPF/CNPJ no import?

**R:** Adicione validação no schema:
```typescript
cpf: z.string()
  .regex(/^\d{11}$/)
  .refine(validarCPF, 'CPF inválido'),

cnpj: z.string()
  .regex(/^\d{14}$/)
  .refine(validarCNPJ, 'CNPJ inválido'),
```

Funções de validação estão no guia DP System.

---

### ❓ P: Import funciona offline/sem internet?

**R:** **Não**. Precisa conexão com Supabase.

Para suporte offline:
1. Use IndexedDB para cache local
2. Queue de sync quando voltar online
3. Service Worker para assets

Não implementado nos templates atuais.

---

### ❓ P: Como importar com relacionamentos (foreign keys)?

**R:** Duas estratégias:

**Estratégia 1:** Lookup durante import
```typescript
const handleImport = async (produtos: Produto[]) => {
  for (const produto of produtos) {
    // Buscar categoria por nome
    const { data: categoria } = await supabase
      .from('categorias')
      .select('id')
      .eq('nome', produto.categoria_nome)
      .single();
    
    // Usar ID
    produto.categoria_id = categoria?.id;
  }
  
  await supabase.from('produtos').insert(produtos);
};
```

**Estratégia 2:** Criar relacionamentos faltantes
```typescript
// Criar categorias que não existem
const novasCategorias = [...new Set(produtos.map(p => p.categoria))];
await supabase.from('categorias').upsert(
  novasCategorias.map(nome => ({ nome }))
);
```

---

## PERFORMANCE

### ❓ P: Como otimizar busca em tabelas com milhões de registros?

**R:** Estratégias:

**1. Índices adequados**
```sql
-- Índice GIN para full-text
CREATE INDEX idx_produtos_fulltext ON produtos
USING GIN (to_tsvector('portuguese', searchable_text));

-- Índice B-tree para filtros exatos
CREATE INDEX idx_produtos_categoria ON produtos(categoria);
```

**2. Materialized Views**
```sql
-- View com dados pré-computados
CREATE MATERIALIZED VIEW produtos_search AS
SELECT 
  id,
  nome,
  codigo,
  categoria,
  to_tsvector('portuguese', nome || ' ' || descricao) as searchable
FROM produtos;

CREATE INDEX idx_produtos_search ON produtos_search USING GIN(searchable);

-- Refresh periódico
REFRESH MATERIALIZED VIEW produtos_search;
```

**3. Paginação obrigatória**
```typescript
// Nunca buscar tudo de uma vez
.range(0, 99) // Máximo 100 por página
```

---

### ❓ P: React Query está fazendo muitas requests. Como otimizar?

**R:** Configure cache corretamente:
```typescript
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,    // 5min antes de considerar stale
      cacheTime: 10 * 60 * 1000,    // 10min em cache
      refetchOnWindowFocus: false,  // Não refetch ao focar janela
      refetchOnMount: false,        // Não refetch ao montar se em cache
      retry: 1,                     // Apenas 1 retry
    },
  },
});
```

---

### ❓ P: Como fazer infinite scroll performático?

**R:** Use `useInfiniteQuery`:
```typescript
const {
  data,
  fetchNextPage,
  hasNextPage,
  isFetchingNextPage,
} = useInfiniteQuery({
  queryKey: ['produtos'],
  queryFn: async ({ pageParam = 0 }) => {
    const { data } = await supabase
      .from('produtos')
      .select('*')
      .range(pageParam, pageParam + 19); // 20 itens
    
    return data;
  },
  getNextPageParam: (lastPage, pages) => {
    if (lastPage.length < 20) return undefined;
    return pages.length * 20;
  },
});

// Intersection Observer para trigger
const observerRef = useRef();
useEffect(() => {
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting && hasNextPage) {
        fetchNextPage();
      }
    },
    { threshold: 1.0 }
  );
  
  if (observerRef.current) {
    observer.observe(observerRef.current);
  }
  
  return () => observer.disconnect();
}, [hasNextPage, fetchNextPage]);
```

---

## SEGURANÇA

### ❓ P: Filtros salvos podem ser usados para SQL Injection?

**R:** **Não**, se seguir o padrão. Os filtros são:
1. Armazenados como JSONB no banco
2. Aplicados via Supabase client (parametrizado)
3. Validados pelo RLS

**Nunca** faça:
```typescript
// ❌ PERIGOSO: string concatenation
const query = `SELECT * FROM produtos WHERE ${filter.sql}`;
```

**Sempre** faça:
```typescript
// ✅ SEGURO: Supabase query builder
query = query.eq('status', filter.status);
```

---

### ❓ P: Como proteger exports de dados sensíveis?

**R:** Implementar auditoria:
```typescript
const handleExport = async () => {
  // 1. Registrar export
  await supabase.from('export_logs').insert({
    user_id: userId,
    entity_type: 'colaboradores',
    fields_exported: ['nome', 'cpf', 'salario'],
    record_count: data.length,
  });
  
  // 2. Verificar permissões
  const { data: user } = await supabase
    .from('users')
    .select('role')
    .eq('id', userId)
    .single();
  
  if (user.role !== 'admin') {
    // Mascarar dados sensíveis
    data = data.map(row => ({
      ...row,
      cpf: maskCPF(row.cpf),
      salario: '***',
    }));
  }
  
  // 3. Export
  exportToExcel(data, 'colaboradores.xlsx');
};
```

---

### ❓ P: RLS está bloqueando queries legítimas. O que fazer?

**R:** Debug sistemático:

**1. Testar query no Dashboard**
```sql
-- SQL Editor do Supabase
SELECT * FROM produtos LIMIT 10;
-- Funciona? RLS está OK, problema é no código
```

**2. Verificar policies**
```sql
SELECT * FROM pg_policies WHERE tablename = 'produtos';
```

**3. Adicionar policy temporária para debug**
```sql
-- ⚠️ APENAS TEMPORÁRIO
CREATE POLICY "temp_allow_all"
ON produtos FOR SELECT
USING (true);

-- Testar app
-- Se funcionar, problema é na policy original
-- Depois DELETAR essa policy
```

**4. Policy correta**
```sql
-- Permitir baseado em coluna user_id
USING (auth.uid() = user_id)

-- Ou baseado em role
USING (
  (SELECT role FROM users WHERE id = auth.uid()) = 'admin'
)
```

---

## DEPLOY

### ❓ P: Qual ordem correta para deploy?

**R:** Ordem recomendada:

```bash
# 1. Aplicar migrations no banco
npx supabase db push

# 2. Build do frontend
npm run build

# 3. Deploy do build
npm run deploy

# 4. Smoke test
curl https://app.com/health
```

**Nunca** faça deploy frontend antes das migrations.

---

### ❓ P: Como fazer rollback se algo der errado?

**R:** Plano de rollback:

**Frontend:**
```bash
# Reverter deploy
vercel rollback
# Ou
git revert HEAD
git push origin main
```

**Database:**
```sql
-- Reverter migration específica
DELETE FROM supabase_migrations.schema_migrations
WHERE version = '20250101000000';

-- Re-aplicar estado anterior
npx supabase db reset
```

**Completo (emergência):**
```bash
# Ver: deploy-crud-improvements.sh --rollback
```

---

### ❓ P: Como testar antes de ir para produção?

**R:** Checklist pré-deploy:

```markdown
1. Staging
   - [ ] Deploy em staging
   - [ ] Testar TODAS funcionalidades
   - [ ] Performance test (Lighthouse)
   - [ ] Validar com 2-3 usuários beta

2. Banco de Dados
   - [ ] Backup completo
   - [ ] Migrations testadas em staging
   - [ ] Rollback plan documentado

3. Monitoramento
   - [ ] Logs configurados
   - [ ] Alertas configurados
   - [ ] Dashboards prontos

4. Documentação
   - [ ] Changelog atualizado
   - [ ] Team treinado
   - [ ] Suporte notificado

5. Go/No-Go
   - [ ] Stakeholders aprovaram
   - [ ] Horário adequado (não sexta-feira!)
   - [ ] Team de plantão disponível
```

---

## 🎓 PERGUNTAS AVANÇADAS

### ❓ P: Como implementar busca fuzzy (aproximada)?

**R:** Use pg_trgm:
```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX idx_produtos_trgm ON produtos
USING GIN (nome gin_trgm_ops);

-- Busca com similaridade
SELECT *, similarity(nome, 'prodto') as sim
FROM produtos
WHERE nome % 'prodto' -- % é operador de similaridade
ORDER BY sim DESC
LIMIT 10;
```

---

### ❓ P: Como fazer import assíncrono (background job)?

**R:** Use Supabase Edge Functions:
```typescript
// Edge Function: import-csv
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

serve(async (req) => {
  const { file, userId } = await req.json();
  
  // 1. Validar arquivo
  const result = await validateCSV(file);
  
  // 2. Processar em chunks
  for (const chunk of result.chunks) {
    await supabase.from('produtos').insert(chunk);
    
    // 3. Atualizar progresso
    await supabase
      .from('import_jobs')
      .update({ progress: (chunk.index / result.total) * 100 })
      .eq('id', jobId);
  }
  
  // 4. Notificar usuário
  await notifyUser(userId, 'Import completo!');
  
  return new Response('OK');
});
```

---

### ❓ P: Como implementar real-time sync entre usuários?

**R:** Use Supabase Realtime:
```typescript
// Subscribe a mudanças
const subscription = supabase
  .channel('produtos-changes')
  .on(
    'postgres_changes',
    { event: '*', schema: 'public', table: 'produtos' },
    (payload) => {
      console.log('Change:', payload);
      // Atualizar cache do React Query
      queryClient.invalidateQueries(['produtos']);
    }
  )
  .subscribe();

// Cleanup
return () => subscription.unsubscribe();
```

---

## 📞 NÃO ACHOU SUA RESPOSTA?

**Opções:**
1. Ver Troubleshooting Guide (problemas técnicos)
2. Perguntar no Slack: #crud-improvements
3. Abrir issue: GitHub/crud-improvements
4. Email: tech-support@empresa.com

**Ao perguntar, inclua:**
- O que está tentando fazer
- O que esperava que acontecesse
- O que realmente aconteceu
- Código relevante (se possível)
- Screenshots/logs

---

**Este FAQ é atualizado constantemente com novas perguntas!**

📚 **Dúvida respondida = conhecimento compartilhado!** 📚
