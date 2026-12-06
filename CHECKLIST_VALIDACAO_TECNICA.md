# ✅ CHECKLIST TÉCNICO DE VALIDAÇÃO

Use este checklist para validar cada sistema após implementação.  
**Copie e cole no seu teste** para marcar o progresso.

---

## 📋 CHECKLIST GERAL (Aplicar em TODOS os sistemas)

### 🔧 SETUP INICIAL

```markdown
- [ ] Arquivos core copiados (hooks, components, lib)
- [ ] Migration `saved_filters` aplicada
- [ ] Dependências instaladas (papaparse, xlsx)
- [ ] TypeScript sem erros (`npm run type-check`)
- [ ] Build funcionando (`npm run build`)
- [ ] Dev server rodando (`npm run dev`)
```

---

## 🔍 1. BUSCA FULLTEXT

### Validação Funcional

```markdown
- [ ] Busca com 1 caractere não retorna nada (min 2)
- [ ] Busca com 2+ caracteres retorna resultados
- [ ] Busca case-insensitive (TESTE = teste = TeSte)
- [ ] Busca com acentos funciona (café encontra cafe)
- [ ] Busca parcial funciona (prod encontra produto)
- [ ] Loading state aparece durante busca
- [ ] Resultados aparecem após 300ms (debounce)
- [ ] Clear button (X) limpa busca
- [ ] Keyboard shortcut Cmd/Ctrl+K foca input
```

### Validação Técnica

```typescript
// Testar hook diretamente
const { data, isLoading, error } = useBuscaFulltext(
  'produtos',
  'teste',
  { colunas: ['nome', 'codigo'] }
);

// Verificar:
// ✅ data é array
// ✅ isLoading é boolean
// ✅ error é null ou Error
// ✅ Query key correto: ['fulltext', 'produtos', 'teste']
```

### Performance

```markdown
- [ ] Primeira busca < 500ms
- [ ] Buscas subsequentes < 300ms (cache)
- [ ] Não trava interface durante busca
- [ ] Sem memory leaks (teste 50+ buscas)
- [ ] Cache de 30 segundos funciona
```

### Casos de Erro

```markdown
- [ ] Tabela inexistente mostra erro claro
- [ ] Coluna inexistente mostra erro claro
- [ ] Supabase offline mostra erro amigável
- [ ] Retry automático em erro temporário
```

---

## 💾 2. FILTROS SALVOS

### Validação Funcional

```markdown
- [ ] Botão "Salvar Filtro" visível
- [ ] Dialog de salvar abre
- [ ] Nome do filtro obrigatório (min 3 chars)
- [ ] Descrição opcional funciona
- [ ] Checkbox "Definir como padrão" funciona
- [ ] Checkbox "Compartilhar" funciona
- [ ] Filtro salvo aparece na lista
- [ ] Clicar em filtro aplica corretamente
- [ ] Estrela define/remove padrão
- [ ] Botão deletar remove filtro
- [ ] Botão duplicar cria cópia
- [ ] Filtro padrão carrega ao abrir página
```

### Validação Database

```sql
-- Verificar tabela criada
SELECT * FROM saved_filters LIMIT 1;

-- Verificar RLS
SELECT * FROM saved_filters WHERE user_id != auth.uid();
-- Deve retornar vazio (RLS ativo)

-- Verificar trigger de default único
INSERT INTO saved_filters (user_id, entity_type, name, filters, is_default)
VALUES (auth.uid(), 'test', 'Filtro 1', '{}', true);

INSERT INTO saved_filters (user_id, entity_type, name, filters, is_default)
VALUES (auth.uid(), 'test', 'Filtro 2', '{}', true);

SELECT * FROM saved_filters WHERE entity_type = 'test' AND is_default = true;
-- Deve retornar apenas 1 registro (o mais recente)
```

### Validação Técnica

```typescript
// Testar hook
const {
  filters,
  isLoading,
  saveFilter,
  deleteFilter,
  setDefault,
} = useSavedFilters('produtos');

// Verificar:
// ✅ filters é array
// ✅ saveFilter é function
// ✅ Mutations têm isPending
```

### Performance

```markdown
- [ ] Carregar filtros < 200ms
- [ ] Salvar filtro < 500ms
- [ ] Aplicar filtro < 100ms (apenas state)
- [ ] Deletar filtro < 300ms
```

### Casos de Erro

```markdown
- [ ] Nome duplicado mostra erro claro
- [ ] Nome vazio não permite salvar
- [ ] Limite de 50 filtros por usuário (opcional)
- [ ] Filtro inválido não quebra página
```

---

## 📥 3. IMPORT CSV

### Validação Funcional

