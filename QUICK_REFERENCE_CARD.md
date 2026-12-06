# 🎴 QUICK REFERENCE CARD - CRUD IMPROVEMENTS

**Guia de bolso para desenvolvedores. Imprima e mantenha próximo!**

---

## ⚡ COMANDOS ESSENCIAIS

```bash
# Setup inicial
npm install papaparse xlsx
npx supabase migration new saved_filters
npx supabase db push

# Development
npm run dev
npm run type-check
npm run test

# Deploy
./deploy-crud-improvements.sh --system="Nome" --env=staging
./deploy-crud-improvements.sh --system="Nome" --env=production
```

---

## 📁 ESTRUTURA DE ARQUIVOS

```
src/
├── hooks/
│   ├── useBuscaFulltext.ts      ✅ Copiar
│   ├── useDebouncedValue.ts     ✅ Copiar
│   └── useSavedFilters.ts       ✅ Copiar
│
├── components/
│   ├── BuscaAvancada.tsx        ✅ Copiar
│   ├── SavedFiltersDropdown.tsx ✅ Copiar
│   └── CSVImporter.tsx          ✅ Copiar
│
├── lib/
│   ├── csvImporter.ts           ✅ Copiar
│   └── excelImporter.ts         ✅ Copiar
│
├── schemas/
│   └── [seu-sistema].schemas.ts ✏️ Criar
│
└── pages/
    └── [SuaPagina].tsx          ✏️ Editar

supabase/migrations/
└── XXXXXX_saved_filters.sql     ✅ Copiar
```

---

## 🔧 TEMPLATE BÁSICO DE SCHEMA

```typescript
// src/schemas/[sistema].schemas.ts
import { z } from 'zod';

export const [entidade]Schema = z.object({
  // String
  nome: z.string().min(3).max(200),
  
  // Número
  preco: z.coerce.number().positive(),
  
  // Email
  email: z.string().email().toLowerCase(),
  
  // Telefone BR
  telefone: z.string().regex(/^\d{10,11}$/),
  
  // CPF
  cpf: z.string()
    .regex(/^\d{11}$/)
    .refine(validarCPF, 'CPF inválido'),
  
  // Data
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  
  // Enum
  status: z.enum(['ativo', 'inativo']),
  
  // Opcional
  obs: z.string().max(500).optional(),
});

// Transformers
export const transformers = {
  preco: (val: string) => 
    parseFloat(val.replace(/[R$\s.]/g, '').replace(',', '.')),
  
  telefone: (val: string) => 
    val.replace(/\D/g, ''),
  
  data: (val: string) => {
    if (val.includes('/')) {
      const [d, m, y] = val.split('/');
      return `${y}-${m}-${d}`;
    }
    return val;
  },
};

// Column Mapping
export const columnMapping = {
  'Nome': 'nome',
  'Preço': 'preco',
  'E-mail': 'email',
};
```

---

## 🔍 INTEGRAR BUSCA (5 min)

```typescript
// 1. Imports
import { useState } from 'react';
import { BuscaAvancada } from '@/components/BuscaAvancada';
import { useBuscaFulltext } from '@/hooks/useBuscaFulltext';

// 2. State
const [searchTerm, setSearchTerm] = useState('');

// 3. Hook
const { data, isLoading } = useBuscaFulltext(
  'sua_tabela',
  searchTerm,
  { colunas: ['col1', 'col2', 'col3'] }
);

// 4. JSX
<BuscaAvancada onSearch={setSearchTerm} isLoading={isLoading} />
```

---

## 💾 INTEGRAR FILTROS SALVOS (10 min)

```typescript
// 1. Import
import { SavedFiltersDropdown } from '@/components/SavedFiltersDropdown';

// 2. State
const [filtros, setFiltros] = useState({});

// 3. JSX
<SavedFiltersDropdown
  entityType="sua_entidade"
  currentFilters={filtros}
  onApplyFilter={setFiltros}
/>
```

---

## 📥 INTEGRAR IMPORT CSV (15 min)

```typescript
// 1. Imports
import { CSVImporter } from '@/components/CSVImporter';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { seuSchema, transformers, columnMapping } from '@/schemas/seu-sistema';

// 2. Handler
const handleImport = async (data: T[]) => {
  const { error } = await supabase
    .from('sua_tabela')
    .insert(data);
  
  if (error) throw error;
  toast.success(`${data.length} registros importados!`);
};

// 3. JSX
<CSVImporter
  schema={seuSchema}
  onImport={handleImport}
  options={{
    transformers,
    columnMapping,
  }}
/>
```

---

## 🎨 BADGES DE STATUS

```typescript
<Badge variant={
  status === 'ativo' ? 'default' :
  status === 'pendente' ? 'secondary' :
  status === 'urgente' ? 'destructive' :
  'outline'
}>
  {status}
</Badge>
```

---

## 📊 CARDS DE ESTATÍSTICAS

```typescript
<Card>
  <CardContent className="pt-6">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-muted-foreground">Label</p>
        <p className="text-2xl font-bold">123</p>
      </div>
      <Package className="h-8 w-8 text-blue-600" />
    </div>
  </CardContent>
</Card>
```

---

## 🔢 VALIDAÇÕES COMUNS

