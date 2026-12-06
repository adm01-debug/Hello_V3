# 🚀 CRUD IMPROVEMENTS - Infraestrutura Compartilhada

## 📋 Visão Geral

Este pacote contém **componentes, hooks e utilitários reutilizáveis** para implementar **18 melhorias críticas** na camada CRUD de **16 sistemas empresariais**.

### Stack Tecnológica
- React ^18.3.1 + TypeScript
- Supabase (PostgreSQL + Edge Functions)
- shadcn/ui + Radix UI
- TanStack React Query ^5.83.0
- React Hook Form + Zod

---

## 📦 Estrutura do Projeto

```
shared-crud-improvements/
├── hooks/
│   ├── useBuscaFulltext.ts       # Busca em múltiplas colunas
│   ├── useDebouncedValue.ts      # Debounce para performance
│   └── useSavedFilters.ts        # Gerenciar filtros salvos
├── lib/
│   ├── csvImporter.ts            # Import CSV com validação
│   └── excelImporter.ts          # Import Excel com validação
├── components/
│   ├── BuscaAvancada.tsx         # Input de busca com debounce
│   ├── SavedFiltersDropdown.tsx  # UI para filtros salvos
│   └── DataImporter.tsx          # Import CSV/Excel unificado
├── migrations/
│   └── 001_saved_filters.sql     # Tabela saved_filters
└── README.md                      # Este arquivo
```

---

## 🎯 Funcionalidades Implementadas (FASE 1 - P1)

### ✅ 1. Busca Fulltext
**Arquivos:** `hooks/useBuscaFulltext.ts`, `components/BuscaAvancada.tsx`

**Uso:**
```tsx
import { useBuscaFulltext } from '@/hooks/useBuscaFulltext';
import { BuscaAvancada } from '@/components/BuscaAvancada';

function ProdutosPage() {
  const [searchTerm, setSearchTerm] = useState('');
  
  const { data: produtos, isLoading } = useBuscaFulltext('produtos', searchTerm, {
    columns: ['nome', 'codigo', 'descricao'],
    limit: 100,
  });

  return (
    <BuscaAvancada
      placeholder="Buscar produtos..."
      onSearch={setSearchTerm}
      isLoading={isLoading}
      resultCount={produtos?.length}
    />
  );
}
```

**Features:**
- ✅ Busca em múltiplas colunas (ILIKE no PostgreSQL)
- ✅ Debounce de 300ms
- ✅ Mínimo de 2 caracteres
- ✅ Loading state visual
- ✅ Contador de resultados

---

### ✅ 2. Filtros Salvos
**Arquivos:** `hooks/useSavedFilters.ts`, `components/SavedFiltersDropdown.tsx`, `migrations/001_saved_filters.sql`

**Setup:** Primeiro, execute a migration:
```bash
npx supabase db push
```

**Uso:**
```tsx
import { SavedFiltersDropdown } from '@/components/SavedFiltersDropdown';

function ProdutosPage() {
  const [filters, setFilters] = useState({});

  return (
    <SavedFiltersDropdown
      entityType="produtos"
      currentFilters={filters}
      onApplyFilter={setFilters}
    />
  );
}
```

**Features:**
- ✅ Salvar filtros com nome personalizado
- ✅ Listar filtros salvos
- ✅ Aplicar filtro salvo (1 clique)
- ✅ Deletar filtros
- ✅ Marcar como padrão (⭐)
- ✅ Carrega filtro padrão automaticamente
- ✅ RLS - cada usuário vê apenas seus filtros

---

### ✅ 3. Import CSV
**Arquivos:** `lib/csvImporter.ts`, `components/DataImporter.tsx`

**Uso:**
```tsx
import { DataImporter } from '@/components/DataImporter';
import { z } from 'zod';

const produtoSchema = z.object({
  nome: z.string().min(1, 'Nome obrigatório'),
  codigo: z.string().min(1, 'Código obrigatório'),
  preco: z.coerce.number().positive('Preço deve ser positivo'),
  categoria: z.string().optional(),
});

function ProdutosPage() {
  const handleImport = async (produtos: z.infer<typeof produtoSchema>[]) => {
    const { error } = await supabase
      .from('produtos')
      .insert(produtos);
    
    if (error) throw error;
  };

  return (
    <DataImporter
      schema={produtoSchema}
      onImport={handleImport}
      entityName="produtos"
      allowedFormats={['csv', 'excel']}
      templateExamples={[
        { nome: 'Produto Exemplo', codigo: 'PROD001', preco: 99.90 },
      ]}
    />
  );
}
```

**Features:**
- ✅ Upload de CSV
- ✅ Validação com Zod schema
- ✅ Preview de erros (tabela detalhada)
- ✅ Progresso visual
- ✅ Download de template
- ✅ Ignorar linhas vazias
- ✅ Normalização de headers

---

### ✅ 4. Import Excel
**Arquivos:** `lib/excelImporter.ts`, `components/DataImporter.tsx`

**Uso:** (mesmo componente `DataImporter`, suporta .xlsx e .xls automaticamente)

