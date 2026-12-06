# 📦 GUIA DE INTEGRAÇÃO - ESTOKI WMS

**Prioridade:** 🟡 P2 - ALTA  
**Sistema:** ESTOKI WMS (Warehouse Management System)  
**Status Atual:** Parcial - Precisa Import CSV + Filtros Salvos + Busca Melhorada  

---

## 📋 CHECKLIST DE IMPLEMENTAÇÃO

- [ ] **1. Melhorar Busca Fulltext** (2 → 5 colunas)
- [ ] **2. Aplicar Migration Filtros Salvos**
- [ ] **3. Copiar Arquivos Core**
- [ ] **4. Criar Schemas Zod** (itens, movimentações, localizações)
- [ ] **5. Integrar em Inventário**
- [ ] **6. Integrar em Movimentações**
- [ ] **7. Testar Import CSV de produtos**
- [ ] **8. Testar Busca por localização**
- [ ] **9. Deploy Staging**
- [ ] **10. Deploy Produção**

---

## 🎯 ESPECIFICIDADES DO WMS

**Atenção:** WMS lida com:
- Localizações físicas (A01-15, B02-30, etc)
- Lotes e validades
- FIFO/FEFO
- Movimentações em tempo real
- Inventário rotativo

---

## 📝 PASSO 1: Schemas Zod

