# 🏦 GUIA DE INTEGRAÇÃO - FINANCE HUB

**Prioridade:** 🔴 P1 - URGENTE  
**Sistema:** Finance Hub (Gestão Financeira)  
**Status Atual:** Parcial - Precisa Import CSV/Excel + Filtros Salvos  

---

## 📋 CHECKLIST DE IMPLEMENTAÇÃO

- [ ] **1. Aplicar Migration** (001_saved_filters.sql)
- [ ] **2. Copiar Arquivos Core** (hooks, components, lib)
- [ ] **3. Criar Schemas Zod** (lançamentos, categorias, contas)
- [ ] **4. Integrar na Página Principal** (Finance.tsx)
- [ ] **5. Testar Imports** (CSV + Excel)
- [ ] **6. Testar Filtros Salvos**
- [ ] **7. Testar Busca Fulltext**
- [ ] **8. Deploy Staging**
- [ ] **9. Validação com Usuários Beta**
- [ ] **10. Deploy Produção**

---

## 🗂️ ESTRUTURA DO SISTEMA

```
finance-hub/
├── src/
│   ├── hooks/
│   │   ├── useBuscaFulltext.ts         ← COPIAR
│   │   ├── useDebouncedValue.ts        ← COPIAR
│   │   └── useSavedFilters.ts          ← COPIAR
│   ├── components/
│   │   ├── BuscaAvancada.tsx           ← COPIAR
│   │   ├── SavedFiltersDropdown.tsx    ← COPIAR
│   │   └── CSVImporter.tsx             ← COPIAR
│   ├── lib/
│   │   ├── csvImporter.ts              ← COPIAR
│   │   └── excelImporter.ts            ← COPIAR
│   ├── schemas/
│   │   └── finance.schemas.ts          ← CRIAR NOVO
│   └── pages/
│       └── Finance.tsx                 ← MODIFICAR
└── supabase/
    └── migrations/
        └── 001_saved_filters.sql       ← APLICAR
```

---

## 📝 PASSO 1: Schemas Zod

```typescript
// src/schemas/finance.schemas.ts

import { z } from 'zod';

/**
 * Schema para Lançamento Financeiro
 * Usado em imports CSV/Excel e formulários
 */
export const lancamentoFinanceiroSchema = z.object({
  // Campos obrigatórios
  descricao: z.string()
    .min(3, 'Descrição deve ter no mínimo 3 caracteres')
    .max(200, 'Descrição muito longa'),
  
  valor: z.coerce.number()
    .positive('Valor deve ser positivo')
    .max(999999999, 'Valor máximo: R$ 999.999.999,00'),
  
  data: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de data inválido (use YYYY-MM-DD)')
    .refine((date) => {
      const d = new Date(date);
      return !isNaN(d.getTime());
    }, 'Data inválida'),
  
  tipo: z.enum(['receita', 'despesa'], {
    errorMap: () => ({ message: 'Tipo deve ser "receita" ou "despesa"' })
  }),
  
  categoria: z.string()
    .min(1, 'Categoria é obrigatória'),
  
  // Campos opcionais
  conta_id: z.string().uuid().optional(),
  centro_custo: z.string().optional(),
  fornecedor: z.string().optional(),
  cliente: z.string().optional(),
  numero_documento: z.string().optional(),
  observacoes: z.string().max(500).optional(),
  tags: z.string().optional(), // CSV de tags
  
  // Campos de recorrência
  is_recorrente: z.boolean().default(false),
  recorrencia_tipo: z.enum(['mensal', 'trimestral', 'anual']).optional(),
  recorrencia_fim: z.string().optional(),
});

export type LancamentoFinanceiro = z.infer<typeof lancamentoFinanceiroSchema>;

/**
 * Schema para Categoria
 */
export const categoriaSchema = z.object({
  nome: z.string().min(2).max(50),
  tipo: z.enum(['receita', 'despesa']),
  cor: z.string().regex(/^#[0-9A-F]{6}$/i, 'Cor inválida (use formato #RRGGBB)').optional(),
  icone: z.string().optional(),
  descricao: z.string().max(200).optional(),
});

export type Categoria = z.infer<typeof categoriaSchema>;

/**
 * Schema para Conta Bancária
 */
export const contaBancariaSchema = z.object({
  nome: z.string().min(3).max(100),
  banco: z.string().min(2),
  agencia: z.string().regex(/^\d{4}$/, 'Agência deve ter 4 dígitos'),
  conta: z.string().min(1),
  tipo: z.enum(['corrente', 'poupanca', 'investimento']),
  saldo_inicial: z.coerce.number().default(0),
  is_ativa: z.boolean().default(true),
});

export type ContaBancaria = z.infer<typeof contaBancariaSchema>;

/**
 * Transformers para import CSV
 * Converte strings do CSV para tipos corretos
 */
export const lancamentoTransformers = {
  valor: (val: string) => {
    // Remove R$, pontos e substitui vírgula por ponto
    return parseFloat(val.replace(/[R$\s.]/g, '').replace(',', '.'));
  },
  
  data: (val: string) => {
    // Aceita DD/MM/YYYY e converte para YYYY-MM-DD
    if (val.includes('/')) {
      const [dia, mes, ano] = val.split('/');
      return `${ano}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
    }
    return val;
  },
  
  tipo: (val: string) => val.toLowerCase().trim(),
  
  is_recorrente: (val: string) => {
    return ['sim', 'true', '1', 's'].includes(val.toLowerCase());
  },
};

