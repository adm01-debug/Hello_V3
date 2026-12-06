# 👥 GUIA DE INTEGRAÇÃO - DP SYSTEM (RH)

**Prioridade:** 🔴 P1 - URGENTE  
**Sistema:** DP System (Gestão de Pessoas e RH)  
**Status Atual:** Parcial - Precisa Import CSV/Excel + Filtros Salvos  

---

## 📋 CHECKLIST DE IMPLEMENTAÇÃO

- [ ] **1. Aplicar Migration** (001_saved_filters.sql)
- [ ] **2. Copiar Arquivos Core**
- [ ] **3. Criar Schemas Zod** (colaboradores, folha, benefícios)
- [ ] **4. Integrar em Colaboradores**
- [ ] **5. Integrar em Folha de Pagamento**
- [ ] **6. Testar Import de Colaboradores**
- [ ] **7. Testar Filtros Salvos**
- [ ] **8. Testar Busca por CPF/Nome**
- [ ] **9. Deploy Staging + Compliance LGPD**
- [ ] **10. Deploy Produção**

---

## 🔒 ATENÇÃO: LGPD

> **IMPORTANTE:** Este sistema lida com dados sensíveis (CPF, salário, etc).  
> Garantir que:
> - RLS está configurado corretamente
> - Logs de acesso estão ativos
> - Exports são auditados
> - Dados mascarados em ambientes não-prod

---

## 📝 PASSO 1: Schemas Zod