```markdown
- [ ] Botão "Importar" visível
- [ ] Dialog de import abre
- [ ] Upload aceita apenas .csv
- [ ] Upload rejeita outros formatos
- [ ] Botão "Template" faz download
- [ ] Template tem headers corretos
- [ ] Preview mostra 5 primeiros registros
- [ ] Lista de erros mostra até 10 erros
- [ ] Estatísticas corretas (X válidos, Y erros)
- [ ] Progress bar aparece durante import
- [ ] Botão "Importar" desabilitado se 0 válidos
- [ ] Import confirma e salva no banco
- [ ] Toast de sucesso aparece
- [ ] Dialog fecha após sucesso
```

### Validação de Dados

```markdown
- [ ] Campos obrigatórios validados
- [ ] Tipos de dados validados (número, data, email)
- [ ] Formats validados (CPF, CNPJ, telefone)
- [ ] Valores min/max respeitados
- [ ] Enums validados (status, tipo, etc)
- [ ] Transformers aplicados (moeda, data)
- [ ] Column mapping funciona
```

### Casos de Teste

```csv
# Teste 1: CSV válido
nome,preco,estoque
Produto A,100.50,10
Produto B,200.00,5

# Teste 2: CSV com erros
nome,preco,estoque
,100,10          # Erro: nome vazio
Produto C,-50,5  # Erro: preço negativo
Produto D,200,abc # Erro: estoque não é número

# Teste 3: CSV vazio
nome,preco,estoque

# Teste 4: CSV sem header
Produto X,100,10
```

### Performance

```markdown
- [ ] Import 100 registros < 2s
- [ ] Import 1000 registros < 5s
- [ ] Import 10000 registros < 30s
- [ ] Não trava navegador durante import
- [ ] Progress bar atualiza corretamente
```

### Casos de Erro

```markdown
- [ ] Arquivo > 5MB mostra erro
- [ ] Arquivo corrompido mostra erro
- [ ] Encoding errado (ISO-8859-1) funciona
- [ ] Delimitador ; ao invés de , funciona
- [ ] Erro no banco mostra mensagem clara
```

---

## 📊 4. IMPORT EXCEL

### Validação Funcional

```markdown
- [ ] Upload aceita .xlsx
- [ ] Upload aceita .xls
- [ ] Multiple sheets detectadas
- [ ] Seleção de sheet funciona
- [ ] Preview mostra dados corretos
- [ ] Mesmas validações do CSV
```

### Casos de Teste

```markdown
- [ ] Excel com 1 sheet
- [ ] Excel com múltiplas sheets
- [ ] Excel com fórmulas
- [ ] Excel com células vazias
- [ ] Excel com células mescladas
- [ ] Excel com formatação condicional
```

---

## 📤 5. EXPORTS (CSV/Excel)

### Validação Funcional

```markdown
- [ ] Botão "Export CSV" faz download
- [ ] Botão "Export Excel" faz download
- [ ] Arquivo tem nome correto (produtos.csv)
- [ ] Arquivo tem extensão correta
- [ ] Headers em português (customizados)
- [ ] Dados corretos (não cortados)
- [ ] Formatação de moeda correta
- [ ] Formatação de data correta
```

### Validação de Conteúdo

```markdown
- [ ] Todas as linhas exportadas
- [ ] Colunas selecionadas apenas
- [ ] Filtros aplicados no export
- [ ] Ordenação mantida no export
- [ ] Caracteres especiais corretos (UTF-8)
```

---

## 🔄 6. BULK ACTIONS

### Validação Funcional

```markdown
- [ ] Checkbox "Selecionar todos" funciona
- [ ] Checkbox individual funciona
- [ ] Contador de selecionados atualiza
- [ ] Botões bulk desabilitados se 0 selecionados
- [ ] Bulk delete pede confirmação
- [ ] Bulk update aplica em todos
- [ ] Bulk export exporta selecionados
```

---

## 🎨 7. UI/UX

### Responsividade

```markdown
- [ ] Mobile (375px) - tudo visível
- [ ] Tablet (768px) - layout adequado
- [ ] Desktop (1920px) - sem elementos quebrados
- [ ] Touch events funcionam (mobile)
```

### Acessibilidade

```markdown
- [ ] Tab navigation funciona
- [ ] Enter/Escape funcionam
- [ ] ARIA labels corretos
- [ ] Contraste cores adequado (WCAG AA)
- [ ] Focus visível em todos inputs
- [ ] Screen reader friendly
```

### Estados

```markdown
- [ ] Loading state visível
- [ ] Empty state com mensagem clara
- [ ] Error state com ação de retry
- [ ] Success state com feedback
- [ ] Disabled state claro
```

---

## 🔒 8. SEGURANÇA

### RLS (Row Level Security)

```sql
-- Testar RLS de saved_filters
-- 1. User A cria filtro
-- 2. User B tenta acessar filtro de A
-- 3. Deve falhar (RLS bloqueando)

-- Testar RLS de entidade principal
SELECT * FROM produtos WHERE user_id != auth.uid();
-- Deve retornar vazio se RLS configurado
```

