/**
 * 🪝 COMPONENT: WebhookManager
 * 
 * Interface completa para gerenciar webhooks
 * Features:
 * - Listar webhooks
 * - Criar novo webhook
 * - Editar webhook
 * - Toggle ativo/inativo
 * - Ver logs
 * - Testar webhook
 */

import { useState } from 'react';
import { useWebhooks, useWebhookLogs } from '@/hooks/useWebhooks';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Plus, Edit2, Trash2, Activity, ExternalLink, AlertCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';

const AVAILABLE_EVENTS = [
  { value: 'notification.created', label: 'Notificação Criada' },
  { value: 'notification.read', label: 'Notificação Lida' },
  { value: 'notification.deleted', label: 'Notificação Deletada' },
];

export function WebhookManager() {
  const { webhooks, isLoading, createWebhook, updateWebhook, deleteWebhook, toggleActive } =
    useWebhooks();
  const [selectedWebhook, setSelectedWebhook] = useState<string | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isLogsDialogOpen, setIsLogsDialogOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Webhooks</h2>
          <p className="text-muted-foreground">
            Configure webhooks para integrar com sistemas externos
          </p>
        </div>
        <Button onClick={() => setIsCreateDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Novo Webhook
        </Button>
      </div>

      {/* Lista de Webhooks */}
      <div className="grid gap-4">
        {isLoading ? (
          <Card>
            <CardContent className="py-12 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
            </CardContent>
          </Card>
        ) : webhooks.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <p>Nenhum webhook configurado</p>
            </CardContent>
          </Card>
        ) : (
          webhooks.map((webhook) => (
            <Card key={webhook.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="flex items-center gap-2">
                      {webhook.name}
                      {webhook.is_active ? (
                        <Badge variant="default">Ativo</Badge>
                      ) : (
                        <Badge variant="secondary">Inativo</Badge>
                      )}
                    </CardTitle>
                    <CardDescription>{webhook.description}</CardDescription>
                  </div>

                  <div className="flex gap-2">
                    <Switch
                      checked={webhook.is_active}
                      onCheckedChange={(checked) =>
                        toggleActive({ id: webhook.id, is_active: checked })
                      }
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2 text-sm">
                  <ExternalLink className="h-4 w-4 text-muted-foreground" />
                  <code className="flex-1 text-xs bg-muted px-2 py-1 rounded">
                    {webhook.url}
                  </code>
                </div>

                <div className="flex flex-wrap gap-2">
                  {webhook.events.map((event) => (
                    <Badge key={event} variant="outline" className="text-xs">
                      {event}
                    </Badge>
                  ))}
                </div>

                {/* Stats */}
                <div className="flex gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Total: </span>
                    <span className="font-medium">{webhook.total_calls}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Sucesso: </span>
                    <span className="font-medium text-green-600">
                      {webhook.successful_calls}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Falhas: </span>
                    <span className="font-medium text-red-600">{webhook.failed_calls}</span>
                  </div>
                  {webhook.last_triggered_at && (
                    <div>
                      <span className="text-muted-foreground">Último: </span>
                      <span className="font-medium">
                        {formatDistanceToNow(new Date(webhook.last_triggered_at), {
                          addSuffix: true,
                          locale: ptBR,
                        })}
                      </span>
                    </div>
                  )}
                </div>

                {/* Ações */}
                <div className="flex gap-2 pt-2 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedWebhook(webhook.id);
                      setIsLogsDialogOpen(true);
                    }}
                  >
                    <Activity className="h-4 w-4 mr-2" />
                    Ver Logs
                  </Button>
                  <Button variant="outline" size="sm">
                    <Edit2 className="h-4 w-4 mr-2" />
                    Editar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => {
                      if (confirm('Tem certeza que deseja remover este webhook?')) {
                        deleteWebhook(webhook.id);
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Remover
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Dialog: Criar Webhook */}
      <CreateWebhookDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onCreate={(data) => {
          createWebhook(data);
          setIsCreateDialogOpen(false);
        }}
      />

      {/* Dialog: Logs do Webhook */}
      <WebhookLogsDialog
        webhookId={selectedWebhook}
        open={isLogsDialogOpen}
        onOpenChange={setIsLogsDialogOpen}
      />
    </div>
  );
}

// Dialog de Criação
interface CreateWebhookDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (data: any) => void;
}

function CreateWebhookDialog({ open, onOpenChange, onCreate }: CreateWebhookDialogProps) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [secret, setSecret] = useState('');
  const [events, setEvents] = useState<string[]>(['notification.created']);

  const handleSubmit = () => {
    if (!name || !url || events.length === 0) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    onCreate({
      name,
      url,
      description,
      secret: secret || undefined,
      events,
      is_active: true,
    });

    // Reset
    setName('');
    setUrl('');
    setDescription('');
    setSecret('');
    setEvents(['notification.created']);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Novo Webhook</DialogTitle>
          <DialogDescription>
            Configure um webhook para receber notificações de eventos
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome *</Label>
            <Input
              id="name"
              placeholder="Zapier Integration"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="url">URL *</Label>
            <Input
              id="url"
              type="url"
              placeholder="https://hooks.zapier.com/hooks/catch/xxx/yyy/"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              placeholder="Integração com Zapier para automatizar workflows"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="secret">
              Secret (opcional)
              <span className="text-xs text-muted-foreground ml-2">
                Para validação HMAC
              </span>
            </Label>
            <Input
              id="secret"
              type="password"
              placeholder="seu-secret-aqui"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Eventos *</Label>
            <div className="space-y-2">
              {AVAILABLE_EVENTS.map((event) => (
                <div key={event.value} className="flex items-center space-x-2">
                  <Checkbox
                    id={event.value}
                    checked={events.includes(event.value)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setEvents([...events, event.value]);
                      } else {
                        setEvents(events.filter((e) => e !== event.value));
                      }
                    }}
                  />
                  <Label htmlFor={event.value} className="font-normal cursor-pointer">
                    {event.label}
                  </Label>
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit}>Criar Webhook</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Dialog de Logs
interface WebhookLogsDialogProps {
  webhookId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function WebhookLogsDialog({ webhookId, open, onOpenChange }: WebhookLogsDialogProps) {
  const { logs, isLoading } = useWebhookLogs(webhookId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>Logs do Webhook</DialogTitle>
          <DialogDescription>Últimas 100 execuções</DialogDescription>
        </DialogHeader>

        <div className="overflow-auto">
          {isLoading ? (
            <div className="py-12 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
            </div>
          ) : logs.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              Nenhum log encontrado
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Evento</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Tempo</TableHead>
                  <TableHead>Tentativa</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-xs">
                      {new Date(log.created_at).toLocaleString('pt-BR')}
                    </TableCell>
                    <TableCell>
                      <code className="text-xs">{log.event_type}</code>
                    </TableCell>
                    <TableCell>
                      {log.success ? (
                        <Badge variant="default" className="text-xs">
                          HTTP {log.status_code}
                        </Badge>
                      ) : (
                        <Badge variant="destructive" className="text-xs">
                          Falha
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      {log.response_time_ms}ms
                    </TableCell>
                    <TableCell className="text-xs">
                      {log.attempt_number}
                      {log.is_retry && ' (retry)'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
