# 📞 GUIA DE INTEGRAÇÃO - HELLO CONTACT CENTER

**Prioridade:** 🟡 P2 - ALTA  
**Sistema:** HELLO Contact Center (Sistema de Atendimento)  
**Status Atual:** 60% - Precisa Import CSV + Filtros Salvos Melhorados + Export  

---

## 📋 CHECKLIST DE IMPLEMENTAÇÃO

- [ ] **1. Melhorar Filtros Salvos** (básico → completo)
- [ ] **2. Aplicar Migration Filtros Salvos**
- [ ] **3. Copiar Arquivos Core**
- [ ] **4. Criar Schemas Zod** (atendimentos, clientes, tickets)
- [ ] **5. Integrar Import CSV de Clientes**
- [ ] **6. Integrar Import de Atendimentos Históricos**
- [ ] **7. Melhorar Export com Filtros**
- [ ] **8. Testar Busca por Cliente/Assunto**
- [ ] **9. Deploy Staging**
- [ ] **10. Deploy Produção**

---

## 🎯 ESPECIFICIDADES DO CONTACT CENTER

**Atenção:** Sistema de alto volume com:
- Milhares de atendimentos/dia
- Múltiplos canais (telefone, email, WhatsApp, chat)
- SLA crítico (tempo de resposta)
- Priorização por tipo/urgência
- Histórico completo de interações

---

## 📝 PASSO 1: Schemas Zod

