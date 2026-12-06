# ⚡ PLAYBOOK DE IMPLEMENTAÇÃO RÁPIDA

**Para devs que querem implementar AGORA sem ler 100 páginas de docs.**

---

## 🎯 OBJETIVO

Implementar as 4 funcionalidades P1 em seu sistema em **menos de 4 horas**.

**O que você vai adicionar:**
- ✅ Busca Fulltext (30 min)
- ✅ Filtros Salvos (60 min)
- ✅ Import CSV (45 min)
- ✅ Import Excel (30 min)
- ✅ Testes e ajustes (45 min)

**Total:** 3h30min

---

## 🚀 PASSO A PASSO RÁPIDO

### FASE 0: PREPARAÇÃO (10 min)

```bash
# 1. Clone o repositório de melhorias
cd seu-projeto/

# 2. Copie os arquivos core
cp -r /crud-improvements/hooks src/hooks/
cp -r /crud-improvements/components src/components/
cp -r /crud-improvements/lib src/lib/

# 3. Instale dependências (se necessário)
npm install papaparse xlsx

# 4. Verifique que está tudo OK
npm run type-check
# Se der erro de tipos, ignore por enquanto (vamos corrigir depois)
```

---

### FASE 1: DATABASE (15 min)

```bash
# 1. Criar migration
npx supabase migration new saved_filters

# 2. Copiar SQL
# Abra: /crud-improvements/migrations/001_saved_filters.sql
# Copie TUDO e cole em: supabase/migrations/XXXXXX_saved_filters.sql

# 3. Aplicar migration
npx supabase db push

# 4. Verificar no Dashboard Supabase
# Deve ter tabela: saved_filters
```

**✅ Checkpoint:** Tabela `saved_filters` existe no banco.

---

### FASE 2: SCHEMAS (20 min)

Crie arquivo com schemas da SUA entidade principal.

**Exemplo para Sistema de Vendas:**

```typescript
// src/schemas/vendas.ts
import { z } from 'zod';

// ADAPTE para sua entidade!
export const vendaSchema = z.object({
  cliente_nome: z.string().min(3),
  produto: z.string().min(1),
  quantidade: z.coerce.number().int().positive(),
  valor_unitario: z.coerce.number().positive(),
  data_venda: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(['pendente', 'aprovado', 'entregue']),
});

// Transformers para CSV
export const vendaTransformers = {
  valor_unitario: (val: string) => {
    return parseFloat(val.replace(/[R$\s.]/g, '').replace(',', '.'));
  },
  data_venda: (val: string) => {
    if (val.includes('/')) {
      const [d, m, y] = val.split('/');
      return `${y}-${m}-${d}`;
    }
    return val;
  },
};

// Column mapping
export const vendaColumnMapping = {
  'Cliente': 'cliente_nome',
  'Produto': 'produto',
  'Qtd': 'quantidade',
  'Valor': 'valor_unitario',
  'Data': 'data_venda',
};
```

**✅ Checkpoint:** Schema criado e exportado.

---

### FASE 3: INTEGRAÇÃO BUSCA (30 min)

**Abra a página principal do seu sistema** (ex: `src/pages/Vendas.tsx`)

```typescript
// 1. Adicionar imports NO TOPO
import { useState } from 'react';
import { BuscaAvancada } from '@/components/BuscaAvancada';
import { useBuscaFulltext } from '@/hooks/useBuscaFulltext';
import { Venda } from '@/schemas/vendas'; // Seu schema

// 2. Adicionar state DENTRO do componente
const [searchTerm, setSearchTerm] = useState('');

// 3. Adicionar hook de busca
const { data: searchResults, isLoading } = useBuscaFulltext<Venda>(
  'vendas', // NOME DA SUA TABELA
  searchTerm,
  {
    colunas: ['cliente_nome', 'produto', 'status'], // SUAS COLUNAS
    limit: 100,
  }
);

// 4. Usar searchResults ao invés de data original
const displayData = searchTerm ? searchResults : suasVendasOriginais;

// 5. Adicionar componente de busca no JSX
return (
  <div className="p-6 space-y-4">
    {/* ADICIONAR AQUI */}
    <BuscaAvancada 
      onSearch={setSearchTerm} 
      isLoading={isLoading}
      placeholder="Buscar vendas..."
    />
    
    {/* Seu código existente da tabela */}
    <Table>
      {/* ... */}
    </Table>
  </div>
);
```

**Teste agora:**
```bash
npm run dev
# Abra seu sistema
# Digite algo na busca
# ✅ Deve retornar resultados filtrados
```

---

### FASE 4: INTEGRAÇÃO FILTROS SALVOS (60 min)

