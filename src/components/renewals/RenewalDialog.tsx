import { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Account } from '@/hooks/useAccounts';
import type { Renewal } from '@/hooks/useRenewals';

const RENEWAL_TYPES = [
  { value: 'renewal', label: 'Renovacao' },
  { value: 'expansion', label: 'Expansao' },
  { value: 'upsell', label: 'Upsell' },
  { value: 'cross_sell', label: 'Cross-sell' },
];

const RENEWAL_STATUSES = [
  { value: 'open', label: 'Aberta' },
  { value: 'in_negotiation', label: 'Em negociacao' },
  { value: 'won', label: 'Ganha' },
  { value: 'lost', label: 'Perdida' },
  { value: 'on_hold', label: 'Em espera' },
];

export interface RenewalPayload {
  account_id: string;
  renewal_type: string;
  current_value: number;
  proposed_value: number;
  probability: number;
  status: string;
  due_date: string;
  owner_agent_name: string | null;
  notes: string | null;
  closed_at: string | null;
}

interface FormState {
  account_id: string;
  renewal_type: string;
  current_value: string;
  proposed_value: string;
  probability: string;
  status: string;
  due_date: string;
  owner_agent_name: string;
  notes: string;
}

const EMPTY: FormState = {
  account_id: '',
  renewal_type: 'renewal',
  current_value: '0',
  proposed_value: '0',
  probability: '50',
  status: 'open',
  due_date: '',
  owner_agent_name: '',
  notes: '',
};

function fromRenewal(renewal: Renewal): FormState {
  return {
    account_id: renewal.account_id,
    renewal_type: renewal.renewal_type || 'renewal',
    current_value: String(renewal.current_value ?? 0),
    proposed_value: String(renewal.proposed_value ?? 0),
    probability: String(renewal.probability ?? 50),
    status: renewal.status || 'open',
    due_date: renewal.due_date ? String(renewal.due_date).slice(0, 10) : '',
    owner_agent_name: renewal.owner_agent_name ?? '',
    notes: renewal.notes ?? '',
  };
}

const CLOSED_STATUSES = ['won', 'lost'];

export interface RenewalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accounts: Account[];
  renewal?: Renewal | null;
  submitting?: boolean;
  onSubmit: (values: RenewalPayload) => Promise<boolean | void> | boolean | void;
}

