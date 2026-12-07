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

export interface NewSuccessPlanValues {
  account_id: string;
  title: string;
  objective: string;
  target_date: string;
}

export interface NewSuccessPlanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accounts: Account[];
  submitting?: boolean;
  onSubmit: (values: NewSuccessPlanValues) => Promise<boolean | void> | boolean | void;
}

const EMPTY: NewSuccessPlanValues = {
  account_id: '',
  title: '',
  objective: '',
  target_date: '',
};

export function NewSuccessPlanDialog({
  open,
  onOpenChange,
  accounts,
  submitting = false,
  onSubmit,
}: NewSuccessPlanDialogProps) {
  const [values, setValues] = useState<NewSuccessPlanValues>(EMPTY);
  const [showErrors, setShowErrors] = useState(false);

  useEffect(() => {
    if (open) {
      setValues(EMPTY);
      setShowErrors(false);
    }
  }, [open]);

  const errors = useMemo(() => {
    const e: Partial<Record<keyof NewSuccessPlanValues, string>> = {};
    if (!values.account_id) e.account_id = 'Escolha a conta';
    if (!values.title.trim()) e.title = 'Informe o titulo';
    if (!values.objective.trim()) e.objective = 'Informe o objetivo';
    if (!values.target_date) e.target_date = 'Informe a data alvo';
    return e;
  }, [values]);

  const invalid = Object.keys(errors).length > 0;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setShowErrors(true);
    if (invalid) return;
    const result = await onSubmit({
      account_id: values.account_id,
      title: values.title.trim(),
      objective: values.objective.trim(),
      target_date: values.target_date,
    });
    if (result !== false) onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Novo plano de sucesso</DialogTitle>
            <DialogDescription>
              Um plano reune os marcos combinados com a conta e a data alvo do resultado.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="plan-account">Conta</Label>
            <Select
              value={values.account_id}
              onValueChange={(account_id) => setValues((v) => ({ ...v, account_id }))}
            >
              <SelectTrigger id="plan-account" aria-label="Conta do plano">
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

          <div className="space-y-2">
            <Label htmlFor="plan-title">Titulo</Label>
            <Input
              id="plan-title"
              value={values.title}
              onChange={(e) => setValues((v) => ({ ...v, title: e.target.value }))}
              placeholder="Ex.: Adocao no primeiro trimestre"
            />
            {showErrors && errors.title && (
              <p className="text-xs text-destructive">{errors.title}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="plan-objective">Objetivo</Label>
            <Textarea
              id="plan-objective"
              value={values.objective}
              onChange={(e) => setValues((v) => ({ ...v, objective: e.target.value }))}
              placeholder="O que precisa acontecer para o cliente ter sucesso"
              rows={3}
            />
            {showErrors && errors.objective && (
              <p className="text-xs text-destructive">{errors.objective}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="plan-target">Data alvo</Label>
            <Input
              id="plan-target"
              type="date"
              value={values.target_date}
              onChange={(e) => setValues((v) => ({ ...v, target_date: e.target.value }))}
            />
            {showErrors && errors.target_date && (
              <p className="text-xs text-destructive">{errors.target_date}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={submitting}>
              Criar plano
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default NewSuccessPlanDialog;
