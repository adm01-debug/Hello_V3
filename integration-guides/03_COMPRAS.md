# 🛒 GUIA DE INTEGRAÇÃO - SISTEMA DE COMPRAS

**Prioridade:** 🟡 P2 - ALTA  
**Sistema:** Sistema de Compras (Procurement)  
**Status Atual:** 80% - Precisa melhorar busca fulltext  

---

## 📋 CHECKLIST DE IMPLEMENTAÇÃO

- [ ] **1. Melhorar Busca Fulltext** (apenas 2 colunas → 5+ colunas)
- [ ] **2. Aplicar Migration Filtros Salvos**
- [ ] **3. Copiar Arquivos Core**
- [ ] **4. Criar Schemas Zod** (produtos, pedidos, fornecedores)
- [ ] **5. Integrar em Produtos**
- [ ] **6. Integrar em Pedidos**
- [ ] **7. Integrar em Fornecedores**
- [ ] **8. Testar Import CSV/Excel**
- [ ] **9. Testar Busca Melhorada**
- [ ] **10. Deploy Staging + Produção**

---

## 🎯 PROBLEMA ATUAL

### Busca Fulltext Limitada

**Antes:**
```typescript
// Apenas 2 colunas
const { data } = useBuscaFulltext('produtos', searchTerm, ['nome', 'codigo']);
```

**Problema:**
- ❌ Não busca em descrição
- ❌ Não busca em categoria
- ❌ Não busca em fornecedor
- ❌ Usuários reclamam que "não encontra nada"

**Depois:**
```typescript
// 5+ colunas
const { data } = useBuscaFulltext('produtos', searchTerm, [
  'nome',
  'codigo',
  'descricao',
  'categoria',
  'fornecedor',
  'aplicacao',
]);
```

---

## 📝 PASSO 1: Schemas Zod