```typescript
// src/schemas/hello.schemas.ts

import { z } from 'zod';

/**
 * Schema para Atendimento
 */
export const atendimentoSchema = z.object({
  // Protocolo
  protocolo: z.string()
    .regex(/^ATD\d{8}$/, 'Protocolo deve seguir formato ATD12345678')
    .optional(), // Gerado automaticamente se não fornecido
  
  // Cliente
  cliente_nome: z.string()
    .min(3, 'Nome do cliente muito curto')
    .max(200),
  
  cliente_email: z.string()
    .email('Email inválido')
    .toLowerCase()
    .optional(),
  
  cliente_telefone: z.string()
    .regex(/^\d{10,11}$/, 'Telefone deve ter 10-11 dígitos')
    .transform(tel => tel.replace(/\D/g, '')),
  
  cliente_cpf: z.string()
    .regex(/^\d{11}$/, 'CPF deve ter 11 dígitos')
    .optional(),
  
  // Atendimento
  assunto: z.string()
    .min(5, 'Assunto muito curto')
    .max(200),
  
  descricao: z.string()
    .min(10, 'Descrição muito curta')
    .max(5000),
  
  tipo: z.enum([
    'duvida',
    'reclamacao',
    'sugestao',
    'elogio',
    'solicitacao',
    'cancelamento',
  ]),
  
  categoria: z.enum([
    'produto',
    'servico',
    'financeiro',
    'entrega',
    'tecnico',
    'comercial',
    'outros',
  ]),
  
  subcategoria: z.string()
    .max(100)
    .optional(),
  
  // Canal
  canal: z.enum([
    'telefone',
    'email',
    'whatsapp',
    'chat',
    'presencial',
    'redes_sociais',
  ]),
  
  origem_canal: z.string()
    .max(200)
    .optional(), // Ex: número WhatsApp, email específico
  
  // Prioridade e Status
  prioridade: z.enum(['baixa', 'media', 'alta', 'urgente'])
    .default('media'),
  
  status: z.enum([
    'aberto',
    'em_atendimento',
    'aguardando_cliente',
    'aguardando_area',
    'resolvido',
    'fechado',
    'cancelado',
  ]).default('aberto'),
  
  // Atribuição
  atendente_id: z.string()
    .uuid('ID de atendente inválido')
    .optional(),
  
  atendente_nome: z.string()
    .max(200)
    .optional(),
  
  departamento: z.enum([
    'suporte',
    'vendas',
    'financeiro',
    'tecnico',
    'gerencia',
  ]).optional(),
  
  // Datas e SLA
  data_abertura: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
    .default(() => new Date().toISOString()),
  
  data_primeira_resposta: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
    .optional(),
  
  data_resolucao: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
    .optional(),
  
  data_fechamento: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
    .optional(),
  
  sla_minutos: z.coerce.number()
    .int()
    .positive()
    .optional(), // Tempo máximo para resposta
  
  tempo_primeira_resposta_minutos: z.coerce.number()
    .int()
    .nonnegative()
    .optional(),
  
  tempo_resolucao_minutos: z.coerce.number()
    .int()
    .nonnegative()
    .optional(),
  
  // Resolução
  solucao: z.string()
    .max(5000)
    .optional(),
  
  motivo_fechamento: z.enum([
    'resolvido',
    'duplicado',
    'nao_aplicavel',
    'cliente_nao_retornou',
    'spam',
  ]).optional(),
  
  // Satisfação
  avaliacao: z.coerce.number()
    .min(1)
    .max(5)
    .optional(),
  
  comentario_avaliacao: z.string()
    .max(1000)
    .optional(),
  
  // Tags e Observações
  tags: z.array(z.string()).optional(),
  
  observacoes_internas: z.string()
    .max(2000)
    .optional(),
});

export type Atendimento = z.infer<typeof atendimentoSchema>;

/**
 * Schema para Cliente
 */
export const clienteSchema = z.object({
  // Identificação
  nome: z.string()
    .min(3, 'Nome muito curto')
    .max(200),
  
  email: z.string()
    .email('Email inválido')
    .toLowerCase(),
  
  telefone: z.string()
    .regex(/^\d{10,11}$/, 'Telefone: 10-11 dígitos'),
  
  telefone_alternativo: z.string()
    .regex(/^\d{10,11}$/)
    .optional(),
  
  cpf: z.string()
    .regex(/^\d{11}$/, 'CPF: 11 dígitos')
    .optional(),
  
  cnpj: z.string()
    .regex(/^\d{14}$/, 'CNPJ: 14 dígitos')
    .optional(),
  
  // Endereço
  cep: z.string()
    .regex(/^\d{8}$/, 'CEP: 8 dígitos')
    .optional(),
  
  endereco: z.string()
    .max(200)
    .optional(),
  
  cidade: z.string()
    .max(100)
    .optional(),
  
  estado: z.string()
    .length(2, 'Estado: 2 letras')
    .optional(),
  
  // Segmentação
  segmento: z.enum([
    'bronze',
    'prata',
    'ouro',
    'vip',
  ]).default('bronze'),
  
  origem: z.enum([
    'site',
    'indicacao',
    'marketing',
    'evento',
    'cold_call',
  ]).optional(),
  
  // Histórico
  total_atendimentos: z.coerce.number()
    .int()
    .nonnegative()
    .default(0),
  
  data_ultimo_atendimento: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}/)
    .optional(),
  
  avaliacao_media: z.coerce.number()
    .min(0)
    .max(5)
    .optional(),
  
  // Status
  status: z.enum(['ativo', 'inativo', 'bloqueado'])
    .default('ativo'),
  
  observacoes: z.string()
    .max(1000)
    .optional(),
});

export type Cliente = z.infer<typeof clienteSchema>;

/**
 * Schema para Interação (histórico de mensagens)
 */
export const interacaoSchema = z.object({
  atendimento_id: z.string().uuid(),
  
  tipo: z.enum(['mensagem', 'nota_interna', 'email', 'chamada']),
  
  remetente_tipo: z.enum(['cliente', 'atendente', 'sistema']),
  
  remetente_nome: z.string().max(200),
  
  conteudo: z.string().min(1).max(10000),
  
  anexos: z.array(z.object({
    nome: z.string(),
    url: z.string().url(),
    tipo: z.string(),
  })).optional(),
  
  data_hora: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
    .default(() => new Date().toISOString()),
});

export type Interacao = z.infer<typeof interacaoSchema>;

/**
 * Transformers para CSV
 */
export const atendimentoTransformers = {
  cliente_telefone: (val: string) => val.replace(/\D/g, ''),
  
  cliente_cpf: (val: string) => val.replace(/\D/g, ''),
  
  data_abertura: (val: string) => {
    if (val.includes('/')) {
      const [date, time] = val.split(' ');
      const [d, m, y] = date.split('/');
      return `${y}-${m}-${d}T${time || '00:00:00'}`;
    }
    return val;
  },
  
  prioridade: (val: string) => val.toLowerCase().trim(),
  
  avaliacao: (val: string) => {
    const num = parseInt(val);
    return isNaN(num) ? null : Math.max(1, Math.min(5, num));
  },
};

/**
 * Column Mapping
 */
export const atendimentoColumnMapping = {
  'Protocolo': 'protocolo',
  'Protocol': 'protocolo',
  'Ticket': 'protocolo',
  'Cliente': 'cliente_nome',
  'Customer': 'cliente_nome',
  'Nome': 'cliente_nome',
  'Email': 'cliente_email',
  'Telefone': 'cliente_telefone',
  'Phone': 'cliente_telefone',
  'Assunto': 'assunto',
  'Subject': 'assunto',
  'Descrição': 'descricao',
  'Description': 'descricao',
  'Tipo': 'tipo',
  'Type': 'tipo',
  'Canal': 'canal',
  'Channel': 'canal',
  'Status': 'status',
  'Prioridade': 'prioridade',
  'Priority': 'prioridade',
};

/**
 * Gerar protocolo único
 */
export function gerarProtocolo(): string {
  const timestamp = Date.now().toString().slice(-8);
  return `ATD${timestamp}`;
}

/**
 * Calcular SLA
 */
export function calcularSLA(
  dataAbertura: string,
  dataResposta: string
): number {
  const abertura = new Date(dataAbertura);
  const resposta = new Date(dataResposta);
  const diff = resposta.getTime() - abertura.getTime();
  return Math.floor(diff / (1000 * 60)); // Minutos
}

/**
 * Determinar prioridade automaticamente
 */
export function determinarPrioridade(
  tipo: string,
  categoria: string,
  segmento: string
): 'baixa' | 'media' | 'alta' | 'urgente' {
  // VIP sempre urgente
  if (segmento === 'vip') return 'urgente';
  
  // Reclamações e cancelamentos são alta
  if (tipo === 'reclamacao' || tipo === 'cancelamento') return 'alta';
  
  // Técnico é alta
  if (categoria === 'tecnico') return 'alta';
  
  // Financeiro é média
  if (categoria === 'financeiro') return 'media';
  
  // Resto é baixa
  return 'baixa';
}
```