```typescript
// src/schemas/wms.schemas.ts

import { z } from 'zod';

/**
 * Schema para Item de Estoque
 */
export const itemEstoqueSchema = z.object({
  // Identificação
  sku: z.string()
    .min(1, 'SKU é obrigatório')
    .max(50)
    .regex(/^[A-Z0-9-]+$/, 'SKU deve conter apenas letras maiúsculas, números e hífens'),
  
  codigo_barras: z.string()
    .regex(/^\d{13}$/, 'Código de barras deve ter 13 dígitos (EAN-13)')
    .optional(),
  
  nome: z.string()
    .min(3, 'Nome muito curto')
    .max(200),
  
  descricao: z.string()
    .max(1000)
    .optional(),
  
  // Localização
  localizacao: z.string()
    .regex(/^[A-Z]\d{2}-\d{2}$/, 'Formato inválido. Use: A01-15')
    .refine((loc) => {
      const [corredor, posicao] = loc.split('-');
      const corridorNum = parseInt(corredor.substring(1));
      const posNum = parseInt(posicao);
      return corridorNum >= 1 && corridorNum <= 50 && posNum >= 1 && posNum <= 99;
    }, 'Localização fora dos limites (A01-A50, posição 01-99)'),
  
  zona: z.enum(['picking', 'armazenagem', 'expedicao', 'quarentena']),
  
  // Quantidades
  quantidade: z.coerce.number()
    .int('Quantidade deve ser número inteiro')
    .nonnegative('Quantidade não pode ser negativa'),
  
  quantidade_reservada: z.coerce.number()
    .int()
    .nonnegative()
    .default(0),
  
  quantidade_disponivel: z.coerce.number()
    .int()
    .nonnegative()
    .optional(), // Calculado: quantidade - quantidade_reservada
  
  // Unidades
  unidade_medida: z.enum(['UN', 'CX', 'PAL', 'KG', 'L']).default('UN'),
  
  quantidade_por_caixa: z.coerce.number()
    .int()
    .positive()
    .default(1),
  
  caixas_por_pallet: z.coerce.number()
    .int()
    .positive()
    .default(1),
  
  // Lote e Validade
  lote: z.string()
    .max(50)
    .optional(),
  
  data_fabricacao: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  
  data_validade: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((date) => {
      const d = new Date(date);
      const hoje = new Date();
      return d > hoje;
    }, 'Data de validade deve ser futura')
    .optional(),
  
  // Dimensões e Peso
  peso_kg: z.coerce.number()
    .positive()
    .optional(),
  
  altura_cm: z.coerce.number()
    .positive()
    .optional(),
  
  largura_cm: z.coerce.number()
    .positive()
    .optional(),
  
  profundidade_cm: z.coerce.number()
    .positive()
    .optional(),
  
  // Status
  status: z.enum([
    'disponivel',
    'reservado',
    'bloqueado',
    'avariado',
    'vencido',
  ]).default('disponivel'),
  
  temperatura_controlada: z.boolean().default(false),
  temperatura_ideal: z.coerce.number().optional(), // Em Celsius
  
  // Observações
  observacoes: z.string()
    .max(500)
    .optional(),
});

export type ItemEstoque = z.infer<typeof itemEstoqueSchema>;

/**
 * Schema para Movimentação
 */
export const movimentacaoSchema = z.object({
  // Tipo
  tipo: z.enum([
    'entrada',
    'saida',
    'transferencia',
    'ajuste',
    'inventario',
    'separacao',
  ]),
  
  // Item
  item_id: z.string().uuid('ID de item inválido'),
  sku: z.string().min(1),
  
  // Origem e Destino
  localizacao_origem: z.string()
    .regex(/^[A-Z]\d{2}-\d{2}$/)
    .optional()
    .nullable(),
  
  localizacao_destino: z.string()
    .regex(/^[A-Z]\d{2}-\d{2}$/)
    .optional()
    .nullable(),
  
  // Quantidade
  quantidade: z.coerce.number()
    .int()
    .positive('Quantidade deve ser positiva'),
  
  unidade_medida: z.enum(['UN', 'CX', 'PAL', 'KG', 'L']),
  
  // Lote
  lote: z.string().optional(),
  
  // Referências
  documento_referencia: z.string()
    .max(100)
    .optional(), // Ex: Nota Fiscal, Pedido
  
  pedido_id: z.string()
    .uuid()
    .optional(),
  
  // Responsável
  responsavel: z.string()
    .min(3, 'Nome do responsável é obrigatório')
    .max(200),
  
  // Data/Hora
  data_hora: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
    .default(() => new Date().toISOString()),
  
  // Observações
  motivo: z.string()
    .max(500)
    .optional(),
  
  observacoes: z.string()
    .max(1000)
    .optional(),
});

export type Movimentacao = z.infer<typeof movimentacaoSchema>;

/**
 * Schema para Localização Física
 */
export const localizacaoSchema = z.object({
  codigo: z.string()
    .regex(/^[A-Z]\d{2}-\d{2}$/, 'Use formato: A01-15'),
  
  corredor: z.string()
    .regex(/^[A-Z]\d{2}$/, 'Corredor deve ser letra + 2 dígitos'),
  
  nivel: z.coerce.number()
    .int()
    .min(1, 'Nível mínimo: 1')
    .max(6, 'Nível máximo: 6'),
  
  posicao: z.coerce.number()
    .int()
    .min(1)
    .max(99),
  
  zona: z.enum(['picking', 'armazenagem', 'expedicao', 'quarentena']),
  
  tipo: z.enum(['prateleira', 'pallet', 'gaveta', 'rack']),
  
  capacidade_maxima: z.coerce.number()
    .positive()
    .optional(), // Em unidades ou kg
  
  ocupacao_atual: z.coerce.number()
    .nonnegative()
    .default(0),
  
  status: z.enum(['disponivel', 'ocupada', 'manutencao', 'bloqueada'])
    .default('disponivel'),
  
  observacoes: z.string()
    .max(500)
    .optional(),
});

export type Localizacao = z.infer<typeof localizacaoSchema>;

/**
 * Transformers para CSV
 */
export const itemEstoqueTransformers = {
  sku: (val: string) => val.toUpperCase().trim(),
  
  quantidade: (val: string) => {
    return parseInt(val.replace(/[^\d]/g, ''));
  },
  
  temperatura_controlada: (val: string) => {
    return ['sim', 'true', '1', 's'].includes(val.toLowerCase());
  },
  
  data_validade: (val: string) => {
    if (val.includes('/')) {
      const [d, m, y] = val.split('/');
      return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }
    return val;
  },
};

/**
 * Column Mapping
 */
export const itemEstoqueColumnMapping = {
  'SKU': 'sku',
  'Código': 'sku',
  'Código de Barras': 'codigo_barras',
  'Barcode': 'codigo_barras',
  'Nome': 'nome',
  'Product': 'nome',
  'Localização': 'localizacao',
  'Location': 'localizacao',
  'Quantidade': 'quantidade',
  'Qty': 'quantidade',
  'Stock': 'quantidade',
  'Lote': 'lote',
  'Batch': 'lote',
  'Validade': 'data_validade',
  'Expiry': 'data_validade',
  'Zona': 'zona',
  'Zone': 'zona',
};

/**
 * Validação de Localização
 */
export function validarLocalizacao(codigo: string): boolean {
  const regex = /^[A-Z]\d{2}-\d{2}$/;
  if (!regex.test(codigo)) return false;
  
  const [corredor, posicao] = codigo.split('-');
  const corridorNum = parseInt(corredor.substring(1));
  const posNum = parseInt(posicao);
  
  return corridorNum >= 1 && corridorNum <= 50 && posNum >= 1 && posNum <= 99;
}

/**
 * Calcular Volume
 */
export function calcularVolume(item: Partial<ItemEstoque>): number | null {
  if (!item.altura_cm || !item.largura_cm || !item.profundidade_cm) {
    return null;
  }
  return (item.altura_cm * item.largura_cm * item.profundidade_cm) / 1000000; // m³
}
```