```typescript
// CPF (11 dígitos)
z.string().regex(/^\d{11}$/)

// CNPJ (14 dígitos)
z.string().regex(/^\d{14}$/)

// Telefone BR (10-11 dígitos)
z.string().regex(/^\d{10,11}$/)

// CEP (8 dígitos)
z.string().regex(/^\d{8}$/)

// Email
z.string().email().toLowerCase()

// URL
z.string().url()

// UUID
z.string().uuid()

// Data ISO
z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

// Datetime ISO
z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)

// Moeda (positiva, max 1M)
z.coerce.number().positive().max(1000000)

// Inteiro não-negativo
z.coerce.number().int().nonnegative()

// Enum
z.enum(['opcao1', 'opcao2', 'opcao3'])

// Opcional com default
z.string().optional().default('valor')
```

---

## 🎯 REGEX PATTERNS BR

```typescript
// CPF: 000.000.000-00 ou 00000000000
/^\d{3}\.\d{3}\.\d{3}-\d{2}$|^\d{11}$/

// CNPJ: 00.000.000/0000-00 ou 00000000000000
/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$|^\d{14}$/

// Telefone: (00) 0000-0000 ou (00) 90000-0000
/^\(\d{2}\)\s?\d{4,5}-\d{4}$/

// CEP: 00000-000 ou 00000000
/^\d{5}-?\d{3}$/

// Placa veículo: ABC-1234 ou ABC1D23
/^[A-Z]{3}-?\d{1}[A-Z0-9]\d{2}$/

// Código de barras EAN-13
/^\d{13}$/
```

---

## 🚀 TRANSFORMERS COMUNS

```typescript
export const transformers = {
  // Moeda BR → Number
  moeda: (val: string) => 
    parseFloat(val.replace(/[R$\s.]/g, '').replace(',', '.')),
  
  // DD/MM/YYYY → YYYY-MM-DD
  data_br: (val: string) => {
    const [d, m, y] = val.split('/');
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  },
  
  // Remove não-numéricos
  apenas_numeros: (val: string) => 
    val.replace(/\D/g, ''),
  
  // Uppercase e trim
  uppercase: (val: string) => 
    val.toUpperCase().trim(),
  
  // Boolean
  boolean: (val: string) => 
    ['sim', 'true', '1', 's'].includes(val.toLowerCase()),
};
```

---

## 🎨 CORES TAILWIND

```typescript
// Status
'text-green-600'   // Sucesso, Ativo, OK
'text-blue-600'    // Info, Neutro
'text-orange-600'  // Warning, Atenção
'text-red-600'     // Erro, Crítico, Vencido
'text-gray-600'    // Desabilitado, Inativo

// Backgrounds
'bg-green-50'      // Success bg
'bg-red-50'        // Error bg
'bg-orange-50'     // Warning bg
'bg-blue-50'       // Info bg
```

---

## ⚠️ ERROS COMUNS

### "Module not found"
```bash
# Verificar path aliases
# tsconfig.json deve ter:
"paths": { "@/*": ["./src/*"] }
```

### "Table does not exist"
```bash
# Aplicar migration
npx supabase db push
```

### "RLS blocking query"
```sql
-- Verificar policies
SELECT * FROM pg_policies WHERE tablename = 'sua_tabela';
```

### "Validation failed"
```typescript
// Testar schema
const result = schema.safeParse(data);
console.log(result); // Ver erro específico
```

---

## 📝 CHECKLIST RÁPIDO

```markdown
Implementar nova feature:
□ Schema Zod criado
□ Transformers definidos
□ Column mapping configurado
□ Busca integrada (se aplicável)
□ Filtros integrados (se aplicável)
□ Import integrado (se aplicável)
□ Validações testadas
□ UI responsiva
□ TypeScript sem erros
□ Commit + push
```

---

## 🔗 LINKS ÚTEIS

```
Documentação Completa:
/mnt/user-data/outputs/INDICE_MASTER.md

Guias de Integração:
/mnt/user-data/outputs/integration-guides/

Templates:
/mnt/user-data/outputs/TEMPLATES_COPY_PASTE.md

Troubleshooting:
/mnt/user-data/outputs/TROUBLESHOOTING_GUIDE.md

FAQ:
/mnt/user-data/outputs/FAQ_TECNICO.md

Dashboard:
/mnt/user-data/outputs/DASHBOARD_STATUS.md
```

---

## 💡 DICAS PRO

1. **Sempre use transformers** para dados BR (moeda, data, telefone)
2. **Valide no schema**, não no código
3. **Teste com CSV real** antes de import grande
4. **Use debounce** em buscas (já implementado)
5. **Limite resultados** (100-200 max)
6. **Índices no banco** para colunas de busca
7. **RLS sempre** em tabelas sensíveis
8. **Audit log** em sistemas críticos

---

## 🆘 SUPORTE RÁPIDO

```
❌ Erro no import?
   → Ver TROUBLESHOOTING_GUIDE.md seção 3

❌ Busca lenta?
   → Ver TROUBLESHOOTING_GUIDE.md seção 4

❌ RLS bloqueando?
   → Ver TROUBLESHOOTING_GUIDE.md seção 5

❓ Dúvida geral?
   → Ver FAQ_TECNICO.md

💬 Precisa de ajuda?
   → Slack: #crud-improvements
```

---

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   
   🎴 QUICK REFERENCE CARD
   
   MANTENHA PRÓXIMO DURANTE IMPLEMENTAÇÃO
   TODOS OS COMANDOS E PATTERNS ESSENCIAIS
   
   ⚡ COPIAR • COLAR • IMPLEMENTAR ⚡
   
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

**Última atualização:** 31/12/2025  
**Versão:** 1.0.0  
**Imprima este documento e mantenha na sua mesa!**
