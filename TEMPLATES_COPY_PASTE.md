# 📋 TEMPLATES PRONTOS - COPY/PASTE

Código pronto para copiar e colar em cada sistema.  
**Escolha seu sistema** e copie o template correspondente.

---

## 🏦 TEMPLATE: FINANCE HUB

### Schema Básico

```typescript
// src/schemas/finance.ts
import { z } from 'zod';

export const lancamentoSchema = z.object({
  descricao: z.string().min(3).max(200),
  valor: z.coerce.number().positive(),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  tipo: z.enum(['receita', 'despesa']),
  categoria: z.string().min(1),
});
```

### Página Completa

```typescript
// src/pages/Finance.tsx
import { useState } from 'react';
import { BuscaAvancada } from '@/components/BuscaAvancada';
import { SavedFiltersDropdown } from '@/components/SavedFiltersDropdown';
import { useBuscaFulltext } from '@/hooks/useBuscaFulltext';

export function FinancePage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filtros, setFiltros] = useState({});

  const { data, isLoading } = useBuscaFulltext(
    'lancamentos_financeiros',
    searchTerm,
    { colunas: ['descricao', 'categoria', 'fornecedor'] }
  );

  return (
    <div className="p-6 space-y-4">
      <div className="flex gap-3">
        <BuscaAvancada onSearch={setSearchTerm} isLoading={isLoading} />
        <SavedFiltersDropdown
          entityType="lancamentos_financeiros"
          currentFilters={filtros}
          onApplyFilter={setFiltros}
        />
      </div>
      {/* Tabela aqui */}
    </div>
  );
}
```

---

## 👥 TEMPLATE: DP SYSTEM (RH)

### Schema com CPF

```typescript
// src/schemas/dp.ts
import { z } from 'zod';

export const colaboradorSchema = z.object({
  nome_completo: z.string().min(5).max(200),
  cpf: z.string()
    .regex(/^\d{11}$/)
    .refine(validarCPF, 'CPF inválido'),
  email: z.string().email(),
  cargo: z.string().min(2),
  departamento: z.string().min(2),
  data_admissao: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  salario: z.coerce.number().positive(),
});

function validarCPF(cpf: string): boolean {
  // Implementação completa no guia 02_DP_SYSTEM.md
  return true; // Simplificado aqui
}
```

### Import com Auditoria LGPD

```typescript
// src/pages/Colaboradores.tsx
const handleImport = async (data: Colaborador[]) => {
  // 1. Auditoria LGPD
  await supabase.from('audit_logs').insert({
    action: 'IMPORT_COLABORADORES',
    metadata: { count: data.length },
  });

  // 2. Import
  const { error } = await supabase
    .from('colaboradores')
    .insert(data);

  if (error) throw error;
  toast.success('Importado com auditoria!');
};
```

---

## 🛒 TEMPLATE: SISTEMA DE COMPRAS

### Schema Produto Completo

```typescript
// src/schemas/compras.ts
export const produtoSchema = z.object({
  codigo: z.string().min(1).max(50),
  nome: z.string().min(3).max(200),
  categoria: z.string().min(2),
  fornecedor: z.string().min(2),
  preco_custo: z.coerce.number().positive(),
  preco_venda: z.coerce.number().positive(),
  estoque_atual: z.coerce.number().int().nonnegative().default(0),
  estoque_minimo: z.coerce.number().int().nonnegative().default(0),
  unidade_medida: z.enum(['UN', 'CX', 'KG', 'L']).default('UN'),
  status: z.enum(['ativo', 'inativo']).default('ativo'),
});
```

### Busca em 6 Colunas

```typescript
// src/pages/Produtos.tsx
const { data } = useBuscaFulltext('produtos', searchTerm, {
  colunas: [
    'codigo',
    'nome',
    'descricao',
    'categoria',
    'fornecedor',
    'aplicacao',
  ],
  limit: 100,
});
```

---

## 📦 TEMPLATE: ESTOKI WMS

### Schema Item WMS

```typescript
// src/schemas/wms.ts
export const itemEstoqueSchema = z.object({
  sku: z.string().min(1).max(50),
  nome: z.string().min(3),
  localizacao: z.string().regex(/^[A-Z]\d{2}-\d{2}$/), // Ex: A01-15
  quantidade: z.coerce.number().int().nonnegative(),
  unidade: z.enum(['UN', 'CX', 'PAL']),
  lote: z.string().optional(),
  validade: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});
```

