# ⚡ QUICK START - CRUD IMPROVEMENTS
## Comece em 5 minutos!

---

## 🎯 OBJETIVO

Implementar **Busca Fulltext + Filtros Salvos + Import CSV/Excel** em qualquer um dos 16 sistemas em **menos de 1 hora**.

---

## 📋 PRÉ-REQUISITOS

✅ Projeto React + TypeScript  
✅ Supabase configurado  
✅ shadcn/ui instalado  
✅ TanStack React Query instalado  

---

## 🚀 PASSO A PASSO (5 MINUTOS)

### 1️⃣ BAIXAR ARQUIVOS (30 segundos)

```bash
# Arquivos já disponíveis em:
/mnt/user-data/outputs/shared-crud-improvements/

# Ou copie manualmente:
cd seu-projeto/
```

---

### 2️⃣ COPIAR PARA O PROJETO (1 minuto)

```bash
# Copiar hooks
cp -r shared-crud-improvements/hooks/* src/hooks/

# Copiar libs
cp -r shared-crud-improvements/lib/* src/lib/

# Copiar componentes
cp -r shared-crud-improvements/components/* src/components/
```

**Estrutura resultante:**
```
seu-projeto/
├── src/
│   ├── hooks/
│   │   ├── useBuscaFulltext.ts       ✅
│   │   ├── useDebouncedValue.ts      ✅
│   │   └── useSavedFilters.ts        ✅
│   ├── lib/
│   │   ├── csvImporter.ts            ✅
│   │   └── excelImporter.ts          ✅
│   └── components/
│       ├── BuscaAvancada.tsx         ✅
│       ├── SavedFiltersDropdown.tsx  ✅
│       └── DataImporter.tsx          ✅
```

---

### 3️⃣ EXECUTAR MIGRATION (1 minuto)

```bash
# Criar migration
npx supabase migration new saved_filters

# Copiar SQL (abrir arquivo e colar)
# Arquivo: shared-crud-improvements/migrations/001_saved_filters.sql

# Aplicar
npx supabase db push
```

**Verificar:**
```sql
-- No Supabase Dashboard → SQL Editor
SELECT * FROM saved_filters LIMIT 1;
-- Deve retornar vazio (mas sem erro)
```

---

### 4️⃣ USAR NA SUA PÁGINA (2 minutos)

#### Exemplo Completo: `ProdutosPage.tsx`

```tsx
import { useState, useEffect } from 'react';
import { useBuscaFulltext } from '@/hooks/useBuscaFulltext';
import { BuscaAvancada } from '@/components/BuscaAvancada';
import { SavedFiltersDropdown } from '@/components/SavedFiltersDropdown';
import { DataImporter } from '@/components/DataImporter';
import { z } from 'zod';

// 1. Definir schema para import
const produtoSchema = z.object({
  nome: z.string().min(1, 'Nome obrigatório'),
  codigo: z.string().min(1, 'Código obrigatório'),
  preco: z.coerce.number().positive('Preço inválido'),
  categoria: z.string().optional(),
});

export function ProdutosPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({});

  // 2. Usar busca fulltext
  const { data: produtos, isLoading } = useBuscaFulltext('produtos', searchTerm, {
    columns: ['nome', 'codigo', 'descricao'],
    limit: 100,
  });

  // 3. Handler de importação
  const handleImport = async (dados: z.infer<typeof produtoSchema>[]) => {
    const { error } = await supabase
      .from('produtos')
      .insert(dados);
    
    if (error) throw error;
  };

  return (
    <div className="space-y-4">
      <h1>Produtos</h1>

      {/* Barra de ferramentas */}
      <div className="flex gap-2">
        {/* Busca */}
        <BuscaAvancada
          placeholder="Buscar produtos..."
          onSearch={setSearchTerm}
          isLoading={isLoading}
          resultCount={produtos?.length}
          className="flex-1"
        />

        {/* Filtros salvos */}
        <SavedFiltersDropdown
          entityType="produtos"
          currentFilters={filters}
          onApplyFilter={setFilters}
        />
      </div>

      {/* Importação (pode ser em modal/drawer) */}
      <DataImporter
        schema={produtoSchema}
        onImport={handleImport}
        entityName="produtos"
        allowedFormats={['csv', 'excel']}
      />

      {/* Lista de produtos */}
      {/* ... seu código existente ... */}
    </div>
  );
}
```

---

### 5️⃣ TESTAR (1 minuto)

