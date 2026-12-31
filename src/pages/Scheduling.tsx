import { useState } from 'react';
import { useShifts, AgentShift } from '@/hooks/useShifts';
import { useTimeOff, TIME_OFF_TYPES, timeOffTypeLabel, validateTimeOffRequest } from '@/hooks/useTimeOff';
import { NeonPageLayout } from '@/components/layout/NeonPageLayout';
import { NeonPageHeader } from '@/components/layout/NeonPageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Calendar, CalendarDays, Plus, CheckCircle2, XCircle, Clock3, Pencil } from 'lucide-react';
import { usePageTitle } from '@/hooks/usePageTitle';
import { toast } from 'sonner';
import { AdherencePanel } from '@/components/scheduling/AdherencePanel';
import { EmptyState } from '@/components/ui/empty-state';

import { safeToLocaleTimeString } from "@/lib/safe-date";
const DAYS_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function getWeekStart(d = new Date()): string {
  const date = new Date(d);
  const day = date.getDay();
  date.setDate(date.getDate() - day);
  return date.toISOString().split('T')[0];
}

export default function Scheduling() {
  usePageTitle('Escala & Turnos');
  const [weekStart, setWeekStart] = useState(getWeekStart());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ agent_name: '', shift_date: '', start_time: '09:00', end_time: '18:00', break_minutes: 60 });
  const [creating, setCreating] = useState(false);
  const [editingShift, setEditingShift] = useState<AgentShift | null>(null);
  const { shifts, templates, isLoading, createShift, updateShift, deleteShift } = useShifts(weekStart);
  const { requests, review, create } = useTimeOff();
  const [timeOffOpen, setTimeOffOpen] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const today = new Date().toISOString().split('T')[0];
  const [timeOffForm, setTimeOffForm] = useState({
    agent_name: '',
    start_date: today,
    end_date: today,
    request_type: 'vacation',
    reason: '',
  });

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart); d.setDate(d.getDate() + i);
    return d;
  });

  const closeDialog = () => {
    setOpen(false);
    setEditingShift(null);
  };

  const handleEdit = (shift: AgentShift) => {
    const toClock = (iso: string) => {
      const parsed = new Date(iso);
      return Number.isNaN(parsed.getTime()) ? '09:00' : parsed.toTimeString().slice(0, 5);
    };
    setForm({
      agent_name: shift.agent_name,
      shift_date: shift.shift_date,
      start_time: toClock(shift.start_time),
      end_time: toClock(shift.end_time),
      break_minutes: shift.break_minutes,
    });
    setEditingShift(shift);
  };

  const handleSubmit = () => {
    if (creating || !form.agent_name || !form.shift_date) return;
    setCreating(true);
    const start = new Date(`${form.shift_date}T${form.start_time}:00`).toISOString();
    const end = new Date(`${form.shift_date}T${form.end_time}:00`).toISOString();
    const payload = {
      agent_name: form.agent_name,
      shift_date: form.shift_date,
      start_time: start,
      end_time: end,
      break_minutes: form.break_minutes,
    };
    if (editingShift) {
      // updateShift preserva id, template_id, status e notes do turno original.
      updateShift({ id: editingShift.id, ...payload }, { onSettled: () => setCreating(false) });
    } else {
      createShift({
        ...payload,
        template_id: null,
        status: 'scheduled',
        notes: null,
      }, { onSettled: () => setCreating(false) });
    }
    closeDialog();
  };

  const handleRequestTimeOff = () => {
    const problem = validateTimeOffRequest(timeOffForm);
    if (problem) {
      toast.error(problem);
      return;
    }
    setRequesting(true);
    create(
      {
        agent_name: timeOffForm.agent_name.trim(),
        start_date: timeOffForm.start_date,
        end_date: timeOffForm.end_date,
        request_type: timeOffForm.request_type,
        reason: timeOffForm.reason.trim() || null,
      },
      { onSettled: () => setRequesting(false) },
    );
    setTimeOffOpen(false);
    setTimeOffForm({ agent_name: '', start_date: today, end_date: today, request_type: 'vacation', reason: '' });
  };

  return (
    <NeonPageLayout>
      <NeonPageHeader title="Escala & Turnos" description="Planejamento semanal de força de trabalho" icon={<CalendarDays className="h-5 w-5" />} />

      <Tabs defaultValue="grid" className="w-full">
        <TabsList>
          <TabsTrigger value="grid"><Calendar className="h-4 w-4 mr-1" /> Grade Semanal</TabsTrigger>
          <TabsTrigger value="timeoff">Solicitações de Folga ({requests.filter(r => r.status === 'pending').length})</TabsTrigger>
          <TabsTrigger value="templates">Modelos ({templates.length})</TabsTrigger>
          <TabsTrigger value="adherence"><Clock3 className="h-4 w-4 mr-1" /> Aderência</TabsTrigger>
        </TabsList>

        <TabsContent value="grid" className="space-y-4 mt-4">
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => {
                const d = new Date(weekStart); d.setDate(d.getDate() - 7); setWeekStart(d.toISOString().split('T')[0]);
              }}>← Semana anterior</Button>
              <Button variant="outline" size="sm" onClick={() => setWeekStart(getWeekStart())}>Esta semana</Button>
              <Button variant="outline" size="sm" onClick={() => {
                const d = new Date(weekStart); d.setDate(d.getDate() + 7); setWeekStart(d.toISOString().split('T')[0]);
              }}>Próxima semana →</Button>
            </div>
            <Dialog open={open || Boolean(editingShift)} onOpenChange={(value) => { setOpen(value); if (!value) setEditingShift(null); }}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Novo Turno</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>{editingShift ? 'Editar Turno' : 'Novo Turno'}</DialogTitle></DialogHeader>
                <div className="space-y-3">
                  <div><Label htmlFor="scheduling-agente">Agente</Label><Input id="scheduling-agente" value={form.agent_name} onChange={e => setForm({ ...form, agent_name: e.target.value })} /></div>
                  <div><Label htmlFor="scheduling-data">Data</Label><Input id="scheduling-data" type="date" value={form.shift_date} onChange={e => setForm({ ...form, shift_date: e.target.value })} /></div>
                  <div className="grid grid-cols-2 gap-2">
                    <div><Label htmlFor="scheduling-inicio">Início</Label><Input id="scheduling-inicio" type="time" value={form.start_time} onChange={e => setForm({ ...form, start_time: e.target.value })} /></div>
                    <div><Label htmlFor="scheduling-fim">Fim</Label><Input id="scheduling-fim" type="time" value={form.end_time} onChange={e => setForm({ ...form, end_time: e.target.value })} /></div>
                  </div>
                  <div><Label htmlFor="scheduling-intervalo-min">Intervalo (min)</Label><Input id="scheduling-intervalo-min" type="number" value={form.break_minutes} onChange={e => setForm({ ...form, break_minutes: Number(e.target.value) })} /></div>
                </div>
                <DialogFooter><Button onClick={handleSubmit} disabled={creating}>{editingShift ? 'Salvar' : 'Criar'}</Button></DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <div className="grid grid-cols-7 min-w-[800px]">
                {days.map((d, i) => (
                  <div key={i} className="border-r border-border last:border-r-0">
                    <div className="p-2 text-center border-b border-border bg-accent/30">
                      <div className="text-xs text-muted-foreground">{DAYS_PT[d.getDay()]}</div>
                      <div className="font-semibold">{d.getDate()}/{d.getMonth() + 1}</div>
                    </div>
                    <div className="p-2 space-y-1 min-h-[200px]">
                      {isLoading ? <div className="text-xs text-muted-foreground">...</div> : shifts
                        .filter(s => s.shift_date === d.toISOString().split('T')[0])
                        .map(s => (
                          <div key={s.id} className="p-2 rounded border border-primary/30 bg-primary/5 text-xs space-y-1">
                            <div className="font-medium">{s.agent_name}</div>
                            <div className="text-muted-foreground">
                              {safeToLocaleTimeString(s.start_time, 'pt-BR', { hour: '2-digit', minute: '2-digit' })} - {safeToLocaleTimeString(s.end_time, 'pt-BR', { hour: '2-digit', minute: '2-digit' })}
                            </div>
                            <div className="flex gap-1">
                              <Button variant="ghost" size="sm" className="h-6 flex-1" onClick={() => handleEdit(s)}>
                                <Pencil className="h-3 w-3 mr-1" />Editar
                              </Button>
                              {/* Achado 37: turno apagado nao volta; confirma antes e sobe o alvo de toque. */}
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="sm" className="h-9 flex-1 text-destructive">Remover</Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Remover este turno?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      O turno de {s.agent_name} sai da escala da semana e nao pode ser desfeito.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => deleteShift(s.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                      Remover
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="timeoff" className="space-y-3 mt-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">Aprovação fica com administrador ou supervisor.</p>
            <Dialog open={timeOffOpen} onOpenChange={setTimeOffOpen}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Solicitar Folga</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Solicitar Folga</DialogTitle></DialogHeader>
                <div className="space-y-3">
                  <div><Label htmlFor="scheduling-agente-2">Agente</Label><Input id="scheduling-agente-2" value={timeOffForm.agent_name} onChange={e => setTimeOffForm({ ...timeOffForm, agent_name: e.target.value })} /></div>
                  <div className="grid grid-cols-2 gap-2">
                    <div><Label htmlFor="scheduling-inicio-2">Início</Label><Input id="scheduling-inicio-2" type="date" value={timeOffForm.start_date} onChange={e => setTimeOffForm({ ...timeOffForm, start_date: e.target.value })} /></div>
                    <div><Label htmlFor="scheduling-fim-2">Fim</Label><Input id="scheduling-fim-2" type="date" value={timeOffForm.end_date} onChange={e => setTimeOffForm({ ...timeOffForm, end_date: e.target.value })} /></div>
                  </div>
                  <div>
                    <Label>Tipo</Label>
                    <Select value={timeOffForm.request_type} onValueChange={value => setTimeOffForm({ ...timeOffForm, request_type: value })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {TIME_OFF_TYPES.map(type => (
                          <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div><Label htmlFor="scheduling-motivo">Motivo</Label><Textarea id="scheduling-motivo" value={timeOffForm.reason} onChange={e => setTimeOffForm({ ...timeOffForm, reason: e.target.value })} /></div>
                </div>
                <DialogFooter>
                  <Button onClick={handleRequestTimeOff} disabled={requesting}>Enviar solicitação</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          {requests.length === 0 ? (
            <EmptyState
              iconType="calendar"
              title="Nenhuma solicitação de folga"
              description="Solicitações aparecem aqui quando um agente pede folga ou troca. Você pode registrar uma em nome de um agente pelo botão de solicitar folga."
              action={{ label: "Solicitar folga para um agente", onClick: () => setTimeOffOpen(true) }}
            />
          ) : requests.map(r => (
            <Card key={r.id}>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <div className="font-medium">{r.agent_name}</div>
                  <div className="text-sm text-muted-foreground">{r.start_date} → {r.end_date} • {timeOffTypeLabel(r.request_type)}</div>
                  {r.reason && <div className="text-sm mt-1">{r.reason}</div>}
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={r.status === 'approved' ? 'default' : r.status === 'rejected' ? 'destructive' : 'secondary'}>{r.status}</Badge>
                  {r.status === 'pending' && (
                    <>
                      <Button size="sm" variant="outline" onClick={() => review({ id: r.id, status: 'approved' })}><CheckCircle2 className="h-4 w-4" /></Button>
                      <Button size="sm" variant="outline" onClick={() => review({ id: r.id, status: 'rejected' })}><XCircle className="h-4 w-4" /></Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="templates" className="space-y-3 mt-4">
          {templates.map(t => (
            <Card key={t.id}>
              <CardHeader className="pb-2"><CardTitle className="text-base">{t.name}</CardTitle></CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                {t.start_time} - {t.end_time} • Intervalo {t.break_minutes}min • Dias: {t.days_of_week.map(d => DAYS_PT[d]).join(', ')}
              </CardContent>
            </Card>
          ))}
        </TabsContent>
        <TabsContent value="adherence" className="space-y-3 mt-4">
          <AdherencePanel />
        </TabsContent>
      </Tabs>
    </NeonPageLayout>
  );
}