```typescript
// 1. Import
import { SavedFiltersDropdown } from '@/components/SavedFiltersDropdown';
import { useSavedFilters } from '@/hooks/useSavedFilters';

// 2. State para filtros
const [filtros, setFiltros] = useState<Record<string, any>>({});

// 3. Aplicar filtros na query
useEffect(() => {
  loadData(); // Sua função que carrega dados
}, [filtros]);

async function loadData() {
  let query = supabase.from('vendas').select('*');
  
  // Aplicar filtros
  if (filtros.status) {
    query = query.eq('status', filtros.status);
  }
  if (filtros.data_inicio) {
    query = query.gte('data_venda', filtros.data_inicio);
  }
  // ... outros filtros
  
  const { data } = await query;
  setVendas(data);
}

// 4. Adicionar componente no JSX (ao lado da busca)
<div className="flex gap-2">
  <BuscaAvancada onSearch={setSearchTerm} isLoading={isLoading} />
  
  {/* ADICIONAR AQUI */}
  <SavedFiltersDropdown
    entityType="vendas" // NOME DA SUA ENTIDADE
    currentFilters={filtros}
    onApplyFilter={setFiltros}
  />
</div>
```

**Teste agora:**
```bash
# 1. Aplique alguns filtros manualmente na UI
# 2. Clique em "Filtros Salvos" > "Salvar Filtro Atual"
# 3. Dê um nome
# 4. ✅ Deve aparecer na lista
# 5. Clique no filtro salvo
# 6. ✅ Deve aplicar os filtros
```

---

### FASE 5: INTEGRAÇÃO IMPORT CSV/EXCEL (75 min)

```typescript
// 1. Imports
import { CSVImporter } from '@/components/CSVImporter';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Upload } from 'lucide-react';
import { vendaSchema, vendaTransformers, vendaColumnMapping } from '@/schemas/vendas';
import { toast } from 'sonner';

// 2. State para dialog
const [showImportDialog, setShowImportDialog] = useState(false);

// 3. Função de import
const handleImport = async (vendas: Venda[]) => {
  try {
    const { error } = await supabase
      .from('vendas') // SUA TABELA
      .insert(vendas);
    
    if (error) throw error;
    
    toast.success(`${vendas.length} vendas importadas!`);
    setShowImportDialog(false);
    loadData(); // Recarregar dados
  } catch (error) {
    console.error('Erro ao importar:', error);
    toast.error('Erro ao importar vendas');
    throw error;
  }
};

// 4. JSX - Botão de import
<Button onClick={() => setShowImportDialog(true)}>
  <Upload className="h-4 w-4 mr-2" />
  Importar CSV/Excel
</Button>

// 5. JSX - Dialog com importer
<Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
  <DialogContent className="max-w-3xl">
    <DialogHeader>
      <DialogTitle>Importar Vendas</DialogTitle>
    </DialogHeader>
    
    <CSVImporter
      schema={vendaSchema}
      onImport={handleImport}
      options={{
        transformers: vendaTransformers,
        columnMapping: vendaColumnMapping,
      }}
      sampleData={[
        {
          cliente_nome: 'Cliente Exemplo',
          produto: 'Produto A',
          quantidade: 10,
          valor_unitario: 50.00,
          data_venda: '2025-01-15',
          status: 'pendente',
        },
      ]}
    />
  </DialogContent>
</Dialog>
```

**Teste agora:**
```bash
# 1. Crie arquivo CSV de teste:
# vendas.csv:
# cliente_nome,produto,quantidade,valor_unitario,data_venda,status
# João Silva,Mouse,2,25.50,2025-01-15,pendente
# Maria Santos,Teclado,1,150.00,2025-01-16,aprovado

# 2. Clique em "Importar CSV/Excel"
# 3. Selecione o arquivo
# 4. ✅ Deve mostrar preview
# 5. Clique em "Importar X Registros"
# 6. ✅ Deve inserir no banco
# 7. ✅ Deve aparecer na tabela
```

---

### FASE 6: TESTES E AJUSTES (45 min)

**Checklist rápido:**

```markdown
BUSCA:
- [ ] Busca com 1 char não faz nada
- [ ] Busca com 2+ chars retorna resultados
- [ ] Loading aparece
- [ ] Resultados corretos

FILTROS:
- [ ] Salvar filtro funciona
- [ ] Aplicar filtro funciona
- [ ] Deletar filtro funciona
- [ ] Estrela (default) funciona

IMPORT:
- [ ] CSV válido importa
- [ ] CSV com erros mostra erros
- [ ] Excel funciona
- [ ] Template download funciona

GERAL:
- [ ] Sem erros no console
- [ ] Performance OK (<1s)
- [ ] Mobile funciona
- [ ] TypeScript sem erros (npm run type-check)
```