```typescript
// src/schemas/compras.schemas.ts

import { z } from 'zod';

/**
 * Schema para Produto
 */
export const produtoSchema = z.object({
  // Identificação
  codigo: z.string()
    .min(1, 'Código é obrigatório')
    .max(50, 'Código muito longo')
    .regex(/^[A-Z0-9-]+$/, 'Código deve conter apenas letras maiúsculas, números e hífens'),
  
  codigo_barras: z.string()
    .regex(/^\d{13}$/, 'Código de barras deve ter 13 dígitos')
    .optional(),
  
  nome: z.string()
    .min(3, 'Nome muito curto')
    .max(200, 'Nome muito longo'),
  
  descricao: z.string()
    .max(1000, 'Descrição muito longa')
    .optional(),
  
  // Categorização
  categoria: z.string()
    .min(2, 'Categoria é obrigatória')
    .max(100),
  
  subcategoria: z.string()
    .max(100)
    .optional(),
  
  marca: z.string()
    .max(100)
    .optional(),
  
  // Fornecedor
  fornecedor: z.string()
    .min(2, 'Fornecedor é obrigatório')
    .max(200),
  
  fornecedor_codigo: z.string()
    .max(50)
    .optional(),
  
  // Preços
  preco_custo: z.coerce.number()
    .positive('Preço de custo deve ser positivo')
    .max(1000000, 'Preço máximo: R$ 1.000.000,00'),
  
  preco_venda: z.coerce.number()
    .positive('Preço de venda deve ser positivo')
    .max(1000000, 'Preço máximo: R$ 1.000.000,00')
    .refine((val, ctx) => {
      const custo = ctx.parent.preco_custo;
      return val >= custo;
    }, 'Preço de venda deve ser maior ou igual ao custo'),
  
  margem_lucro: z.coerce.number()
    .min(0, 'Margem não pode ser negativa')
    .max(1000, 'Margem máxima: 1000%')
    .optional(),
  
  // Estoque
  estoque_atual: z.coerce.number()
    .int('Estoque deve ser número inteiro')
    .nonnegative('Estoque não pode ser negativo')
    .default(0),
  
  estoque_minimo: z.coerce.number()
    .int()
    .nonnegative()
    .default(0),
  
  estoque_maximo: z.coerce.number()
    .int()
    .nonnegative()
    .optional(),
  
  localizacao_estoque: z.string()
    .max(100)
    .optional(),
  
  // Unidades
  unidade_medida: z.enum(['UN', 'CX', 'PC', 'KG', 'L', 'M', 'M2', 'M3'], {
    errorMap: () => ({ message: 'Unidade de medida inválida' })
  }).default('UN'),
  
  quantidade_embalagem: z.coerce.number()
    .int()
    .positive()
    .default(1),
  
  // Informações adicionais
  ncm: z.string()
    .regex(/^\d{8}$/, 'NCM deve ter 8 dígitos')
    .optional(),
  
  cest: z.string()
    .regex(/^\d{7}$/, 'CEST deve ter 7 dígitos')
    .optional(),
  
  peso: z.coerce.number()
    .positive()
    .optional(),
  
  dimensoes: z.string()
    .max(100)
    .optional(), // Ex: "10x20x30cm"
  
  aplicacao: z.string()
    .max(500)
    .optional(),
  
  observacoes: z.string()
    .max(1000)
    .optional(),
  
  // Status
  status: z.enum(['ativo', 'inativo', 'descontinuado'])
    .default('ativo'),
  
  is_controlado: z.boolean()
    .default(false),
  
  requer_aprovacao: z.boolean()
    .default(false),
});

export type Produto = z.infer<typeof produtoSchema>;

/**
 * Schema para Pedido de Compra
 */
export const pedidoCompraSchema = z.object({
  // Identificação
  numero_pedido: z.string()
    .min(1, 'Número do pedido é obrigatório')
    .max(50),
  
  // Fornecedor
  fornecedor_id: z.string()
    .uuid('ID de fornecedor inválido'),
  
  fornecedor_nome: z.string()
    .min(2, 'Nome do fornecedor é obrigatório'),
  
  // Datas
  data_pedido: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de data inválido'),
  
  data_entrega_prevista: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  
  data_entrega_real: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  
  // Valores
  valor_total: z.coerce.number()
    .positive('Valor total deve ser positivo'),
  
  valor_frete: z.coerce.number()
    .nonnegative()
    .default(0),
  
  valor_desconto: z.coerce.number()
    .nonnegative()
    .default(0),
  
  valor_final: z.coerce.number()
    .positive(),
  
  // Condições
  forma_pagamento: z.enum([
    'a_vista',
    '30_dias',
    '60_dias',
    '30_60_dias',
    '30_60_90_dias',
    'parcelado',
  ]),
  
  prazo_entrega_dias: z.coerce.number()
    .int()
    .positive()
    .default(30),
  
  // Status
  status: z.enum([
    'rascunho',
    'aguardando_aprovacao',
    'aprovado',
    'enviado',
    'parcialmente_recebido',
    'recebido',
    'cancelado',
  ]).default('rascunho'),
  
  aprovado_por: z.string()
    .uuid()
    .optional(),
  
  data_aprovacao: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  
  // Observações
  observacoes: z.string()
    .max(1000)
    .optional(),
  
  condicoes_especiais: z.string()
    .max(500)
    .optional(),
});

export type PedidoCompra = z.infer<typeof pedidoCompraSchema>;

/**
 * Schema para Fornecedor
 */
export const fornecedorSchema = z.object({
  // Identificação
  razao_social: z.string()
    .min(3, 'Razão social é obrigatória')
    .max(200),
  
  nome_fantasia: z.string()
    .max(200)
    .optional(),
  
  cnpj: z.string()
    .regex(/^\d{14}$/, 'CNPJ deve ter 14 dígitos')
    .refine((cnpj) => validarCNPJ(cnpj), 'CNPJ inválido'),
  
  inscricao_estadual: z.string()
    .max(20)
    .optional(),
  
  // Contato
  email: z.string()
    .email('Email inválido')
    .toLowerCase(),
  
  telefone: z.string()
    .regex(/^\d{10,11}$/, 'Telefone deve ter 10-11 dígitos'),
  
  celular: z.string()
    .regex(/^\d{11}$/, 'Celular deve ter 11 dígitos')
    .optional(),
  
  contato_principal: z.string()
    .max(200)
    .optional(),
  
  // Endereço
  cep: z.string()
    .regex(/^\d{8}$/, 'CEP deve ter 8 dígitos'),
  
  endereco: z.string()
    .max(200),
  
  numero: z.string()
    .max(10),
  
  complemento: z.string()
    .max(100)
    .optional(),
  
  bairro: z.string()
    .max(100),
  
  cidade: z.string()
    .max(100),
  
  estado: z.string()
    .length(2, 'Estado deve ter 2 letras'),
  
  // Dados bancários
  banco: z.string()
    .max(100)
    .optional(),
  
  agencia: z.string()
    .regex(/^\d{4}$/)
    .optional(),
  
  conta: z.string()
    .max(20)
    .optional(),
  
  // Classificação
  categoria_fornecedor: z.enum([
    'materia_prima',
    'embalagem',
    'servicos',
    'equipamentos',
    'outros',
  ]),
  
  prazo_pagamento_padrao: z.enum([
    'a_vista',
    '30_dias',
    '60_dias',
    '30_60_dias',
    '30_60_90_dias',
  ]).default('30_dias'),
  
  prazo_entrega_padrao_dias: z.coerce.number()
    .int()
    .positive()
    .default(15),
  
  // Avaliação
  avaliacao: z.coerce.number()
    .min(0)
    .max(5)
    .optional(),
  
  observacoes: z.string()
    .max(1000)
    .optional(),
  
  // Status
  status: z.enum(['ativo', 'inativo', 'bloqueado'])
    .default('ativo'),
  
  is_preferencial: z.boolean()
    .default(false),
});

export type Fornecedor = z.infer<typeof fornecedorSchema>;

/**
 * Validação de CNPJ
 */
function validarCNPJ(cnpj: string): boolean {
  cnpj = cnpj.replace(/\D/g, '');
  
  if (cnpj.length !== 14) return false;
  if (/^(\d)\1{13}$/.test(cnpj)) return false;
  
  // Validação dos dígitos verificadores
  let tamanho = cnpj.length - 2;
  let numeros = cnpj.substring(0, tamanho);
  const digitos = cnpj.substring(tamanho);
  let soma = 0;
  let pos = tamanho - 7;
  
  for (let i = tamanho; i >= 1; i--) {
    soma += parseInt(numeros.charAt(tamanho - i)) * pos--;
    if (pos < 2) pos = 9;
  }
  
  let resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
  if (resultado !== parseInt(digitos.charAt(0))) return false;
  
  tamanho = tamanho + 1;
  numeros = cnpj.substring(0, tamanho);
  soma = 0;
  pos = tamanho - 7;
  
  for (let i = tamanho; i >= 1; i--) {
    soma += parseInt(numeros.charAt(tamanho - i)) * pos--;
    if (pos < 2) pos = 9;
  }
  
  resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
  return resultado === parseInt(digitos.charAt(1));
}

/**
 * Transformers para CSV
 */
export const produtoTransformers = {
  preco_custo: (val: string) => {
    return parseFloat(val.replace(/[R$\s.]/g, '').replace(',', '.'));
  },
  
  preco_venda: (val: string) => {
    return parseFloat(val.replace(/[R$\s.]/g, '').replace(',', '.'));
  },
  
  codigo: (val: string) => val.toUpperCase().trim(),
  
  is_controlado: (val: string) => {
    return ['sim', 'true', '1', 's'].includes(val.toLowerCase());
  },
};

/**
 * Column Mapping
 */
export const produtoColumnMapping = {
  'Código': 'codigo',
  'Code': 'codigo',
  'SKU': 'codigo',
  'Nome': 'nome',
  'Name': 'nome',
  'Product': 'nome',
  'Descrição': 'descricao',
  'Description': 'descricao',
  'Categoria': 'categoria',
  'Category': 'categoria',
  'Fornecedor': 'fornecedor',
  'Supplier': 'fornecedor',
  'Preço Custo': 'preco_custo',
  'Cost': 'preco_custo',
  'Preço Venda': 'preco_venda',
  'Price': 'preco_venda',
  'Estoque': 'estoque_atual',
  'Stock': 'estoque_atual',
  'Estoque Mínimo': 'estoque_minimo',
  'Min Stock': 'estoque_minimo',
};
```