/**
 * Mapeamento de colunas CSV → Schema
 * Para aceitar CSVs com headers diferentes
 */
export const lancamentoColumnMapping = {
  'Descrição': 'descricao',
  'Description': 'descricao',
  'Valor': 'valor',
  'Value': 'valor',
  'Amount': 'valor',
  'Data': 'data',
  'Date': 'data',
  'Tipo': 'tipo',
  'Type': 'tipo',
  'Categoria': 'categoria',
  'Category': 'categoria',
  'Fornecedor': 'fornecedor',
  'Supplier': 'fornecedor',
  'Cliente': 'cliente',
  'Customer': 'cliente',
};
```

---

## 🔧 PASSO 2: Integração na Página Finance

```typescript
// src/pages/Finance.tsx

import { useState, useEffect } from 'react';
import { BuscaAvancada } from '@/components/BuscaAvancada';
import { SavedFiltersDropdown } from '@/components/SavedFiltersDropdown';
import { CSVImporter } from '@/components/CSVImporter';
import { useBuscaFulltext } from '@/hooks/useBuscaFulltext';
import { useSavedFilters } from '@/hooks/useSavedFilters';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import {
  lancamentoFinanceiroSchema,
  lancamentoTransformers,
  lancamentoColumnMapping,
  type LancamentoFinanceiro,
} from '@/schemas/finance.schemas';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Download, Upload, Filter } from 'lucide-react';
import { exportToCSV, exportToExcel } from '@/lib/csvImporter';