### Input Validation

```markdown
- [ ] XSS não funciona (<script>alert(1)</script>)
- [ ] SQL Injection não funciona (' OR 1=1--)
- [ ] Path traversal não funciona (../../etc/passwd)
- [ ] CSRF token presente (se aplicável)
```

### Auditoria (sistemas críticos)

```markdown
- [ ] Logs de import salvos
- [ ] Logs de export salvos
- [ ] Logs de bulk actions salvos
- [ ] User ID registrado em logs
- [ ] Timestamp correto em logs
```

---

## ⚡ 9. PERFORMANCE

### Métricas

```markdown
- [ ] LCP (Largest Contentful Paint) < 2.5s
- [ ] FID (First Input Delay) < 100ms
- [ ] CLS (Cumulative Layout Shift) < 0.1
- [ ] TTI (Time to Interactive) < 3.5s
```

### Database

```sql
-- Verificar índices criados
SELECT * FROM pg_indexes
WHERE tablename = 'produtos';

-- Verificar query performance
EXPLAIN ANALYZE
SELECT * FROM produtos
WHERE nome ILIKE '%teste%';
-- Deve usar index se disponível
```

### Otimizações

```markdown
- [ ] Images lazy loaded
- [ ] Code splitting aplicado
- [ ] Bundle size < 500kb
- [ ] React Query cache funcionando
- [ ] Debounce aplicado em inputs
```

---

## 🧪 10. TESTES AUTOMATIZADOS

### Unit Tests

```typescript
// Exemplo: testar schema
import { produtoSchema } from './schemas';

test('valida produto corretamente', () => {
  const valid = produtoSchema.safeParse({
    nome: 'Produto Teste',
    preco: 100,
    estoque: 10,
  });
  
  expect(valid.success).toBe(true);
});

test('rejeita produto inválido', () => {
  const invalid = produtoSchema.safeParse({
    nome: '', // vazio
    preco: -10, // negativo
  });
  
  expect(invalid.success).toBe(false);
});
```

### Integration Tests

```typescript
// Exemplo: testar import completo
test('importa CSV com sucesso', async () => {
  const file = new File(['nome,preco\nTeste,100'], 'test.csv');
  const result = await importCSV(file, produtoSchema);
  
  expect(result.success).toHaveLength(1);
  expect(result.errors).toHaveLength(0);
});
```

---

## 📊 11. VALIDAÇÃO FINAL

### Smoke Test (teste rápido)

```bash
# 1. Abrir página
npm run dev
# Navegar para /produtos (ou sua página)

# 2. Testar busca
# Digitar "teste" na busca
# ✅ Resultados aparecem em < 1s

# 3. Testar filtro
# Clicar em "Filtros Salvos"
# Salvar um filtro
# ✅ Filtro aparece na lista

# 4. Testar import
# Clicar em "Importar"
# Upload de CSV de teste
# ✅ Preview aparece
# ✅ Import confirma

# 5. Testar export
# Clicar em "Export CSV"
# ✅ Arquivo baixa
# ✅ Conteúdo correto
```

### Regression Test

```markdown
- [ ] Features antigas ainda funcionam
- [ ] Nenhum bug novo introduzido
- [ ] Performance não degradou
- [ ] UI não quebrou
```

---

## ✅ CHECKLIST DE APROVAÇÃO

Marque ✅ quando sistema passar em TODOS os critérios:

```markdown
### Sistema: _____________

- [ ] Busca fulltext OK (12/12 checks)
- [ ] Filtros salvos OK (12/12 checks)
- [ ] Import CSV OK (15/15 checks)
- [ ] Import Excel OK (6/6 checks)
- [ ] Exports OK (8/8 checks)
- [ ] UI/UX OK (15/15 checks)
- [ ] Segurança OK (8/8 checks)
- [ ] Performance OK (10/10 checks)
- [ ] Testes OK (4/4 checks)
- [ ] Smoke test OK (5/5 checks)

TOTAL: ____ / 100 checks

STATUS: 
- [ ] ✅ APROVADO (>95%)
- [ ] ⚠️ APROVADO COM RESSALVAS (85-95%)
- [ ] ❌ REPROVADO (<85%)

Assinatura QA: ____________
Data: __/__/____
```

---

## 🚀 DEPLOY CHECKLIST

Antes de fazer deploy em produção:

```markdown
- [ ] Todos os checks acima passaram
- [ ] Testes automatizados rodando
- [ ] Staging validado por usuários beta
- [ ] Backup do banco feito
- [ ] Rollback plan documentado
- [ ] Monitoramento configurado
- [ ] Alertas configurados
- [ ] Documentação atualizada
- [ ] Team treinado
- [ ] Stakeholders notificados
```

---

**Use este checklist para cada um dos 16 sistemas!**

🎯 **Qualidade garantida = Deploy confiante!** 🎯