---

## 🔧 PASSO 2: Melhorar Busca em Produtos

```typescript
// src/pages/Produtos.tsx

import { useState } from 'react';
import { BuscaAvancada, HighlightText } from '@/components/BuscaAvancada';
import { SavedFiltersDropdown } from '@/components/SavedFiltersDropdown';
import { CSVImporter } from '@/components/CSVImporter';
import { useBuscaFulltext } from '@/hooks/useBuscaFulltext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import {
  produtoSchema,
  produtoTransformers,
  produtoColumnMapping,
  type Produto,
} from '@/schemas/compras.schemas';
import { Badge } from '@/components/ui/badge';
import { Package, Upload, Download, AlertTriangle } from 'lucide-react';

export function ProdutosPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filtros, setFiltros] = useState<Record<string, any>>({});

  // ✅ MELHORADA: Agora busca em 6 colunas!
  const { data: searchResults, isLoading } = useBuscaFulltext<Produto>(
    'produtos',
    searchTerm,
    {
      colunas: [
        'codigo',
        'nome',
        'descricao',
        'categoria',
        'fornecedor',
        'aplicacao',
      ],
      limit: 100,
      orderBy: { column: 'nome', ascending: true },
    }
  );

  const handleImport = async (produtos: Produto[]) => {
    try {
      // Calcular margem de lucro automaticamente
      const produtosComMargem = produtos.map(p => ({
        ...p,
        margem_lucro: ((p.preco_venda - p.preco_custo) / p.preco_custo) * 100,
      }));

      const { error } = await supabase
        .from('produtos')
        .insert(produtosComMargem);

      if (error) throw error;
      toast.success(`${produtos.length} produtos importados!`);
    } catch (error) {
      console.error('Erro ao importar:', error);
      toast.error('Erro ao importar produtos');
      throw error;
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Package className="h-8 w-8" />
            Produtos
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Busca aprimorada em 6 campos simultaneamente
          </p>
        </div>
      </div>

      {/* TOOLBAR */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <BuscaAvancada
            onSearch={setSearchTerm}
            isLoading={isLoading}
            placeholder="Buscar por código, nome, descrição, categoria, fornecedor, aplicação..."
            autoFocus
          />
        </div>

        <SavedFiltersDropdown
          entityType="produtos"
          currentFilters={filtros}
          onApplyFilter={setFiltros}
        />
      </div>

      {/* CARDS DE ALERTAS */}
      {searchResults && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Estoque Baixo</p>
                  <p className="text-2xl font-bold text-orange-600">
                    {searchResults.filter(p => 
                      p.estoque_atual <= p.estoque_minimo
                    ).length}
                  </p>
                </div>
                <AlertTriangle className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Sem Estoque</p>
                  <p className="text-2xl font-bold text-red-600">
                    {searchResults.filter(p => p.estoque_atual === 0).length}
                  </p>
                </div>
                <Package className="h-8 w-8 text-red-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Produtos</p>
                  <p className="text-2xl font-bold">{searchResults.length}</p>
                </div>
                <Package className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TABELA com Highlight */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Nome</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Fornecedor</TableHead>
                <TableHead>Estoque</TableHead>
                <TableHead className="text-right">Preço</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {searchResults?.map((produto) => (
                <TableRow key={produto.id}>
                  <TableCell className="font-mono">
                    <HighlightText text={produto.codigo} highlight={searchTerm} />
                  </TableCell>
                  <TableCell>
                    <HighlightText text={produto.nome} highlight={searchTerm} />
                  </TableCell>
                  <TableCell>
                    <HighlightText text={produto.categoria} highlight={searchTerm} />
                  </TableCell>
                  <TableCell>
                    <HighlightText text={produto.fornecedor} highlight={searchTerm} />
                  </TableCell>
                  <TableCell>
                    <Badge variant={
                      produto.estoque_atual === 0 ? 'destructive' :
                      produto.estoque_atual <= produto.estoque_minimo ? 'warning' :
                      'default'
                    }>
                      {produto.estoque_atual} {produto.unidade_medida}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    }).format(produto.preco_venda)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={
                      produto.status === 'ativo' ? 'default' :
                      produto.status === 'inativo' ? 'secondary' :
                      'outline'
                    }>
                      {produto.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* DIALOG IMPORT */}
      <Dialog open={showImport} onOpenChange={setShowImport}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Importar Produtos</DialogTitle>
            <DialogDescription>
              Faça upload de um arquivo CSV ou Excel com os produtos
            </DialogDescription>
          </DialogHeader>

          <CSVImporter
            schema={produtoSchema}
            onImport={handleImport}
            options={{
              transformers: produtoTransformers,
              columnMapping: produtoColumnMapping,
            }}
            sampleData={[
              {
                codigo: 'PROD-001',
                nome: 'Produto Exemplo',
                descricao: 'Descrição do produto',
                categoria: 'Eletrônicos',
                fornecedor: 'Fornecedor ABC',
                preco_custo: 50.00,
                preco_venda: 100.00,
                estoque_atual: 100,
                estoque_minimo: 10,
                unidade_medida: 'UN',
                status: 'ativo',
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

## ✅ CHECKLIST DE VALIDAÇÃO

### Busca Fulltext
- [ ] Busca retorna resultados em código
- [ ] Busca retorna resultados em nome
- [ ] Busca retorna resultados em descrição
- [ ] Busca retorna resultados em categoria
- [ ] Busca retorna resultados em fornecedor
- [ ] Busca retorna resultados em aplicação
- [ ] Highlight funciona em todos os campos
- [ ] Performance < 500ms

### Import CSV/Excel
- [ ] Upload de arquivo funciona
- [ ] Validação de código (uppercase + regex)
- [ ] Validação de CNPJ (fornecedor)
- [ ] Cálculo automático de margem
- [ ] Preview dos dados
- [ ] Erros detalhados
- [ ] Import confirma e salva

### Filtros Salvos
- [ ] Salvar filtro por categoria
- [ ] Salvar filtro por fornecedor
- [ ] Salvar filtro por estoque baixo
- [ ] Filtro padrão carrega automaticamente
- [ ] Compartilhar filtro com equipe

---

**Status:** ✅ PRONTO PARA IMPLEMENTAÇÃO  
**Tempo Estimado:** 3-4 horas  
**Prioridade:** 🟡 ALTA