**Features:**
- ✅ Upload de .xlsx e .xls
- ✅ Seleção de sheet (se múltiplas)
- ✅ Validação com Zod
- ✅ Preview de erros
- ✅ Download de template Excel
- ✅ Conversão automática de datas
- ✅ Leitura de múltiplas sheets

---

## 📚 API Reference

### Hook: `useBuscaFulltext`

```typescript
function useBuscaFulltext<T>(
  tabela: string,
  searchTerm: string,
  options?: {
    minChars?: number;      // default: 2
    columns?: string[];     // default: []
    limit?: number;         // default: 100
    orderBy?: { column: string; ascending?: boolean };
  }
): UseQueryResult<T[]>
```

**Exemplo:**
```tsx
const { data, isLoading, error } = useBuscaFulltext('clientes', search, {
  columns: ['nome', 'email', 'telefone'],
  limit: 50,
  orderBy: { column: 'nome', ascending: true },
});
```

---

### Hook: `useSavedFilters`

```typescript
function useSavedFilters(entityType: string): {
  filters: SavedFilter[];
  isLoading: boolean;
  defaultFilter: SavedFilter | undefined;
  saveFilter: (input: SaveFilterInput) => void;
  updateFilter: (input: SaveFilterInput & { id: string }) => void;
  deleteFilter: (id: string) => void;
  setDefault: (id: string) => void;
  isSaving: boolean;
  isDeleting: boolean;
}
```

**Exemplo:**
```tsx
const { filters, saveFilter, defaultFilter } = useSavedFilters('pedidos');

// Salvar filtro atual
saveFilter({
  name: 'Pedidos Urgentes',
  filters: { status: 'urgente', prazo: '<3d' },
  is_default: true,
});

// Aplicar filtro padrão ao carregar página
useEffect(() => {
  if (defaultFilter) {
    setFilters(defaultFilter.filters);
  }
}, [defaultFilter]);
```

---

### Function: `importCSV`

```typescript
async function importCSV<T>(
  file: File,
  schema: z.ZodSchema<T>,
  options?: {
    skipFirstRow?: boolean;   // default: true
    delimiter?: string;       // default: auto
    encoding?: string;        // default: UTF-8
    allowEmptyLines?: boolean; // default: false
    transform?: (row: any) => any;
  }
): Promise<ImportResult<T>>
```

**Exemplo:**
```tsx
const result = await importCSV(file, produtoSchema, {
  transform: (row) => ({
    ...row,
    preco: row.preco.replace(',', '.'), // BR → US format
  }),
});

console.log(`✅ ${result.validCount} válidos`);
console.log(`❌ ${result.errorCount} erros`);
```

---

### Function: `importExcel`

```typescript
async function importExcel<T>(
  file: File,
  schema: z.ZodSchema<T>,
  options?: {
    sheetName?: string;
    sheetIndex?: number;     // default: 0
    startRow?: number;       // default: 1
    endRow?: number;
    range?: string;          // ex: 'A1:D100'
    customHeaders?: string[];
    transform?: (row: any) => any;
  }
): Promise<ExcelImportResult<T>>
```

**Exemplo:**
```tsx
const result = await importExcel(file, pedidoSchema, {
  sheetName: 'Pedidos 2024',
  startRow: 2, // Pular linha de título
});

console.log(`Sheet: ${result.sheetName}`);
console.log(`Sheets disponíveis:`, result.sheets);
```

---

## 🔧 Instalação em um Sistema

### Passo 1: Copiar arquivos compartilhados

```bash
# Copiar para seu sistema
cp -r shared-crud-improvements/hooks/* src/hooks/
cp -r shared-crud-improvements/lib/* src/lib/
cp -r shared-crud-improvements/components/* src/components/
```

### Passo 2: Executar migrations

```bash
# Aplicar migration saved_filters
npx supabase migration new saved_filters
# Copiar conteúdo de migrations/001_saved_filters.sql
npx supabase db push
```

### Passo 3: Instalar dependências (se necessário)

```bash
# PapaParse (CSV)
npm install papaparse
npm install -D @types/papaparse

# SheetJS (Excel)
npm install xlsx
```

### Passo 4: Usar nos componentes

```tsx
// src/pages/ProdutosPage.tsx
import { BuscaAvancada } from '@/components/BuscaAvancada';
import { SavedFiltersDropdown } from '@/components/SavedFiltersDropdown';
import { DataImporter } from '@/components/DataImporter';

export function ProdutosPage() {
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({});

  return (
    <div>
      {/* Busca */}
      <BuscaAvancada onSearch={setSearch} />

      {/* Filtros salvos */}
      <SavedFiltersDropdown
        entityType="produtos"
        currentFilters={filters}
        onApplyFilter={setFilters}
      />

      {/* Importação */}
      <DataImporter
        schema={produtoSchema}
        onImport={handleImport}
      />

      {/* ... resto da página */}
    </div>
  );
}
```

---

## 🎨 Customização

### Tema e Estilos

Todos os componentes usam **shadcn/ui** e respeitam o tema configurado. Para customizar:

