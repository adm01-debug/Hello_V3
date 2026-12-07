import { useCallback, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, TrendingUp, Award, Pencil, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRenewals, type Renewal } from '@/hooks/useRenewals';
import { useAuth } from '@/hooks/useAuth';
import { useAccounts } from '@/hooks/useAccounts';
import { RenewalDialog, type RenewalPayload } from '@/components/renewals/RenewalDialog';
import { usePageTitle } from '@/hooks/usePageTitle';
import { NeonPageLayout } from '@/components/layout/NeonPageLayout';

const fmt = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

function RenewalCard({ r, accountName, onEdit }: { r: Renewal; accountName?: string; onEdit?: () => void }) {
  const days = Math.ceil((new Date(r.due_date).getTime() - Date.now()) / 86400000);
  return (
    <div className="p-3 border rounded-lg hover:bg-accent/20 transition-colors">
      <div className="text-sm font-semibold">{accountName ?? 'Conta'}</div>
      <div className="flex justify-between items-start gap-2">
        <div className="font-medium text-sm">{r.renewal_type === 'renewal' ? 'Renovação' : 'Expansão'}</div>
        <div className="flex items-center gap-1">
          <Badge variant="outline">{r.probability}%</Badge>
          {onEdit && (
            <Button
              aria-label={`Editar a renovacao de ${accountName ?? 'conta'}`}
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={onEdit}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>
      <div className="text-lg font-bold mt-1">{fmt(Number(r.proposed_value))}</div>
      <div className="text-xs text-muted-foreground mt-1">
        Vence em {days} dia{days !== 1 ? 's' : ''} · {r.owner_agent_name ?? 'Sem owner'}
      </div>
    </div>
  );
}

export default function Renewals() {
  usePageTitle('Pipeline de Renovações');
  const { loading, buckets, totals, upsert } = useRenewals();
  const { hasRole } = useAuth();
  const { accounts } = useAccounts();
  const canManage = hasRole(['admin', 'supervisor']);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Renewal | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const accountNames = useMemo(
    () => new Map(accounts.map((account) => [account.id, account.name])),
    [accounts],
  );

  const openCreate = useCallback(() => {
    setEditing(null);
    setDialogOpen(true);
  }, []);

  const openEdit = useCallback((renewal: Renewal) => {
    setEditing(renewal);
    setDialogOpen(true);
  }, []);

  const handleSubmit = useCallback(
    async (values: RenewalPayload) => {
      setSubmitting(true);
      const saved = await upsert(editing ? { ...values, id: editing.id } : values);
      setSubmitting(false);
      return saved;
    },
    [editing, upsert],
  );

  const cards = useMemo(() => [
    { title: 'Pipeline aberto', value: fmt(totals.pipeline_value), icon: TrendingUp },
    { title: 'Weighted forecast', value: fmt(totals.weighted_value), icon: TrendingUp },
    { title: 'Renovado YTD', value: fmt(totals.won_value), icon: Award },
  ], [totals]);

  return (
    <NeonPageLayout>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
        <h1 className="text-3xl font-bold">Pipeline de Renovações</h1>
        <p className="text-muted-foreground">Visibilidade 30/60/90 dias para renewals e expansões</p>
        </div>
        {canManage && (
          <Button onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" /> Nova renovacao
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((c) => (
          <Card key={c.title}><CardContent className="pt-6">
            <div className="flex items-center gap-2 text-sm text-muted-foreground"><c.icon className="h-4 w-4" />{c.title}</div>
            <div className="text-2xl font-bold mt-1">{c.value}</div>
          </CardContent></Card>
        ))}
      </div>

      {loading ? (
        <p className="text-muted-foreground">Carregando...</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {[
            { title: '30 dias', items: buckets.d30, tone: 'border-red-500/40' },
            { title: '60 dias', items: buckets.d60, tone: 'border-amber-500/40' },
            { title: '90 dias', items: buckets.d90, tone: 'border-emerald-500/40' },
          ].map((col) => (
            <Card key={col.title} className={col.tone}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Calendar className="h-4 w-4" /> {col.title}
                  <Badge variant="secondary" className="ml-auto">{col.items.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {col.items.length === 0
                  ? <p className="text-xs text-muted-foreground">Nenhuma renovação</p>
                  : col.items.map((r) => (
              <RenewalCard
                key={r.id}
                r={r}
                accountName={accountNames.get(r.account_id)}
                onEdit={canManage ? () => openEdit(r) : undefined}
              />
            ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <RenewalDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditing(null);
        }}
        accounts={accounts}
        renewal={editing}
        submitting={submitting}
        onSubmit={handleSubmit}
      />
    </NeonPageLayout>
  );
}
