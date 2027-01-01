import { useState } from 'react';
import { AlertTriangle, AlertCircle, Info, Check, Trash2, Users, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';

import { ptBR } from 'date-fns/locale';
import { safeFormatDatePtBR, safeFormatDistanceToNow } from "@/lib/safe-date";

interface Props {
  alerts: {
    filteredContactAlerts: Array<{
      id: string; severity: string; title: string; message: string;
      is_read: boolean; is_actioned: boolean; alert_type: string; created_at: string;
      contact?: { name: string; company: string | null };
    }>;
    selectedContactAlerts: Set<string>;
    isLoading: boolean;
    toggleContactAlertSelection: (id: string) => void;
    selectAllContactAlerts: () => void;
    batchMarkContactAlertsAsRead: () => void;
    batchMarkContactAlertsAsActioned: () => void;
    batchDeleteContactAlerts: () => void;
    markContactAlertAsRead: (id: string) => void;
    markContactAlertAsActioned: (id: string) => void;
    deleteContactAlert: (id: string) => void;
  };
}

const getSeverityIcon = (severity: string) => {
  switch (severity) {
    case 'critical': return <AlertCircle className="h-5 w-5 text-destructive" />;
    case 'warning': return <AlertTriangle className="h-5 w-5 text-warning-text" />;
    default: return <Info className="h-5 w-5 text-info" />;
  }
};

const getSeverityBadge = (severity: string) => {
  switch (severity) {
    case 'critical': return <Badge variant="destructive">Crítico</Badge>;
    case 'warning': return <Badge className="bg-warning/20 text-warning-text hover:bg-warning/30">Aviso</Badge>;
    default: return <Badge variant="secondary">Info</Badge>;
  }
};

const getTypeBadge = (type: string) => {
  const typeLabels: Record<string, string> = {
    negative_sentiment: 'Sentimento Negativo', low_satisfaction: 'Baixa Satisfação',
    high_urgency: 'Alta Urgência', buying_signal: 'Sinal de Compra',
    low_engagement: 'Baixo Engajamento', inactive_vip: 'VIP Inativo',
  };
  return <Badge variant="outline" className="text-xs">{typeLabels[type] || type}</Badge>;
};

export function ContactAlertsList({ alerts, dialogoAberto = false, aoFecharDialogo }: Props & { dialogoAberto?: boolean; aoFecharDialogo?: () => void }) {
  const { filteredContactAlerts, selectedContactAlerts, isLoading } = alerts;
  const [alertaAExcluir, setAlertaAExcluir] = useState<string | null>(null);
  const [excluirEmLote, setExcluirEmLote] = useState(false);
  const tituloAExcluir = filteredContactAlerts.find((a) => a.id === alertaAExcluir)?.title;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Alertas de Contatos ({filteredContactAlerts.length})</CardTitle>
          <div className="flex gap-2">
            {selectedContactAlerts.size > 0 && (
              <>
                <Button variant="outline" size="sm" onClick={alerts.batchMarkContactAlertsAsRead}>
                  <Check className="h-4 w-4 mr-1" />Marcar como Lido ({selectedContactAlerts.size})
                </Button>
                <Button variant="outline" size="sm" onClick={alerts.batchMarkContactAlertsAsActioned}>
                  <CheckCircle2 className="h-4 w-4 mr-1" />Resolver ({selectedContactAlerts.size})
                </Button>
                <Button variant="destructive" size="sm" onClick={() => setExcluirEmLote(true)}>
                  <Trash2 className="h-4 w-4 mr-1" />Excluir ({selectedContactAlerts.size})
                </Button>
              </>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        ) : filteredContactAlerts.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Nenhum alerta de contato encontrado</p>
            <p className="text-sm">Use o botão "Verificar Alertas" para detectar novos alertas</p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 mb-4 pb-2 border-b">
              <Checkbox
                checked={selectedContactAlerts.size === filteredContactAlerts.length && filteredContactAlerts.length > 0}
                onCheckedChange={alerts.selectAllContactAlerts}
              />
              <span className="text-sm text-muted-foreground">
                {selectedContactAlerts.size > 0 ? `${selectedContactAlerts.size} selecionado(s)` : 'Selecionar todos'}
              </span>
            </div>
            <ScrollArea className="h-[500px]">
              <div className="space-y-3">
                {filteredContactAlerts.map(alert => (
                  <div key={alert.id} className={`p-4 rounded-lg border transition-colors ${!alert.is_read ? 'bg-muted/50 border-primary/20' : 'bg-background border-border'} ${alert.is_actioned ? 'opacity-60' : ''}`}>
                    <div className="flex items-start gap-4">
                      <Checkbox checked={selectedContactAlerts.has(alert.id)} onCheckedChange={() => alerts.toggleContactAlertSelection(alert.id)} />
                      <div className="shrink-0 mt-0.5">{getSeverityIcon(alert.severity)}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <h4 className="font-semibold">{alert.title}</h4>
                          {!alert.is_read && <span className="h-2 w-2 bg-primary rounded-full" />}
                          {alert.is_actioned && (
                            <Badge variant="outline" className="text-success-text border-success/30">
                              <CheckCircle2 className="h-3 w-3 mr-1" />Resolvido
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{alert.message}</p>
                        {alert.contact && (
                          <p className="text-sm font-medium mb-2">
                            {alert.contact.name}
                            {alert.contact.company && <span className="text-muted-foreground"> • {alert.contact.company}</span>}
                          </p>
                        )}
                        <div className="flex items-center gap-2 flex-wrap">
                          {getSeverityBadge(alert.severity)}
                          {getTypeBadge(alert.alert_type)}
                          <span className="text-xs text-muted-foreground">
                            {safeFormatDatePtBR(alert.created_at, "dd/MM/yyyy 'às' HH:mm")}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            ({safeFormatDistanceToNow(alert.created_at, { addSuffix: true, locale: ptBR })})
                          </span>
                        </div>
                      </div>
                      <div className="shrink-0 flex gap-1">
                        {!alert.is_read && (
                          <Button variant="ghost" size="sm" onClick={() => alerts.markContactAlertAsRead(alert.id)} title="Marcar como lido">
                            <Check className="h-4 w-4" />
                          </Button>
                        )}
                        {!alert.is_actioned && (
                          <Button variant="ghost" size="sm" onClick={() => alerts.markContactAlertAsActioned(alert.id)} title="Marcar como resolvido">
                            <CheckCircle2 className="h-4 w-4 text-success-text" />
                          </Button>
                        )}
                        <Button variant="ghost" size="sm" aria-label={`Excluir o alerta ${alert.title}`} onClick={() => setAlertaAExcluir(alert.id)} title="Excluir">
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </>
        )}
      </CardContent>
      <AlertDialog
        open={dialogoAberto || !!alertaAExcluir || excluirEmLote}
        onOpenChange={(o) => { if (!o) { setAlertaAExcluir(null); setExcluirEmLote(false); aoFecharDialogo?.(); } }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{excluirEmLote ? 'Excluir os alertas selecionados?' : 'Excluir o alerta?'}</AlertDialogTitle>
            <AlertDialogDescription>
              {excluirEmLote
                ? `${selectedContactAlerts.size} alerta(s) selecionado(s) saem da lista. Esta ação não pode ser desfeita.`
                : <><strong>{tituloAExcluir}</strong> sai da lista de alertas de contatos. Esta ação não pode ser desfeita.</>}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (alertaAExcluir) alerts.deleteContactAlert(alertaAExcluir);
                if (excluirEmLote) alerts.batchDeleteContactAlerts();
                setAlertaAExcluir(null);
                setExcluirEmLote(false);
                aoFecharDialogo?.();
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );

}