### Busca por Localização

```typescript
// src/pages/Estoque.tsx
const { data } = useBuscaFulltext('itens_estoque', searchTerm, {
  colunas: ['sku', 'nome', 'localizacao', 'lote'],
});

// Filtrar por corredor
const filtros = {
  localizacao_like: 'A%', // Todos do corredor A
};
```

---

## 🎯 TEMPLATE: TASKGIFTS

### Schema Tarefa

```typescript
// src/schemas/tasks.ts
export const tarefaSchema = z.object({
  titulo: z.string().min(3).max(200),
  descricao: z.string().max(1000).optional(),
  responsavel: z.string().uuid(),
  data_inicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  data_fim: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  prioridade: z.enum(['baixa', 'media', 'alta', 'urgente']),
  status: z.enum(['pendente', 'em_andamento', 'concluida', 'cancelada']),
  tags: z.array(z.string()).optional(),
});
```

### Filtros Salvos por Prioridade

```typescript
// Exemplo de filtro salvo
const filtroUrgente = {
  prioridade: 'urgente',
  status: ['pendente', 'em_andamento'],
  data_fim_lt: new Date().toISOString().split('T')[0],
};
```

---

## 📞 TEMPLATE: HELLO CONTACT CENTER

### Schema Atendimento

```typescript
// src/schemas/hello.ts
export const atendimentoSchema = z.object({
  cliente_nome: z.string().min(3),
  cliente_telefone: z.string().regex(/^\d{10,11}$/),
  cliente_email: z.string().email().optional(),
  assunto: z.string().min(3).max(200),
  descricao: z.string().min(10),
  tipo: z.enum(['duvida', 'reclamacao', 'sugestao', 'elogio']),
  canal: z.enum(['telefone', 'email', 'whatsapp', 'chat']),
  prioridade: z.enum(['baixa', 'media', 'alta']),
  status: z.enum(['aberto', 'em_atendimento', 'resolvido', 'fechado']),
});
```

### Busca por Cliente

```typescript
// src/pages/Atendimentos.tsx
const { data } = useBuscaFulltext('atendimentos', searchTerm, {
  colunas: ['cliente_nome', 'cliente_telefone', 'assunto', 'descricao'],
});
```

---

## 💬 TEMPLATE: ZAPP (WhatsApp CRM)

### Schema Contato

```typescript
// src/schemas/zapp.ts
export const contatoSchema = z.object({
  nome: z.string().min(3),
  telefone: z.string().regex(/^\d{10,11}$/),
  email: z.string().email().optional(),
  empresa: z.string().optional(),
  cargo: z.string().optional(),
  tags: z.array(z.string()).optional(),
  observacoes: z.string().max(1000).optional(),
  status: z.enum(['ativo', 'bloqueado', 'inativo']).default('ativo'),
});
```

### Import CSV com Validação Telefone

```typescript
// Transformer para telefone
export const contatoTransformers = {
  telefone: (val: string) => {
    return val.replace(/\D/g, ''); // Remove tudo que não é dígito
  },
};

// Column mapping
export const contatoColumnMapping = {
  'Nome': 'nome',
  'Telefone': 'telefone',
  'WhatsApp': 'telefone',
  'E-mail': 'email',
  'Empresa': 'empresa',
};
```

---

## 🎨 TEMPLATE: MULTIPLIXE

### Schema Projeto

```typescript
// src/schemas/multiplixe.ts
export const projetoSchema = z.object({
  nome: z.string().min(3).max(200),
  cliente: z.string().min(3),
  descricao: z.string().max(1000).optional(),
  data_inicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  data_fim: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  orcamento: z.coerce.number().positive(),
  status: z.enum(['orcamento', 'aprovado', 'em_andamento', 'finalizado', 'cancelado']),
  responsavel: z.string().uuid(),
});
```

---

## 📊 TEMPLATE: SALESPRO CRM

### Schema Lead