```tsx
// Exemplo: Busca com cor primária diferente
<BuscaAvancada 
  className="border-blue-500 focus-within:ring-blue-500"
/>

// Exemplo: Filtros com variant diferente
<SavedFiltersDropdown
  variant="secondary"
  size="lg"
/>
```

### Validação Customizada

```tsx
// Schema Zod com validações customizadas
const produtoSchema = z.object({
  nome: z.string()
    .min(3, 'Mínimo 3 caracteres')
    .max(100, 'Máximo 100 caracteres'),
  
  preco: z.coerce.number()
    .positive('Preço deve ser positivo')
    .max(999999, 'Preço muito alto'),
  
  codigo: z.string()
    .regex(/^[A-Z]{3}\d{3}$/, 'Formato: ABC123'),
  
  categoria: z.enum(['A', 'B', 'C'])
    .default('A'),
});

// Transform customizado
const result = await importCSV(file, produtoSchema, {
  transform: (row) => ({
    ...row,
    nome: row.nome.toUpperCase(),
    preco: parseFloat(row.preco.replace(',', '.')),
  }),
});
```

---

## 🧪 Testes

### Teste de Busca Fulltext

```tsx
import { renderHook, waitFor } from '@testing-library/react';
import { useBuscaFulltext } from '@/hooks/useBuscaFulltext';

test('deve buscar produtos por nome', async () => {
  const { result } = renderHook(() => 
    useBuscaFulltext('produtos', 'notebook', {
      columns: ['nome'],
    })
  );

  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data.length).toBeGreaterThan(0);
});
```

### Teste de Import CSV

```typescript
import { importCSV } from '@/lib/csvImporter';
import { z } from 'zod';

test('deve importar CSV válido', async () => {
  const csvContent = `nome,preco\nProduto A,10.50\nProduto B,20.00`;
  const file = new File([csvContent], 'test.csv', { type: 'text/csv' });
  
  const schema = z.object({
    nome: z.string(),
    preco: z.coerce.number(),
  });

  const result = await importCSV(file, schema);
  
  expect(result.success.length).toBe(2);
  expect(result.errors.length).toBe(0);
});
```

---

## 📊 Métricas de Sucesso

Após implementação, monitore:

### Performance
- ⏱️ Tempo de busca < 500ms
- ⏱️ Import de 1000 registros < 5s
- ⏱️ Carregamento de filtros < 200ms

### Adoção
- 📈 % de usuários usando filtros salvos
- 📈 Quantidade de imports por semana
- 📈 Queries de busca fulltext

### Qualidade
- 🐛 Taxa de erro em imports < 5%
- 🐛 Bugs reportados após deploy
- 😊 NPS / Satisfação do usuário

---

## 🚀 Roadmap

### ✅ FASE 1 - COMPLETA (P1)
- [x] Busca Fulltext
- [x] Filtros Salvos
- [x] Import CSV
- [x] Import Excel

### 🔄 FASE 2 - EM ANDAMENTO (P2)
- [ ] Export melhorado (CSV/Excel/PDF)
- [ ] Bulk Actions UI
- [ ] Histórico Completo
- [ ] Restore otimizado

### 📋 FASE 3 - PLANEJADA (P3-P4)
- [ ] Infinite Scroll
- [ ] Duplicação inteligente
- [ ] Versionamento (sistemas críticos)
- [ ] Filtros Avançados UI

---

## 🤝 Contribuindo

Para adicionar uma nova funcionalidade:

1. **Criar hook/lib** em `/hooks/` ou `/lib/`
2. **Criar componente** em `/components/`
3. **Criar migration** se precisar (em `/migrations/`)
4. **Documentar** no README
5. **Testar** em pelo menos 2 sistemas
6. **Commit** com mensagem descritiva

---

## 📞 Suporte

Para dúvidas ou problemas:

- 📖 Leia este README completo
- 🔍 Veja exemplos de uso nos arquivos
- 💬 Consulte a equipe de desenvolvimento
- 🐛 Reporte bugs no sistema de tickets

---

## ✅ Checklist de Implementação por Sistema

Use este checklist ao implementar em cada sistema:

```
Sistema: __________________

FASE 1 (P1):
- [ ] Busca Fulltext implementada
- [ ] Filtros Salvos implementados
- [ ] Import CSV implementado
- [ ] Import Excel implementado
- [ ] Migrations aplicadas
- [ ] Testes realizados
- [ ] Deploy em staging
- [ ] Deploy em produção
- [ ] Documentação atualizada

FASE 2 (P2):
- [ ] Export melhorado
- [ ] Bulk Actions
- [ ] Histórico
- [ ] Restore

VALIDAÇÃO:
- [ ] Performance < 2s
- [ ] Sem erros de console
- [ ] RLS funcionando
- [ ] Mobile responsivo
- [ ] Feedback do usuário coletado
```

---

**Versão:** 1.0.0  
**Última Atualização:** 2026-01-02  
**Autor:** Equipe de Desenvolvimento  
**Licença:** MIT