---

## 🔧 PASSO 2: Integração na Página de Atendimentos

```typescript
// src/pages/Atendimentos.tsx

import { useState, useEffect } from 'react';
import { BuscaAvancada } from '@/components/BuscaAvancada';
import { SavedFiltersDropdown } from '@/components/SavedFiltersDropdown';
import { CSVImporter } from '@/components/CSVImporter';
import { useBuscaFulltext } from '@/hooks/useBuscaFulltext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import {
  atendimentoSchema,
  atendimentoTransformers,
  atendimentoColumnMapping,
  type Atendimento,
  gerarProtocolo,
  determinarPrioridade,
} from '@/schemas/hello.schemas';
import { Badge } from '@/components/ui/badge';
import { Phone, Mail, MessageSquare, AlertCircle } from 'lucide-react';

export function AtendimentosPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filtros, setFiltros] = useState<Record<string, any>>({});
  const [showImport, setShowImport] = useState(false);

  // Busca em múltiplos campos
  const { data: searchResults, isLoading } = useBuscaFulltext<Atendimento>(
    'atendimentos',
    searchTerm,
    {
      colunas: [
        'protocolo',
        'cliente_nome',
        'cliente_email',
        'cliente_telefone',
        'assunto',
        'descricao',
      ],
      limit: 200, // Contact center = alto volume
    }
  );

  // Import com validação
  const handleImport = async (atendimentos: Atendimento[]) => {
    try {
      // Gerar protocolos para os que não têm
      const atendimentosProcessados = atendimentos.map(atd => ({
        ...atd,
        protocolo: atd.protocolo || gerarProtocolo(),
        prioridade: atd.prioridade || determinarPrioridade(
          atd.tipo,
          atd.categoria,
          'bronze' // Default
        ),
      }));

      const { error } = await supabase
        .from('atendimentos')
        .insert(atendimentosProcessados);

      if (error) throw error;
      
      toast.success(`${atendimentos.length} atendimentos importados!`);
      setShowImport(false);
    } catch (error) {
      console.error('Erro ao importar:', error);
      toast.error('Erro ao importar atendimentos');
      throw error;
    }
  };

  // Estatísticas em tempo real
  const stats = searchResults ? {
    total: searchResults.length,
    abertos: searchResults.filter(a => a.status === 'aberto').length,
    urgentes: searchResults.filter(a => a.prioridade === 'urgente').length,
    fora_sla: searchResults.filter(a => {
      if (!a.sla_minutos || !a.data_abertura) return false;
      const agora = new Date();
      const abertura = new Date(a.data_abertura);
      const decorrido = (agora.getTime() - abertura.getTime()) / (1000 * 60);
      return decorrido > a.sla_minutos && a.status !== 'fechado';
    }).length,
  } : null;

  return (
    <div className="p-6 space-y-6">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Phone className="h-8 w-8" />
            Atendimentos HELLO
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Busca em protocolo, cliente, email, telefone, assunto, descrição
          </p>
        </div>
        
        <Button onClick={() => setShowImport(true)}>
          <Upload className="h-4 w-4 mr-2" />
          Importar Histórico
        </Button>
      </div>

      {/* TOOLBAR */}
      <div className="flex gap-3">
        <div className="flex-1">
          <BuscaAvancada
            onSearch={setSearchTerm}
            isLoading={isLoading}
            placeholder="Buscar por protocolo, cliente, email, telefone, assunto..."
          />
        </div>

        <SavedFiltersDropdown
          entityType="atendimentos"
          currentFilters={filtros}
          onApplyFilter={setFiltros}
        />
      </div>

      {/* ESTATÍSTICAS */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total</p>
                  <p className="text-2xl font-bold">{stats.total}</p>
                </div>
                <Phone className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Abertos</p>
                  <p className="text-2xl font-bold text-green-600">
                    {stats.abertos}
                  </p>
                </div>
                <MessageSquare className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Urgentes</p>
                  <p className="text-2xl font-bold text-orange-600">
                    {stats.urgentes}
                  </p>
                </div>
                <AlertCircle className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Fora do SLA</p>
                  <p className="text-2xl font-bold text-red-600">
                    {stats.fora_sla}
                  </p>
                </div>
                <AlertCircle className="h-8 w-8 text-red-600" />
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
                <TableHead>Protocolo</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Assunto</TableHead>
                <TableHead>Canal</TableHead>
                <TableHead>Prioridade</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>SLA</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {searchResults?.map((atendimento) => {
                const slaVencido = atendimento.sla_minutos && 
                  atendimento.data_abertura &&
                  atendimento.status !== 'fechado' &&
                  ((new Date().getTime() - new Date(atendimento.data_abertura).getTime()) / (1000 * 60)) > atendimento.sla_minutos;

                return (
                  <TableRow key={atendimento.id} className={slaVencido ? 'bg-red-50' : ''}>
                    <TableCell className="font-mono">
                      {atendimento.protocolo}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-semibold">
                          {atendimento.cliente_nome}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {atendimento.cliente_telefone}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-xs truncate">
                      {atendimento.assunto}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        {atendimento.canal === 'telefone' && <Phone className="h-3 w-3" />}
                        {atendimento.canal === 'email' && <Mail className="h-3 w-3" />}
                        {atendimento.canal === 'whatsapp' && <MessageSquare className="h-3 w-3" />}
                        <span className="capitalize">{atendimento.canal}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={
                        atendimento.prioridade === 'urgente' ? 'destructive' :
                        atendimento.prioridade === 'alta' ? 'warning' :
                        'default'
                      }>
                        {atendimento.prioridade}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={
                        atendimento.status === 'aberto' ? 'default' :
                        atendimento.status === 'resolvido' ? 'success' :
                        'secondary'
                      }>
                        {atendimento.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {slaVencido && (
                        <Badge variant="destructive">
                          VENCIDO
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* DIALOG IMPORT */}
      <Dialog open={showImport} onOpenChange={setShowImport}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Importar Atendimentos Históricos</DialogTitle>
            <DialogDescription>
              Importe atendimentos passados para consolidar o histórico
            </DialogDescription>
          </DialogHeader>

          <CSVImporter
            schema={atendimentoSchema}
            onImport={handleImport}
            options={{
              transformers: atendimentoTransformers,
              columnMapping: atendimentoColumnMapping,
            }}
            sampleData={[
              {
                protocolo: 'ATD20250001',
                cliente_nome: 'João Silva',
                cliente_email: 'joao@email.com',
                cliente_telefone: '11987654321',
                assunto: 'Dúvida sobre produto',
                descricao: 'Cliente pergunta sobre funcionalidade X',
                tipo: 'duvida',
                categoria: 'produto',
                canal: 'whatsapp',
                prioridade: 'media',
                status: 'aberto',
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

## ✅ CHECKLIST ESPECÍFICO CONTACT CENTER

### Funcionalidades Críticas
- [ ] Busca rápida por protocolo (< 100ms)
- [ ] Filtro por canal (telefone, email, WhatsApp)
- [ ] Filtro por SLA (vencido, próximo, OK)
- [ ] Alerta visual para atendimentos urgentes
- [ ] Import histórico sem duplicar protocolos
- [ ] Export com estatísticas agregadas
- [ ] Integração com WhatsApp (futuro)

### Regras de Negócio
- [ ] Protocolo único e automático
- [ ] SLA calculado corretamente
- [ ] Priorização automática por segmento
- [ ] Histórico completo de interações
- [ ] Auditoria de mudanças de status

---

**Status:** ✅ PRONTO PARA IMPLEMENTAÇÃO  
**Tempo Estimado:** 5-6 horas  
**Prioridade:** 🟡 ALTA (P2)  
**Volume Esperado:** 1.000+ atendimentos/dia