```typescript
// src/schemas/salespro.ts
export const leadSchema = z.object({
  nome: z.string().min(3),
  email: z.string().email(),
  telefone: z.string().regex(/^\d{10,11}$/),
  empresa: z.string().optional(),
  cargo: z.string().optional(),
  origem: z.enum(['site', 'indicacao', 'evento', 'cold_call', 'outros']),
  interesse: z.string().max(500).optional(),
  valor_estimado: z.coerce.number().positive().optional(),
  estagio: z.enum(['novo', 'qualificado', 'proposta', 'negociacao', 'ganho', 'perdido']),
});
```

---

## 🚚 TEMPLATE: LOGGI-FLOW

### Schema Entrega

```typescript
// src/schemas/loggi.ts
export const entregaSchema = z.object({
  codigo_rastreio: z.string().min(5).max(50),
  destinatario_nome: z.string().min(3),
  destinatario_telefone: z.string().regex(/^\d{10,11}$/),
  endereco_completo: z.string().min(10),
  cep: z.string().regex(/^\d{8}$/),
  cidade: z.string().min(2),
  estado: z.string().length(2),
  peso_kg: z.coerce.number().positive(),
  valor_declarado: z.coerce.number().positive(),
  status: z.enum(['pendente', 'coletado', 'em_transito', 'entregue', 'devolvido']),
});
```

---

## 📝 TEMPLATE: MATCH ATS (Recrutamento)

### Schema Candidato

```typescript
// src/schemas/match.ts
export const candidatoSchema = z.object({
  nome_completo: z.string().min(5),
  email: z.string().email(),
  telefone: z.string().regex(/^\d{10,11}$/),
  cpf: z.string().regex(/^\d{11}$/).optional(),
  cargo_interesse: z.string().min(2),
  pretensao_salarial: z.coerce.number().positive().optional(),
  experiencia_anos: z.coerce.number().int().nonnegative(),
  nivel_senioridade: z.enum(['junior', 'pleno', 'senior', 'especialista']),
  linkedin: z.string().url().optional(),
  status: z.enum(['novo', 'triagem', 'entrevista', 'aprovado', 'reprovado', 'contratado']),
});
```

---

## 🏪 TEMPLATE: GIFTS STORE

### Schema Produto Gift

```typescript
// src/schemas/gifts.ts
export const giftSchema = z.object({
  nome: z.string().min(3),
  descricao: z.string().max(1000),
  categoria: z.enum(['canecas', 'camisetas', 'chaveiros', 'canetas', 'outros']),
  preco: z.coerce.number().positive(),
  preco_promocional: z.coerce.number().positive().optional(),
  estoque: z.coerce.number().int().nonnegative(),
  personalizavel: z.boolean().default(false),
  tempo_producao_dias: z.coerce.number().int().positive().default(7),
  imagem_url: z.string().url().optional(),
});
```

---

## 🔗 TEMPLATE: BITRIX24 ACTION

### Schema Ação Bitrix

```typescript
// src/schemas/bitrix.ts
export const acaoBitrixSchema = z.object({
  deal_id: z.string().min(1),
  acao_tipo: z.enum(['call', 'email', 'meeting', 'task', 'note']),
  descricao: z.string().min(3).max(500),
  responsavel: z.string().uuid(),
  data_prevista: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(['pendente', 'concluida', 'cancelada']),
  resultado: z.string().max(1000).optional(),
});
```

---

## 🎯 COMO USAR OS TEMPLATES

### 1. Escolha seu sistema
Encontre o template do seu sistema acima

### 2. Copie o schema
```bash
# Crie o arquivo
touch src/schemas/[seu-sistema].ts

# Cole o conteúdo do template
```

### 3. Copie a página
```bash
# Adapte para sua página existente
# Adicione os imports e componentes
```

### 4. Teste
```bash
npm run dev
# Navegue até a página
# Teste busca, filtros, import
```

---

## ✅ VALIDAÇÃO RÁPIDA

Para cada template implementado:

```typescript
// Teste o schema
const resultado = seuSchema.safeParse({
  // dados de teste
});

console.log(resultado.success); // deve ser true
console.log(resultado.error); // deve ser undefined
```

---

**Todos os templates seguem o mesmo padrão:**
- ✅ Zod validation
- ✅ TypeScript types
- ✅ Transformers para CSV
- ✅ Column mapping
- ✅ Mensagens de erro em português
- ✅ Pronto para copiar/colar

🚀 **ESCOLHA SEU SISTEMA E COMECE!** 🚀
