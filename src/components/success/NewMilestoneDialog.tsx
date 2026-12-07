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
import type { NewMilestonePayload } from '@/hooks/useSuccessPlans';

export interface NewMilestoneDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  planTitle?: string;
  submitting?: boolean;
  onSubmit: (values: NewMilestonePayload) => Promise<boolean | void> | boolean | void;
}

const EMPTY: NewMilestonePayload = { title: '', description: '', due_date: '' };

export function NewMilestoneDialog({
  open,
  onOpenChange,
  planTitle,
  submitting = false,
  onSubmit,
}: NewMilestoneDialogProps) {
  const [values, setValues] = useState<NewMilestonePayload>(EMPTY);
  const [showErrors, setShowErrors] = useState(false);

  useEffect(() => {
    if (open) {
      setValues(EMPTY);
      setShowErrors(false);
    }
  }, [open]);

  const errors = useMemo(() => {
    const e: Partial<Record<keyof NewMilestonePayload, string>> = {};
    if (!values.title.trim()) e.title = 'Informe o titulo do marco';
    return e;
  }, [values]);

  const invalid = Object.keys(errors).length > 0;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setShowErrors(true);
    if (invalid) return;
    const result = await onSubmit({
      title: values.title.trim(),
      description: values.description?.trim() ?? '',
      due_date: values.due_date || null,
    });
    if (result !== false) onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Novo marco</DialogTitle>
            <DialogDescription>
              {planTitle
                ? 'O marco entra no plano ' + planTitle + '.'
                : 'Um marco e uma entrega combinada dentro do plano.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="milestone-title">Titulo</Label>
            <Input
              id="milestone-title"
              value={values.title}
              onChange={(e) => setValues((v) => ({ ...v, title: e.target.value }))}
              placeholder="Ex.: Treinamento dos operadores"
            />
            {showErrors && errors.title && (
              <p className="text-xs text-destructive">{errors.title}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="milestone-desc">Descricao (opcional)</Label>
            <Textarea
              id="milestone-desc"
              value={values.description ?? ''}
              onChange={(e) => setValues((v) => ({ ...v, description: e.target.value }))}
              rows={2}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="milestone-due">Prazo (opcional)</Label>
            <Input
              id="milestone-due"
              type="date"
              value={values.due_date ?? ''}
              onChange={(e) => setValues((v) => ({ ...v, due_date: e.target.value }))}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={submitting}>
              Criar marco
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default NewMilestoneDialog;
