import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyErrorState, EmptyState } from '@/components/ui/empty-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { CheckCircle2, Circle, Plus, Target, Trash2 } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { useSuccessPlans, type NewMilestonePayload, type SuccessPlan } from '@/hooks/useSuccessPlans';
import { usePageTitle } from '@/hooks/usePageTitle';
import { NeonPageLayout } from '@/components/layout/NeonPageLayout';
import { useAuth } from '@/hooks/useAuth';
import { useAccounts } from '@/hooks/useAccounts';
import { NewSuccessPlanDialog, type NewSuccessPlanValues } from '@/components/success/NewSuccessPlanDialog';
import { NewMilestoneDialog } from '@/components/success/NewMilestoneDialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

export default function SuccessPlans() {
  usePageTitle('Planos de Sucesso');
  const { plans, milestones, loading, error, toggleMilestone, createPlan, createMilestone, deletePlan } =
    useSuccessPlans();
  const { hasRole } = useAuth();
  const { accounts } = useAccounts();
  const canManage = hasRole(['admin', 'supervisor']);

  const [planDialogOpen, setPlanDialogOpen] = useState(false);
  const [milestonePlan, setMilestonePlan] = useState<SuccessPlan | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const accountNames = useMemo(
    () => new Map(accounts.map((account) => [account.id, account.name])),
    [accounts],
  );

  const handleCreatePlan = useCallback(
    async (values: NewSuccessPlanValues) => {
      setSubmitting(true);
      const created = await createPlan({
        account_id: values.account_id,
        title: values.title,
        objective: values.objective,
        target_date: values.target_date,
      });
      setSubmitting(false);
      return created;
    },
    [createPlan],
  );

  const handleCreateMilestone = useCallback(
    async (values: NewMilestonePayload) => {
      if (!milestonePlan) return false;
      setSubmitting(true);
      const created = await createMilestone(milestonePlan.id, values);
      setSubmitting(false);
      return created;
    },
    [createMilestone, milestonePlan],
  );

  return (
    <NeonPageLayout>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Planos de Sucesso</h1>
          <p className="text-muted-foreground">Marcos e objetivos por conta</p>
        </div>
        {canManage && (
          <Button onClick={() => setPlanDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" /> Novo plano
          </Button>
        )}
      </div>

      {loading ? (
        <p className="text-muted-foreground">Carregando...</p>
      ) : error ? (
        <EmptyErrorState
          title="Não foi possível carregar os planos de sucesso"
          description={error}
        />
      ) : plans.length === 0 ? (
        <EmptyState iconType="analytics" title="Nenhum plano de sucesso ainda" description="Crie um plano para acompanhar marcos e objetivos por conta." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {plans.map((p) => {
            const ms = milestones[p.id] ?? [];
            const done = ms.filter((m) => m.status === 'completed').length;
            const progress = ms.length ? Math.round((done / ms.length) * 100) : p.progress_percent;
            return (
              <Card key={p.id}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Target className="h-4 w-4" /> {p.title}
                    <Badge variant={p.status === 'active' ? 'default' : 'secondary'} className="ml-auto">{p.status}</Badge>
                    {canManage && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button aria-label={`Excluir o plano ${p.title}`} variant="ghost" size="icon" className="h-7 w-7 text-destructive">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Excluir este plano?</AlertDialogTitle>
                            <AlertDialogDescription>
                              <strong>{p.title}</strong> e os seus {ms.length} marco(s) saem da base. O historico
                              da conta nao muda.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => deletePlan(p.id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Excluir
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">{accountNames.get(p.account_id) ?? 'Conta'}</p>
                  <p className="text-sm text-muted-foreground">{p.objective}</p>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Progress value={progress} />
                  <p className="text-xs text-muted-foreground">{done} de {ms.length} marcos · alvo {p.target_date}</p>
                  <div className="space-y-2">
                    {ms.map((m) => (
                      <div key={m.id} className="flex items-center gap-2 text-sm">
                        <Button aria-label={m.status === 'completed' ? 'Desmarcar o marco como concluído' : 'Marcar o marco como concluído'} aria-pressed={m.status === 'completed'} variant="ghost" size="icon" className="h-6 w-6"
                          onClick={() => toggleMilestone(m.id, m.status === 'completed' ? 'pending' : 'completed')}>
                          {m.status === 'completed'
                            ? <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                            : <Circle className="h-4 w-4 text-muted-foreground" />}
                        </Button>
                        <span className={m.status === 'completed' ? 'line-through text-muted-foreground' : ''}>{m.title}</span>
                        {m.due_date && <span className="ml-auto text-xs text-muted-foreground">{m.due_date}</span>}
                      </div>
                    ))}
                    {ms.length === 0 && (
                      <p className="text-xs text-muted-foreground">Nenhum marco neste plano ainda.</p>
                    )}
                  </div>
                  {canManage && (
                    <Button variant="outline" size="sm" onClick={() => setMilestonePlan(p)}>
                      <Plus className="mr-2 h-4 w-4" /> Adicionar marco
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <NewSuccessPlanDialog
        open={planDialogOpen}
        onOpenChange={setPlanDialogOpen}
        accounts={accounts}
        submitting={submitting}
        onSubmit={handleCreatePlan}
      />

      <NewMilestoneDialog
        open={milestonePlan !== null}
        onOpenChange={(open) => { if (!open) setMilestonePlan(null); }}
        planTitle={milestonePlan?.title}
        submitting={submitting}
        onSubmit={handleCreateMilestone}
      />
    </NeonPageLayout>
  );
}