export function RenewalDialog({
  open,
  onOpenChange,
  accounts,
  renewal,
  submitting = false,
  onSubmit,
}: RenewalDialogProps) {
  const isEdit = Boolean(renewal);
  const [values, setValues] = useState<FormState>(EMPTY);
  const [showErrors, setShowErrors] = useState(false);

  useEffect(() => {
    if (open) {
      setValues(renewal ? fromRenewal(renewal) : EMPTY);
      setShowErrors(false);
    }
  }, [open, renewal]);

  const errors = useMemo(() => {
    const e: Partial<Record<keyof FormState, string>> = {};
    if (!values.account_id) e.account_id = 'Informe a conta';
    if (!values.due_date) e.due_date = 'Informe o vencimento';
    const probability = Number(values.probability);
    if (!Number.isFinite(probability) || probability < 0 || probability > 100) {
      e.probability = 'Probabilidade entre 0 e 100';
    }
    const current = Number(values.current_value);
    if (!Number.isFinite(current) || current < 0) e.current_value = 'Valor invalido';
    const proposed = Number(values.proposed_value);
    if (!Number.isFinite(proposed) || proposed < 0) e.proposed_value = 'Valor invalido';
    return e;
  }, [values]);

  const invalid = Object.keys(errors).length > 0;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setShowErrors(true);
    if (invalid) return;

    const status = values.status;
    const shouldClose = CLOSED_STATUSES.includes(status);
    const payload: RenewalPayload = {
      account_id: values.account_id,
      renewal_type: values.renewal_type,
      current_value: Number(values.current_value),
      proposed_value: Number(values.proposed_value),
      probability: Number(values.probability),
      status,
      due_date: values.due_date,
      owner_agent_name: values.owner_agent_name.trim() || null,
      notes: values.notes.trim() || null,
      closed_at: shouldClose ? (renewal?.closed_at ?? new Date().toISOString()) : null,
    };

    const result = await onSubmit(payload);
    if (result !== false) onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{isEdit ? 'Editar renovacao' : 'Nova renovacao'}</DialogTitle>
            <DialogDescription>
              O pipeline de 30/60/90 dias se monta pelo vencimento e pelo status de cada linha.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="renewal-account">Conta</Label>
            <Select
              value={values.account_id}
              onValueChange={(account_id) => setValues((v) => ({ ...v, account_id }))}
            >
              <SelectTrigger id="renewal-account" aria-label="Conta da renovacao">
                <SelectValue placeholder="Escolha a conta" />
              </SelectTrigger>
              <SelectContent>
                {accounts.map((account) => (
                  <SelectItem key={account.id} value={account.id}>
                    {account.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {showErrors && errors.account_id && (
              <p className="text-xs text-destructive">{errors.account_id}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="renewal-type">Tipo</Label>
              <Select
                value={values.renewal_type}
                onValueChange={(renewal_type) => setValues((v) => ({ ...v, renewal_type }))}
              >
                <SelectTrigger id="renewal-type" aria-label="Tipo de renovacao">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RENEWAL_TYPES.map((tipo) => (
                    <SelectItem key={tipo.value} value={tipo.value}>
                      {tipo.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="renewal-status">Status</Label>
              <Select
                value={values.status}
                onValueChange={(status) => setValues((v) => ({ ...v, status }))}
              >
                <SelectTrigger id="renewal-status" aria-label="Status da renovacao">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RENEWAL_STATUSES.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="renewal-current">Valor atual</Label>
              <Input
                id="renewal-current"
                type="number"
                min="0"
                step="0.01"
                value={values.current_value}
                onChange={(e) => setValues((v) => ({ ...v, current_value: e.target.value }))}
              />
              {showErrors && errors.current_value && (
                <p className="text-xs text-destructive">{errors.current_value}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="renewal-proposed">Valor proposto</Label>
              <Input
                id="renewal-proposed"
                type="number"
                min="0"
                step="0.01"
                value={values.proposed_value}
                onChange={(e) => setValues((v) => ({ ...v, proposed_value: e.target.value }))}
              />
              {showErrors && errors.proposed_value && (
                <p className="text-xs text-destructive">{errors.proposed_value}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="renewal-probability">Probabilidade (%)</Label>
              <Input
                id="renewal-probability"
                type="number"
                min="0"
                max="100"
                value={values.probability}
                onChange={(e) => setValues((v) => ({ ...v, probability: e.target.value }))}
              />
              {showErrors && errors.probability && (
                <p className="text-xs text-destructive">{errors.probability}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="renewal-due">Vencimento</Label>
              <Input
                id="renewal-due"
                type="date"
                value={values.due_date}
                onChange={(e) => setValues((v) => ({ ...v, due_date: e.target.value }))}
              />
              {showErrors && errors.due_date && (
                <p className="text-xs text-destructive">{errors.due_date}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="renewal-owner">Responsavel</Label>
            <Input
              id="renewal-owner"
              value={values.owner_agent_name}
              onChange={(e) => setValues((v) => ({ ...v, owner_agent_name: e.target.value }))}
              placeholder="Nome do agente responsavel"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="renewal-notes">Notas</Label>
            <Textarea
              id="renewal-notes"
              rows={3}
              value={values.notes}
              onChange={(e) => setValues((v) => ({ ...v, notes: e.target.value }))}
              placeholder="Contexto da negociacao"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={submitting}>
              {isEdit ? 'Salvar' : 'Criar renovacao'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default RenewalDialog;