---

## 🔧 PASSO 2: Integração em Inventário

```typescript
// src/pages/Inventario.tsx

import { useState, useEffect } from 'react';
import { BuscaAvancada, HighlightText } from '@/components/BuscaAvancada';
import { SavedFiltersDropdown } from '@/components/SavedFiltersDropdown';
import { CSVImporter } from '@/components/CSVImporter';
import { useBuscaFulltext } from '@/hooks/useBuscaFulltext';
import { useSavedFilters } from '@/hooks/useSavedFilters';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import {
  itemEstoqueSchema,
  itemEstoqueTransformers,
  itemEstoqueColumnMapping,
  type ItemEstoque,
  validarLocalizacao,
} from '@/schemas/wms.schemas';
import { Badge } from '@/components/ui/badge';
import { Package, MapPin, AlertTriangle, Upload } from 'lucide-react';

export function InventarioPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filtros, setFiltros] = useState<Record<string, any>>({});
  const [showImport, setShowImport] = useState(false);

  // ✅ BUSCA MELHORADA: 5 colunas
  const { data: searchResults, isLoading } = useBuscaFulltext<ItemEstoque>(
    'itens_estoque',
    searchTerm,
    {
      colunas: [
        'sku',
        'nome',
        'localizacao',
        'lote',
        'codigo_barras',
      ],
      limit: 100,
    }
  );

  // Filtros salvos
  const { saveFilter } = useSavedFilters('itens_estoque');

  // Import
  const handleImport = async (itens: ItemEstoque[]) => {
    try {
      // Validar localizações antes de importar
      const localizacoesInvalidas = itens.filter(
        item => !validarLocalizacao(item.localizacao)
      );
      
      if (localizacoesInvalidas.length > 0) {
        toast.error(
          `${localizacoesInvalidas.length} itens com localização inválida`
        );
        return;
      }

      // Calcular quantidade disponível
      const itensProcessados = itens.map(item => ({
        ...item,
        quantidade_disponivel: item.quantidade - (item.quantidade_reservada || 0),
      }));

      const { error } = await supabase
        .from('itens_estoque')
        .insert(itensProcessados);

      if (error) throw error;
      
      toast.success(`${itens.length} itens importados!`);
      setShowImport(false);
    } catch (error) {
      console.error('Erro ao importar:', error);
      toast.error('Erro ao importar itens');
      throw error;
    }
  };

  const displayData = searchTerm ? searchResults : [];

  return (
    <div className="p-6 space-y-6">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Package className="h-8 w-8" />
            Inventário WMS
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Busca em SKU, Nome, Localização, Lote, Código de Barras
          </p>
        </div>
        
        <Button onClick={() => setShowImport(true)}>
          <Upload className="h-4 w-4 mr-2" />
          Importar CSV/Excel
        </Button>
      </div>

      {/* TOOLBAR */}
      <div className="flex gap-3">
        <div className="flex-1">
          <BuscaAvancada
            onSearch={setSearchTerm}
            isLoading={isLoading}
            placeholder="Buscar por SKU, nome, localização, lote..."
          />
        </div>

        <SavedFiltersDropdown
          entityType="itens_estoque"
          currentFilters={filtros}
          onApplyFilter={setFiltros}
        />
      </div>

      {/* ALERTAS */}
      {searchResults && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Itens</p>
                  <p className="text-2xl font-bold">{searchResults.length}</p>
                </div>
                <Package className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Vencendo (30d)</p>
                  <p className="text-2xl font-bold text-orange-600">
                    {searchResults.filter(item => {
                      if (!item.data_validade) return false;
                      const validade = new Date(item.data_validade);
                      const hoje = new Date();
                      const diff = validade.getTime() - hoje.getTime();
                      const dias = diff / (1000 * 60 * 60 * 24);
                      return dias <= 30 && dias > 0;
                    }).length}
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
                  <p className="text-sm text-muted-foreground">Vencidos</p>
                  <p className="text-2xl font-bold text-red-600">
                    {searchResults.filter(item => 
                      item.status === 'vencido' || 
                      (item.data_validade && new Date(item.data_validade) < new Date())
                    ).length}
                  </p>
                </div>
                <AlertTriangle className="h-8 w-8 text-red-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Bloqueados</p>
                  <p className="text-2xl font-bold text-gray-600">
                    {searchResults.filter(item => 
                      item.status === 'bloqueado'
                    ).length}
                  </p>
                </div>
                <Package className="h-8 w-8 text-gray-600" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TABELA */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Nome</TableHead>
                <TableHead>Localização</TableHead>
                <TableHead>Lote</TableHead>
                <TableHead>Validade</TableHead>
                <TableHead>Quantidade</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {searchResults?.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-mono">
                    <HighlightText text={item.sku} highlight={searchTerm} />
                  </TableCell>
                  <TableCell>
                    <HighlightText text={item.nome} highlight={searchTerm} />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      <HighlightText text={item.localizacao} highlight={searchTerm} />
                    </div>
                  </TableCell>
                  <TableCell>
                    <HighlightText text={item.lote || '-'} highlight={searchTerm} />
                  </TableCell>
                  <TableCell>
                    {item.data_validade ? (
                      <span className={
                        new Date(item.data_validade) < new Date()
                          ? 'text-red-600 font-semibold'
                          : ''
                      }>
                        {new Date(item.data_validade).toLocaleDateString('pt-BR')}
                      </span>
                    ) : (
                      '-'
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-semibold">
                        {item.quantidade} {item.unidade_medida}
                      </span>
                      {item.quantidade_reservada > 0 && (
                        <span className="text-xs text-muted-foreground">
                          {item.quantidade_reservada} reservadas
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={
                      item.status === 'disponivel' ? 'default' :
                      item.status === 'reservado' ? 'secondary' :
                      item.status === 'bloqueado' || item.status === 'vencido' ? 'destructive' :
                      'outline'
                    }>
                      {item.status}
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
            <DialogTitle>Importar Itens do Estoque</DialogTitle>
            <DialogDescription>
              ⚠️ Atenção: Localizações devem seguir formato A01-15 (Corredor-Posição)
            </DialogDescription>
          </DialogHeader>

          <CSVImporter
            schema={itemEstoqueSchema}
            onImport={handleImport}
            options={{
              transformers: itemEstoqueTransformers,
              columnMapping: itemEstoqueColumnMapping,
            }}
            sampleData={[
              {
                sku: 'PROD-001',
                nome: 'Produto Exemplo',
                localizacao: 'A01-15',
                zona: 'armazenagem',
                quantidade: 100,
                quantidade_reservada: 10,
                unidade_medida: 'UN',
                lote: 'LOTE2025001',
                data_validade: '2025-12-31',
                status: 'disponivel',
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

## ✅ CHECKLIST ESPECÍFICO WMS

### Funcionalidades WMS
- [ ] Busca por localização (A01-15)
- [ ] Busca por lote
- [ ] Alertas de validade (30 dias)
- [ ] Filtro por zona (picking, armazenagem, etc)
- [ ] Import com validação de localização
- [ ] Cálculo de quantidade disponível
- [ ] Destaque de itens vencidos

### Regras de Negócio
- [ ] FIFO implementado
- [ ] Bloqueio de itens vencidos
- [ ] Reservas atualizadas em tempo real
- [ ] Movimentações auditadas

---

**Status:** ✅ PRONTO PARA IMPLEMENTAÇÃO  
**Tempo Estimado:** 5-6 horas  
**Prioridade:** 🟡 ALTA (P2)
