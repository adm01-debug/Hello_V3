# 🚀 CRUD Improvements - Quick Start Guide

Bibliotecas e componentes reutilizáveis para melhorias CRUD em 16 sistemas empresariais.

---

## 📦 Estrutura de Arquivos

```
crud-improvements/
├── hooks/
│   ├── useBuscaFulltext.ts      (190 linhas)
│   ├── useDebouncedValue.ts     (50 linhas)
│   └── useSavedFilters.ts       (250 linhas)
├── components/
│   ├── BuscaAvancada.tsx        (150 linhas)
│   ├── SavedFiltersDropdown.tsx (350 linhas)
│   └── CSVImporter.tsx          (450 linhas)
├── lib/
│   ├── csvImporter.ts           (400 linhas)
│   └── excelImporter.ts         (350 linhas)
└── migrations/
    └── 001_saved_filters.sql    (150 linhas)
```

**Total:** 7 arquivos, ~2.800 linhas de código

---

## ⚡ Instalação Rápida

### 1. Copiar Arquivos

```bash
# No projeto alvo
cd your-project

# Copiar todos os arquivos
cp -r /crud-improvements/hooks/* src/hooks/
cp -r /crud-improvements/components/* src/components/
cp -r /crud-improvements/lib/* src/lib/
```

### 2. Aplicar Migration

```bash
# Criar nova migration
npx supabase migration new saved_filters

# Copiar conteúdo de 001_saved_filters.sql
# Aplicar
npx supabase db push
```

### 3. Instalar Dependências

Verificar se estão instaladas:

```json
{
  "dependencies": {
    "papaparse": "^5.4.1",
    "xlsx": "^0.18.5",
    "@tanstack/react-query": "^5.83.0",
    "zod": "^3.22.4",
    "sonner": "^1.3.1"
  }
}
```

---

## 🎯 Uso - Busca Fulltext

```tsx
import { BuscaAvancada } from '@/components/BuscaAvancada';
import { useBuscaFulltext } from '@/hooks/useBuscaFulltext';

function ProductsPage() {
  const [searchTerm, setSearchTerm] = useState('');

  const { data, isLoading } = useBuscaFulltext(
    'produtos',
    searchTerm,
    {
      colunas: ['nome', 'codigo', 'descricao'],
      limit: 50,
    }
  );

  return (
    <div>
      <BuscaAvancada onSearch={setSearchTerm} isLoading={isLoading} />
      {/* Renderizar resultados */}
    </div>
  );
}
```

---

## 💾 Uso - Filtros Salvos

```tsx
import { SavedFiltersDropdown } from '@/components/SavedFiltersDropdown';

function OrdersPage() {
  const [filtros, setFiltros] = useState({});

  return (
    <div>
      <SavedFiltersDropdown
        entityType="pedidos"
        currentFilters={filtros}
        onApplyFilter={setFiltros}
      />
      {/* Renderizar pedidos filtrados */}
    </div>
  );
}
```

---

## 📥 Uso - Import CSV

```tsx
import { CSVImporter } from '@/components/CSVImporter';
import { z } from 'zod';

const produtoSchema = z.object({
  nome: z.string().min(1),
  preco: z.coerce.number().positive(),
  estoque: z.coerce.number().int().nonnegative(),
});

function ImportPage() {
  const handleImport = async (produtos: any[]) => {
    const { error } = await supabase
      .from('produtos')
      .insert(produtos);
    
    if (error) throw error;
    toast.success('Importado!');
  };

  return (
    <CSVImporter
      schema={produtoSchema}
      onImport={handleImport}
      sampleData={[{ nome: 'Produto 1', preco: 100, estoque: 50 }]}
    />
  );
}
```

---

## 📊 Uso - Export CSV/Excel

```tsx
import { exportToCSV, exportToExcel } from '@/lib/csvImporter';

// Export CSV
exportToCSV(produtos, 'produtos.csv', ['nome', 'preco', 'estoque']);

// Export Excel
exportToExcel(produtos, 'produtos.xlsx', {
  sheetName: 'Produtos',
  columnHeaders: {
    nome: 'Nome do Produto',
    preco: 'Preço (R$)',
    estoque: 'Estoque Atual',
  },
});
```

---

## ✅ Checklist de Implementação

### Para CADA sistema:

- [ ] Copiar arquivos hooks/components/lib
- [ ] Aplicar migration saved_filters
- [ ] Verificar dependências instaladas
- [ ] Integrar na página principal
- [ ] Definir schema de validação
- [ ] Testar busca fulltext
- [ ] Testar filtros salvos
- [ ] Testar import CSV
- [ ] Testar import Excel
- [ ] Deploy em staging
- [ ] Validar com usuários
- [ ] Deploy em produção
- [ ] Monitorar métricas

---

## 🎯 Sistemas Prioritários

### FASE 1 (Semana 1-2):
1. ✅ Finance Hub
2. ✅ DP System
3. ✅ Sistema de Compras

### FASE 2 (Semana 3-4):
4. ESTOKI WMS
5. TaskGifts
6. FUXICO
7. HELLO Contact Center
8. MULTIPLIXE
9. SalesPro CRM

### FASE 3 (Semana 5-6):
10. Loggi-Flow
11. ZAPP
12. Fast Grava ES
13. Match ATS
14. Lalamove Guardian
15. Gifts Store
16. Bitrix24 Action

---

## 🐛 Troubleshooting

### Import não funciona
- Verificar encoding do CSV (UTF-8)
- Validar schema Zod
- Conferir formato das datas
- Checar tipos de dados

### Filtros não salvam
- Verificar RLS no Supabase
- Conferir autenticação do usuário
- Ver logs no console

### Busca lenta
- Adicionar índices no banco
- Reduzir número de colunas
- Usar paginação
- Limitar resultados

---

## 📚 Documentação Completa

Ver: `RELATORIO_CRUD_IMPROVEMENTS.md`

---

## 🤝 Suporte

Dúvidas? Ver documentação completa ou abrir issue.

---

**Status:** ✅ Pronto para usar  
**Versão:** 1.0.0  
**Data:** 30/12/2025