```bash
# Iniciar dev server
npm run dev

# Testar busca:
1. Digite no input de busca
2. Veja resultados em tempo real

# Testar filtros:
1. Aplique alguns filtros na página
2. Clique em "Filtros" → "Salvar Filtro Atual"
3. Digite um nome
4. Clique em "Salvar"
5. Recarregue a página
6. Clique no filtro salvo para aplicar

# Testar import:
1. Clique em "Baixar Template"
2. Abra o CSV/Excel
3. Preencha com dados
4. Faça upload
5. Veja preview de validação
6. Clique em "Importar"
```

---

## 🎨 CUSTOMIZAÇÃO RÁPIDA

### Mudar cores do componente

```tsx
<BuscaAvancada 
  className="border-blue-500 focus-within:ring-blue-500"
  onSearch={setSearchTerm}
/>
```

### Buscar em colunas específicas

```tsx
const { data } = useBuscaFulltext('clientes', search, {
  columns: ['nome', 'email', 'cpf'], // Apenas esses campos
  minChars: 3, // Mínimo 3 caracteres
  limit: 50, // Máximo 50 resultados
});
```

### Validação customizada no import

```tsx
const schema = z.object({
  email: z.string().email('Email inválido'),
  cpf: z.string().regex(/^\d{11}$/, 'CPF deve ter 11 dígitos'),
  idade: z.coerce.number().min(18, 'Maior de 18 anos'),
});
```

---

## 🆘 TROUBLESHOOTING

### ❌ Erro: "Module not found"

**Causa:** Caminhos de import incorretos

**Solução:**
```tsx
// ✅ CORRETO (com @/)
import { BuscaAvancada } from '@/components/BuscaAvancada';

// ❌ ERRADO
import { BuscaAvancada } from '../../../components/BuscaAvancada';
```

---

### ❌ Erro: "Table saved_filters does not exist"

**Causa:** Migration não foi executada

**Solução:**
```bash
npx supabase db push

# Se não funcionar, execute manualmente no Supabase Dashboard
# Copie todo o SQL de migrations/001_saved_filters.sql
# Cole no SQL Editor e execute
```

---

### ❌ Filtros salvos não aparecem

**Causa:** RLS (Row Level Security) pode não estar configurado

**Solução:**
```sql
-- No Supabase Dashboard → SQL Editor
SELECT tablename, rowsecurity FROM pg_tables 
WHERE tablename = 'saved_filters';

-- Deve retornar: rowsecurity = true
-- Se false, execute:
ALTER TABLE saved_filters ENABLE ROW LEVEL SECURITY;
```

---

### ❌ Import não valida corretamente

**Causa:** Schema Zod muito restritivo ou formato errado

**Solução:**
```tsx
// Use z.coerce para conversão automática
const schema = z.object({
  preco: z.coerce.number(), // ✅ Converte "10.50" → 10.50
  ativo: z.coerce.boolean(), // ✅ Converte "true" → true
});

// OU use transform customizado
const result = await importCSV(file, schema, {
  transform: (row) => ({
    ...row,
    preco: parseFloat(row.preco.replace(',', '.')),
  }),
});
```

---

## 📚 RECURSOS ADICIONAIS

### Documentação Completa
📖 `README.md` - Guia completo com todos os detalhes

### Exemplos de Uso
💡 Todos os arquivos têm comentários JSDoc
💡 Ver seção `@example` em cada arquivo

### Suporte
🐛 Reportar bugs no sistema de tickets
💬 Perguntas: equipe de desenvolvimento

---

## ✅ CHECKLIST FINAL

Marque conforme implementa:

- [ ] Arquivos copiados para o projeto
- [ ] Migration executada com sucesso
- [ ] Busca fulltext funcionando
- [ ] Filtros salvos funcionando
- [ ] Import CSV funcionando
- [ ] Import Excel funcionando
- [ ] Testado em dev
- [ ] Testado em staging
- [ ] Deploy em produção
- [ ] Feedback dos usuários coletado

---

## 🎯 PRÓXIMOS PASSOS

Depois de implementar básico:

1. **Adicionar mais validações** no schema Zod
2. **Customizar templates** de CSV/Excel
3. **Ajustar colunas de busca** para seu caso
4. **Criar filtros padrão** úteis
5. **Treinar usuários** no uso das novas features

---

## 📊 TEMPO ESTIMADO

| Etapa | Tempo |
|-------|-------|
| Download arquivos | 30 seg |
| Copiar para projeto | 1 min |
| Executar migration | 1 min |
| Integrar na página | 2 min |
| Testar | 1 min |
| **TOTAL** | **~5 min** |

**Deploy completo em produção:** 30-60 min (incluindo testes)

---

**PRONTO! Você tem agora busca avançada, filtros salvos e importação de dados! 🎉**

**Próximo sistema:** Repita o processo (fica mais rápido a cada vez)

---

**Última atualização:** 02/01/2026  
**Versão:** 1.0.0  
**Status:** ✅ TESTADO E APROVADO