```typescript
// src/schemas/dp.schemas.ts

import { z } from 'zod';

/**
 * Schema para Colaborador
 * ATENÇÃO: Contém dados sensíveis (LGPD)
 */
export const colaboradorSchema = z.object({
  // Dados Pessoais
  nome_completo: z.string()
    .min(5, 'Nome muito curto')
    .max(200, 'Nome muito longo')
    .regex(/^[A-Za-zÀ-ÿ\s]+$/, 'Nome deve conter apenas letras'),
  
  cpf: z.string()
    .regex(/^\d{11}$/, 'CPF deve ter 11 dígitos (apenas números)')
    .refine((cpf) => validarCPF(cpf), 'CPF inválido'),
  
  rg: z.string()
    .min(5, 'RG inválido')
    .max(20)
    .optional(),
  
  data_nascimento: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use formato YYYY-MM-DD')
    .refine((date) => {
      const d = new Date(date);
      const age = (new Date().getFullYear()) - d.getFullYear();
      return age >= 16 && age <= 100;
    }, 'Idade deve estar entre 16 e 100 anos'),
  
  email: z.string()
    .email('Email inválido')
    .toLowerCase(),
  
  telefone: z.string()
    .regex(/^\d{10,11}$/, 'Telefone deve ter 10-11 dígitos'),
  
  // Endereço
  cep: z.string()
    .regex(/^\d{8}$/, 'CEP deve ter 8 dígitos')
    .optional(),
  
  endereco: z.string().max(200).optional(),
  numero: z.string().max(10).optional(),
  complemento: z.string().max(100).optional(),
  bairro: z.string().max(100).optional(),
  cidade: z.string().max(100).optional(),
  estado: z.string().length(2, 'Estado deve ter 2 letras').optional(),
  
  // Dados Profissionais
  cargo: z.string()
    .min(2, 'Cargo é obrigatório')
    .max(100),
  
  departamento: z.string()
    .min(2, 'Departamento é obrigatório')
    .max(100),
  
  data_admissao: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/),
  
  data_demissao: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable(),
  
  salario: z.coerce.number()
    .positive('Salário deve ser positivo')
    .max(1000000, 'Salário máximo: R$ 1.000.000,00'),
  
  tipo_contrato: z.enum(['CLT', 'PJ', 'Estágio', 'Temporário', 'Menor Aprendiz'], {
    errorMap: () => ({ message: 'Tipo de contrato inválido' })
  }),
  
  jornada_trabalho: z.enum(['40h', '44h', 'parcial', 'flexível'])
    .default('44h'),
  
  status: z.enum(['ativo', 'ferias', 'afastado', 'desligado'])
    .default('ativo'),
  
  // Dados Bancários
  banco: z.string().optional(),
  agencia: z.string().regex(/^\d{4}$/, 'Agência: 4 dígitos').optional(),
  conta: z.string().optional(),
  tipo_conta: z.enum(['corrente', 'poupanca']).optional(),
  
  // Dependentes
  possui_dependentes: z.boolean().default(false),
  qtd_dependentes: z.coerce.number().int().min(0).max(20).default(0),
  
  // Observações
  observacoes: z.string().max(1000).optional(),
});

export type Colaborador = z.infer<typeof colaboradorSchema>;

/**
 * Validação de CPF
 */
function validarCPF(cpf: string): boolean {
  cpf = cpf.replace(/\D/g, '');
  
  if (cpf.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false; // CPFs com todos dígitos iguais
  
  // Validação dos dígitos verificadores
  let soma = 0;
  for (let i = 0; i < 9; i++) {
    soma += parseInt(cpf.charAt(i)) * (10 - i);
  }
  let resto = (soma * 10) % 11;
  if (resto === 10 || resto === 11) resto = 0;
  if (resto !== parseInt(cpf.charAt(9))) return false;
  
  soma = 0;
  for (let i = 0; i < 10; i++) {
    soma += parseInt(cpf.charAt(i)) * (11 - i);
  }
  resto = (soma * 10) % 11;
  if (resto === 10 || resto === 11) resto = 0;
  if (resto !== parseInt(cpf.charAt(10))) return false;
  
  return true;
}

/**
 * Schema para Folha de Pagamento
 */
export const folhaPagamentoSchema = z.object({
  colaborador_id: z.string().uuid('ID de colaborador inválido'),
  
  mes_referencia: z.string()
    .regex(/^\d{4}-\d{2}$/, 'Use formato YYYY-MM'),
  
  // Proventos
  salario_base: z.coerce.number().nonnegative(),
  horas_extras: z.coerce.number().nonnegative().default(0),
  adicional_noturno: z.coerce.number().nonnegative().default(0),
  comissoes: z.coerce.number().nonnegative().default(0),
  bonus: z.coerce.number().nonnegative().default(0),
  outros_proventos: z.coerce.number().nonnegative().default(0),
  
  // Descontos
  inss: z.coerce.number().nonnegative().default(0),
  irrf: z.coerce.number().nonnegative().default(0),
  vale_transporte: z.coerce.number().nonnegative().default(0),
  vale_refeicao: z.coerce.number().nonnegative().default(0),
  plano_saude: z.coerce.number().nonnegative().default(0),
  faltas: z.coerce.number().nonnegative().default(0),
  outros_descontos: z.coerce.number().nonnegative().default(0),
  
  // Calculados
  total_proventos: z.coerce.number().optional(),
  total_descontos: z.coerce.number().optional(),
  salario_liquido: z.coerce.number().optional(),
  
  status: z.enum(['rascunho', 'aprovado', 'pago'])
    .default('rascunho'),
});

export type FolhaPagamento = z.infer<typeof folhaPagamentoSchema>;

/**
 * Transformers para CSV
 */
export const colaboradorTransformers = {
  cpf: (val: string) => val.replace(/\D/g, ''), // Remove pontos e hífens
  telefone: (val: string) => val.replace(/\D/g, ''),
  cep: (val: string) => val.replace(/\D/g, ''),
  
  salario: (val: string) => {
    return parseFloat(val.replace(/[R$\s.]/g, '').replace(',', '.'));
  },
  
  data_nascimento: (val: string) => {
    if (val.includes('/')) {
      const [dia, mes, ano] = val.split('/');
      return `${ano}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
    }
    return val;
  },
  
  data_admissao: (val: string) => {
    if (val.includes('/')) {
      const [dia, mes, ano] = val.split('/');
      return `${ano}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
    }
    return val;
  },
  
  possui_dependentes: (val: string) => {
    return ['sim', 'true', '1', 's'].includes(val.toLowerCase());
  },
};

/**
 * Column Mapping
 */
export const colaboradorColumnMapping = {
  'Nome': 'nome_completo',
  'Nome Completo': 'nome_completo',
  'Full Name': 'nome_completo',
  'CPF': 'cpf',
  'E-mail': 'email',
  'Email': 'email',
  'Telefone': 'telefone',
  'Phone': 'telefone',
  'Cargo': 'cargo',
  'Position': 'cargo',
  'Departamento': 'departamento',
  'Department': 'departamento',
  'Salário': 'salario',
  'Salary': 'salario',
  'Data Admissão': 'data_admissao',
  'Admission Date': 'data_admissao',
  'Data Nascimento': 'data_nascimento',
  'Birth Date': 'data_nascimento',
};
```

---

## 🔧 PASSO 2: Integração em Colaboradores

```typescript
// src/pages/Colaboradores.tsx

import { useState, useEffect } from 'react';
import { BuscaAvancada, HighlightText } from '@/components/BuscaAvancada';
import { SavedFiltersDropdown } from '@/components/SavedFiltersDropdown';
import { CSVImporter } from '@/components/CSVImporter';
import { useBuscaFulltext } from '@/hooks/useBuscaFulltext';
import { useSavedFilters } from '@/hooks/useSavedFilters';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import {
  colaboradorSchema,
  colaboradorTransformers,
  colaboradorColumnMapping,
  type Colaborador,
} from '@/schemas/dp.schemas';
import { Badge } from '@/components/ui/badge';
import { Shield, Users, Download, Upload } from 'lucide-react';

export function ColaboradoresPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filtros, setFiltros] = useState<Record<string, any>>({});
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [colaboradores, setColaboradores] = useState<Colaborador[]>([]);

  // Busca Fulltext
  const { data: searchResults, isLoading } = useBuscaFulltext<Colaborador>(
    'colaboradores',
    searchTerm,
    {
      colunas: ['nome_completo', 'cpf', 'email', 'cargo', 'departamento'],
      limit: 100,
    }
  );

  // Filtros Salvos
  const { saveFilter } = useSavedFilters('colaboradores');

  // Load Data
  useEffect(() => {
    loadColaboradores();
  }, [filtros]);

  const loadColaboradores = async () => {
    let query = supabase
      .from('colaboradores')
      .select('*')
      .order('nome_completo');

    // Aplicar filtros
    if (filtros.status) {
      query = query.eq('status', filtros.status);
    }
    if (filtros.departamento) {
      query = query.eq('departamento', filtros.departamento);
    }
    if (filtros.tipo_contrato) {
      query = query.eq('tipo_contrato', filtros.tipo_contrato);
    }

    const { data, error } = await query;
    if (error) {
      toast.error('Erro ao carregar colaboradores');
      return;
    }

    setColaboradores(data || []);
  };

  // Import com auditoria LGPD
  const handleImport = async (data: Colaborador[]) => {
    try {
      // Log de auditoria
      await supabase.from('audit_logs').insert({
        action: 'IMPORT_COLABORADORES',
        entity_type: 'colaboradores',
        metadata: { count: data.length },
        user_id: (await supabase.auth.getUser()).data.user?.id,
      });

      // Insert
      const { error } = await supabase
        .from('colaboradores')
        .insert(data);

      if (error) throw error;

      toast.success(`${data.length} colaboradores importados!`);
      setShowImportDialog(false);
      loadColaboradores();
    } catch (error) {
      console.error('Erro ao importar:', error);
      toast.error('Erro ao importar colaboradores');
      throw error;
    }
  };

  const displayData = searchTerm ? searchResults : colaboradores;

  return (
    <div className="p-6 space-y-6">
      {/* HEADER com alerta LGPD */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Users className="h-8 w-8" />
            Colaboradores
          </h1>
          <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
            <Shield className="h-3 w-3" />
            Dados protegidos por LGPD
          </p>
        </div>
        
        <Button onClick={() => setShowImportDialog(true)}>
          <Upload className="h-4 w-4 mr-2" />
          Importar Colaboradores
        </Button>
      </div>

      {/* TOOLBAR */}
      <div className="flex gap-3">
        <div className="flex-1">
          <BuscaAvancada
            onSearch={setSearchTerm}
            isLoading={isLoading}
            placeholder="Buscar por nome, CPF, email, cargo..."
          />
        </div>

        <SavedFiltersDropdown
          entityType="colaboradores"
          currentFilters={filtros}
          onApplyFilter={setFiltros}
        />
      </div>

      {/* STATS */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{displayData?.length || 0}</div>
            <p className="text-xs text-muted-foreground">Total</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-green-600">
              {displayData?.filter(c => c.status === 'ativo').length || 0}
            </div>
            <p className="text-xs text-muted-foreground">Ativos</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-blue-600">
              {displayData?.filter(c => c.status === 'ferias').length || 0}
            </div>
            <p className="text-xs text-muted-foreground">Em Férias</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-gray-600">
              {displayData?.filter(c => c.status === 'desligado').length || 0}
            </div>
            <p className="text-xs text-muted-foreground">Desligados</p>
          </CardContent>
        </Card>
      </div>

      {/* TABELA com highlight */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>CPF</TableHead>
                <TableHead>Cargo</TableHead>
                <TableHead>Departamento</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayData?.map((colab) => (
                <TableRow key={colab.id}>
                  <TableCell>
                    <HighlightText text={colab.nome_completo} highlight={searchTerm} />
                  </TableCell>
                  <TableCell>
                    <HighlightText 
                      text={formatarCPF(colab.cpf)} 
                      highlight={searchTerm} 
                    />
                  </TableCell>
                  <TableCell>
                    <HighlightText text={colab.cargo} highlight={searchTerm} />
                  </TableCell>
                  <TableCell>
                    <HighlightText text={colab.departamento} highlight={searchTerm} />
                  </TableCell>
                  <TableCell>
                    <Badge variant={
                      colab.status === 'ativo' ? 'default' :
                      colab.status === 'ferias' ? 'secondary' :
                      'outline'
                    }>
                      {colab.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {/* Ações... */}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* DIALOG IMPORT */}
      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Importar Colaboradores</DialogTitle>
            <DialogDescription>
              ⚠️ Atenção: Você está importando dados sensíveis protegidos por LGPD.
              Esta ação será auditada.
            </DialogDescription>
          </DialogHeader>

          <CSVImporter
            schema={colaboradorSchema}
            onImport={handleImport}
            options={{
              transformers: colaboradorTransformers,
              columnMapping: colaboradorColumnMapping,
            }}
            sampleData={[
              {
                nome_completo: 'João da Silva',
                cpf: '12345678901',
                email: 'joao@empresa.com',
                telefone: '11987654321',
                data_nascimento: '1990-01-15',
                cargo: 'Analista de TI',
                departamento: 'Tecnologia',
                data_admissao: '2024-01-10',
                salario: 5000.00,
                tipo_contrato: 'CLT',
                status: 'ativo',
              },
            ]}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Helper: Formatar CPF
function formatarCPF(cpf: string): string {
  return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}
```

---

## 🔒 PASSO 3: Configuração LGPD

```sql
-- Adicionar políticas de mascaramento
CREATE POLICY "Mascarar CPF para não-RH"
ON colaboradores
FOR SELECT
USING (
  CASE 
    WHEN auth.jwt() ->> 'role' = 'RH' THEN true
    ELSE masked_cpf()
  END
);

-- Função de mascaramento
CREATE OR REPLACE FUNCTION masked_cpf()
RETURNS TEXT AS $$
BEGIN
  RETURN '***.***.***-**';
END;
$$ LANGUAGE plpgsql;

-- Auditoria obrigatória
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id UUID,
  user_id UUID REFERENCES auth.users(id),
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_user ON audit_logs(user_id, created_at DESC);
CREATE INDEX idx_audit_entity ON audit_logs(entity_type, entity_id);
```

---

## ✅ CHECKLIST FINAL LGPD

- [ ] CPF mascarado para não-RH
- [ ] Salário visível apenas para gerentes
- [ ] Logs de acesso a dados sensíveis
- [ ] Termo de consentimento assinado
- [ ] Backup criptografado
- [ ] Retenção de dados configurada (5 anos)
- [ ] DPO notificado da implementação

---

**Status:** ✅ PRONTO (com atenção LGPD)  
**Tempo Estimado:** 6-8 horas  
**Prioridade:** 🔴 URGENTE