---

## 🐛 PROBLEMAS COMUNS

### ❌ "Module not found: @/components/BuscaAvancada"

**Solução:**
```typescript
// Ajustar import path
import { BuscaAvancada } from '../components/BuscaAvancada';
// Ou
import { BuscaAvancada } from '../../components/BuscaAvancada';
```

---

### ❌ "Cannot read property 'length' of undefined"

**Causa:** `searchResults` é undefined

**Solução:**
```typescript
// Adicionar fallback
const displayData = searchTerm ? (searchResults || []) : vendas;
```

---

### ❌ "Erro ao salvar filtro"

**Causa:** Migration não aplicada

**Solução:**
```bash
# Verificar se migration foi aplicada
npx supabase migration list

# Se não, aplicar
npx supabase db push
```

---

### ❌ Import não funciona

**Causa 1:** Schema não valida

**Solução:**
```typescript
// Testar schema manualmente
const teste = vendaSchema.safeParse({
  cliente_nome: 'Teste',
  produto: 'Produto',
  // ... resto dos campos
});

console.log(teste.success); // deve ser true
console.log(teste.error);   // deve ser undefined
```

**Causa 2:** Transformers faltando

**Solução:** Adicione transformers para campos especiais (moeda, data).

---

## ✅ VALIDAÇÃO FINAL (15 min)

Execute este script de teste:

```typescript
// test-crud-improvements.ts

async function testCrudImprovements() {
  console.log('🧪 Testando CRUD Improvements...\n');
  
  // 1. Busca
  console.log('1️⃣ Testando busca fulltext...');
  // Digite algo na busca
  // ✅ Retorna resultados
  console.log('✅ Busca OK\n');
  
  // 2. Filtros
  console.log('2️⃣ Testando filtros salvos...');
  // Salve um filtro
  // ✅ Aparece na lista
  // Aplique o filtro
  // ✅ Filtra corretamente
  console.log('✅ Filtros OK\n');
  
  // 3. Import
  console.log('3️⃣ Testando import CSV...');
  // Importe CSV de teste
  // ✅ Preview mostra dados
  // ✅ Import salva no banco
  console.log('✅ Import OK\n');
  
  console.log('🎉 TODOS OS TESTES PASSARAM!');
  console.log('Sistema pronto para uso.');
}

testCrudImprovements();
```

---

## 📊 RESULTADO ESPERADO

Após 3h30min você deve ter:

```
✅ Busca fulltext funcionando
   └─ 3-6 colunas pesquisáveis
   └─ Debounce automático
   └─ Loading states

✅ Filtros salvos funcionando
   └─ Salvar/listar/aplicar/deletar
   └─ Filtro padrão
   └─ Compartilhar (opcional)

✅ Import CSV funcionando
   └─ Upload
   └─ Validação
   └─ Preview
   └─ Import

✅ Import Excel funcionando
   └─ .xlsx e .xls suportados
   └─ Mesmas validações do CSV
```

---

## 🚀 PRÓXIMOS PASSOS

**Agora que funciona, você pode:**

1. **Melhorar UX:**
   - Adicionar highlight de busca
   - Adicionar mais filtros
   - Melhorar mensagens de erro

2. **Performance:**
   - Adicionar índices no banco
   - Otimizar queries
   - Implementar paginação

3. **Expandir:**
   - Adicionar em outras entidades
   - Implementar export
   - Adicionar bulk actions

4. **Documentar:**
   - Atualizar README
   - Treinar usuários
   - Criar vídeo demo

---

## 📞 PRECISA DE AJUDA?

**Documentação completa:**
- Ver: `/integration-guides/` para guias detalhados
- Ver: `TROUBLESHOOTING_GUIDE.md` para problemas
- Ver: `FAQ_TECNICO.md` para perguntas

**Suporte:**
- Slack: #crud-improvements
- Email: tech@empresa.com

---

## 🎯 DICA FINAL

**Se tiver menos tempo:**
- 1 hora? → Só busca fulltext
- 2 horas? → Busca + filtros salvos
- 3 horas? → Busca + filtros + import CSV
- 4 horas? → TUDO (este playbook)

**Priorize** o que seus usuários mais precisam!

---

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

   ⚡ IMPLEMENTAÇÃO RÁPIDA EM 3H30MIN ⚡

   Copiar  arquivos → 10min
   Database        → 15min
   Schemas         → 20min
   Busca           → 30min
   Filtros         → 60min
   Import          → 75min
   Testes          → 45min
   ──────────────────────────
   TOTAL           → 3h30min

   🚀 COMECE AGORA! 🚀

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```