export function FinancePage() {
  // ========== STATE ==========
  const [searchTerm, setSearchTerm] = useState('');
  const [filtros, setFiltros] = useState<Record<string, any>>({});
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [lancamentos, setLancamentos] = useState<LancamentoFinanceiro[]>([]);

  // ========== BUSCA FULLTEXT ==========
  const { data: searchResults, isLoading: isSearching } = useBuscaFulltext<LancamentoFinanceiro>(
    'lancamentos_financeiros',
    searchTerm,
    {
      colunas: ['descricao', 'categoria', 'fornecedor', 'cliente', 'numero_documento'],
      limit: 100,
      orderBy: { column: 'data', ascending: false },
    }
  );

  // ========== FILTROS SALVOS ==========
  const {
    filters: savedFilters,
    saveFilter,
    deleteFilter,
    setDefault,
  } = useSavedFilters('lancamentos_financeiros');

  // Auto-aplicar filtro padrão ao carregar
  useEffect(() => {
    const defaultFilter = savedFilters.find(f => f.is_default);
    if (defaultFilter && Object.keys(filtros).length === 0) {
      setFiltros(defaultFilter.filters);
    }
  }, [savedFilters]);

  // ========== CARREGAR DADOS ==========
  useEffect(() => {
    loadLancamentos();
  }, [filtros]);

  const loadLancamentos = async () => {
    let query = supabase
      .from('lancamentos_financeiros')
      .select('*')
      .order('data', { ascending: false });

    // Aplicar filtros
    if (filtros.tipo) {
      query = query.eq('tipo', filtros.tipo);
    }
    if (filtros.categoria) {
      query = query.eq('categoria', filtros.categoria);
    }
    if (filtros.data_inicio) {
      query = query.gte('data', filtros.data_inicio);
    }
    if (filtros.data_fim) {
      query = query.lte('data', filtros.data_fim);
    }
    if (filtros.valor_min) {
      query = query.gte('valor', filtros.valor_min);
    }
    if (filtros.valor_max) {
      query = query.lte('valor', filtros.valor_max);
    }

    const { data, error } = await query;
    if (error) {
      toast.error('Erro ao carregar lançamentos');
      return;
    }

    setLancamentos(data || []);
  };

  // ========== IMPORT CSV/EXCEL ==========
  const handleImport = async (data: LancamentoFinanceiro[]) => {
    try {
      const { error } = await supabase
        .from('lancamentos_financeiros')
        .insert(data);

      if (error) throw error;

      toast.success(`${data.length} lançamentos importados com sucesso!`);
      setShowImportDialog(false);
      loadLancamentos();
    } catch (error) {
      console.error('Erro ao importar:', error);
      toast.error('Erro ao importar lançamentos');
      throw error;
    }
  };

  // ========== EXPORT ==========
  const handleExportCSV = () => {
    const dataToExport = searchTerm ? searchResults : lancamentos;
    exportToCSV(
      dataToExport || [],
      'lancamentos_financeiros.csv',
      ['data', 'descricao', 'tipo', 'categoria', 'valor', 'fornecedor']
    );
    toast.success('CSV exportado!');
  };

  const handleExportExcel = () => {
    const dataToExport = searchTerm ? searchResults : lancamentos;
    exportToExcel(
      dataToExport || [],
      'lancamentos_financeiros.xlsx',
      {
        sheetName: 'Lançamentos',
        columnHeaders: {
          data: 'Data',
          descricao: 'Descrição',
          tipo: 'Tipo',
          categoria: 'Categoria',
          valor: 'Valor (R$)',
          fornecedor: 'Fornecedor',
        },
      }
    );
    toast.success('Excel exportado!');
  };

  // ========== SALVAR FILTRO ==========
  const handleSaveFilter = () => {
    const filterName = prompt('Nome do filtro:');
    if (!filterName) return;

    saveFilter({
      name: filterName,
      filters: filtros,
      description: `Filtro salvo em ${new Date().toLocaleDateString()}`,
    });
  };

  // ========== RENDER ==========
  const displayData = searchTerm ? searchResults : lancamentos;

  return (
    <div className="p-6 space-y-6">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Gestão Financeira</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowImportDialog(true)}>
            <Upload className="h-4 w-4 mr-2" />
            Importar
          </Button>
          <Button variant="outline" onClick={handleExportCSV}>
            <Download className="h-4 w-4 mr-2" />
            CSV
          </Button>
          <Button variant="outline" onClick={handleExportExcel}>
            <Download className="h-4 w-4 mr-2" />
            Excel
          </Button>
        </div>
      </div>

      {/* BARRA DE FERRAMENTAS */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <BuscaAvancada
            onSearch={setSearchTerm}
            isLoading={isSearching}
            placeholder="Buscar por descrição, categoria, fornecedor..."
            autoFocus
          />
        </div>

        <SavedFiltersDropdown
          entityType="lancamentos_financeiros"
          currentFilters={filtros}
          onApplyFilter={setFiltros}
        />

        <Button variant="outline" onClick={handleSaveFilter}>
          <Filter className="h-4 w-4 mr-2" />
          Salvar Filtro Atual
        </Button>
      </div>

      {/* STATS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total de Lançamentos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{displayData?.length || 0}</div>
          </CardContent>
        </Card>

        {/* Adicionar mais cards de stats... */}
      </div>

      {/* TABELA DE LANÇAMENTOS */}
      <Card>
        <CardContent className="p-0">
          {/* Sua tabela existente aqui */}
        </CardContent>
      </Card>

      {/* DIALOG DE IMPORT */}
      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Importar Lançamentos Financeiros</DialogTitle>
            <DialogDescription>
              Faça upload de um arquivo CSV ou Excel com seus lançamentos
            </DialogDescription>
          </DialogHeader>

          <CSVImporter
            schema={lancamentoFinanceiroSchema}
            onImport={handleImport}
            options={{
              transformers: lancamentoTransformers,
              columnMapping: lancamentoColumnMapping,
            }}
            sampleData={[
              {
                descricao: 'Pagamento Fornecedor ABC',
                valor: 1500.00,
                data: '2025-01-15',
                tipo: 'despesa',
                categoria: 'Fornecedores',
                fornecedor: 'ABC Ltda',
                observacoes: 'Compra de materiais',
              },
              {
                descricao: 'Recebimento Cliente XYZ',
                valor: 2500.00,
                data: '2025-01-20',
                tipo: 'receita',
                categoria: 'Vendas',
                cliente: 'XYZ SA',
              },
            ]}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
```

---

## 🧪 PASSO 3: Testes de Validação

```typescript
// src/__tests__/finance.integration.test.ts

import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FinancePage } from '@/pages/Finance';

describe('Finance Hub - Integração Completa', () => {
  beforeEach(() => {
    // Setup mock Supabase
  });

  it('deve carregar lançamentos ao abrir página', async () => {
    render(<FinancePage />);
    
    await waitFor(() => {
      expect(screen.getByText(/Total de Lançamentos/i)).toBeInTheDocument();
    });
  });

  it('deve buscar lançamentos por termo', async () => {
    render(<FinancePage />);
    const user = userEvent.setup();
    
    const searchInput = screen.getByPlaceholderText(/Buscar/i);
    await user.type(searchInput, 'fornecedor');
    
    await waitFor(() => {
      // Verificar resultados filtrados
    });
  });

  it('deve salvar filtro customizado', async () => {
    render(<FinancePage />);
    const user = userEvent.setup();
    
    // Aplicar filtros
    // Clicar em "Salvar Filtro Atual"
    // Verificar se aparece em "Filtros Salvos"
  });

  it('deve importar CSV com sucesso', async () => {
    render(<FinancePage />);
    
    const file = new File(
      ['descricao,valor,data,tipo,categoria\nTeste,100.00,2025-01-01,receita,Vendas'],
      'lancamentos.csv',
      { type: 'text/csv' }
    );
    
    // Upload file
    // Verificar preview
    // Confirmar import
    // Verificar se foi adicionado
  });

  it('deve exportar para Excel', async () => {
    render(<FinancePage />);
    const user = userEvent.setup();
    
    const exportBtn = screen.getByText(/Excel/i);
    await user.click(exportBtn);
    
    // Verificar se download foi iniciado
  });
});
```

---

## 📊 PASSO 4: Métricas e Monitoramento

```typescript
// src/lib/analytics.ts

import { supabase } from '@/integrations/supabase/client';

export async function trackFeatureUsage(
  feature: string,
  metadata?: Record<string, any>
) {
  await supabase.from('feature_usage').insert({
    feature,
    user_id: (await supabase.auth.getUser()).data.user?.id,
    metadata,
    timestamp: new Date().toISOString(),
  });
}

// Uso:
// trackFeatureUsage('filter_saved', { entity: 'lancamentos_financeiros' });
// trackFeatureUsage('csv_imported', { rows: 150 });
// trackFeatureUsage('fulltext_search', { term: 'fornecedor' });
```

---

## ✅ PASSO 5: Checklist Final

### Técnico
- [ ] Migration aplicada sem erros
- [ ] Todos os hooks importados corretamente
- [ ] TypeScript sem erros
- [ ] Console sem warnings
- [ ] Performance < 2s para carregar página

### Funcional
- [ ] Busca retorna resultados corretos
- [ ] Filtros aplicam corretamente
- [ ] Filtro salvo persiste após reload
- [ ] CSV import valida dados
- [ ] Excel import funciona
- [ ] Export CSV funciona
- [ ] Export Excel funciona

### UX
- [ ] Loading states visíveis
- [ ] Erros mostram mensagem clara
- [ ] Feedback de sucesso aparece
- [ ] Responsivo em mobile
- [ ] Acessível com teclado

### Segurança
- [ ] RLS ativo em `saved_filters`
- [ ] RLS ativo em `lancamentos_financeiros`
- [ ] Validação de input no backend
- [ ] Auditoria configurada (opcional)

---

## 🚀 DEPLOY

```bash
# Staging
npm run build
npm run deploy:staging

# Validar em staging
curl https://finance-hub-staging.app/health

# Produção (após validação)
npm run deploy:production
```

---

## 📞 SUPORTE

**Contato:** Equipe de Desenvolvimento  
**Slack:** #finance-hub-dev  
**Docs:** https://docs.finance-hub.internal

---

**Status:** ✅ PRONTO PARA IMPLEMENTAÇÃO  
**Tempo Estimado:** 4-6 horas  
**Prioridade:** 🔴 URGENTE
