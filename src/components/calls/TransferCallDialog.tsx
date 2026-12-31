import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { TransferTarget, TransferType } from '@/hooks/useMultiChannelCall';
import { estaDisponivel } from '@/lib/agentStatus';
import { logger } from '@/lib/logger';
import { cn } from '@/lib/utils';
import { PhoneForwarded } from 'lucide-react';

interface TransferCallDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  callId: string;
  callerName?: string;
  onTransfer: (callId: string, target: TransferTarget, transferType: TransferType) => void;
}

interface Colega {
  id: string;
  name: string;
  extension: string;
  status: string;
  department: string | null;
}

type Destino = 'colega' | 'numero';

export function TransferCallDialog({ open, onOpenChange, callId, callerName, onTransfer }: TransferCallDialogProps) {
  const [transferType, setTransferType] = useState<TransferType>('blind');
  const [destino, setDestino] = useState<Destino>('colega');
  const [colegas, setColegas] = useState<Colega[]>([]);
  const [situacao, setSituacao] = useState<'carregando' | 'pronto' | 'erro'>('carregando');
  const [busca, setBusca] = useState('');
  const [colegaId, setColegaId] = useState<string | null>(null);
  const [targetNumber, setTargetNumber] = useState('');
  const [targetName, setTargetName] = useState('');

  useEffect(() => {
    if (!open) return;
    let ativo = true;
    setSituacao('carregando');
    void supabase
      .from('agents')
      .select('id, name, extension, status, department')
      .order('name')
      .then(({ data, error }) => {
        if (!ativo) return;
        if (error) {
          logger.error('Falha ao ler os colegas para transferir a chamada', error);
          setSituacao('erro');
          return;
        }
        setColegas(data ?? []);
        setSituacao('pronto');
      });
    return () => { ativo = false; };
  }, [open]);

  const termo = busca.trim().toLowerCase();
  const encontrados = colegas.filter((c) =>
    c.name.toLowerCase().includes(termo) ||
    c.extension.includes(termo) ||
    (c.department?.toLowerCase().includes(termo) ?? false),
  );
  const colega = colegas.find((c) => c.id === colegaId && estaDisponivel(c.status));
  const podeTransferir = destino === 'colega' ? !!colega : !!targetNumber;

  const fechar = (aberto: boolean) => {
    if (!aberto) {
      setBusca('');
      setColegaId(null);
      setTargetNumber('');
      setTargetName('');
    }
    onOpenChange(aberto);
  };

  const handleTransfer = () => {
    if (destino === 'colega') {
      if (!colega) return;
      onTransfer(callId, { type: 'agent', phoneNumber: colega.extension, name: colega.name }, transferType);
    } else {
      if (!targetNumber) return;
      onTransfer(callId, { type: 'external', phoneNumber: targetNumber, name: targetName || undefined }, transferType);
    }
    fechar(false);
  };

  return (
    <Dialog open={open} onOpenChange={fechar}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PhoneForwarded className="h-5 w-5" />
            Transferir Chamada
            {callerName && <span className="text-sm font-normal text-muted-foreground">• {callerName}</span>}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Tipo de Transferência</Label>
            <Select value={transferType} onValueChange={(v) => setTransferType(v as TransferType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="blind">Cega</SelectItem>
                <SelectItem value="attended">Assistida</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Tabs value={destino} onValueChange={(v) => setDestino(v as Destino)}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="colega">Colega</TabsTrigger>
              <TabsTrigger value="numero">Número</TabsTrigger>
            </TabsList>

            <TabsContent value="colega" className="space-y-2">
              <Label htmlFor="transfercalldialog-buscar-colega">Buscar colega</Label>
              <Input id="transfercalldialog-buscar-colega"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Nome, ramal ou departamento"
              />
              <ScrollArea className="h-48 rounded-md border">
                {situacao === 'carregando' && <p className="p-4 text-sm text-muted-foreground">Carregando colegas…</p>}
                {situacao === 'erro' && (
                  <p role="alert" className="p-4 text-sm text-destructive">
                    Não foi possível carregar os colegas. Use a aba Número.
                  </p>
                )}
                {situacao === 'pronto' && encontrados.length === 0 && (
                  <p className="p-4 text-sm text-muted-foreground">Nenhum colega encontrado</p>
                )}
                {situacao === 'pronto' && encontrados.map((c) => {
                  const livre = estaDisponivel(c.status);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={!livre}
                      aria-pressed={c.id === colegaId}
                      onClick={() => setColegaId(c.id)}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors',
                        livre ? 'hover:bg-muted' : 'cursor-not-allowed opacity-50',
                        c.id === colegaId && 'bg-primary/10',
                      )}
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{c.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          Ramal {c.extension}{c.department ? ` • ${c.department}` : ''}
                        </span>
                      </span>
                      <Badge variant={livre ? 'default' : 'outline'}>{livre ? 'Disponível' : 'Indisponível'}</Badge>
                    </button>
                  );
                })}
              </ScrollArea>
            </TabsContent>

            <TabsContent value="numero" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="transfercalldialog-numero-de-destino">Número de Destino</Label>
                <Input id="transfercalldialog-numero-de-destino"
                  value={targetNumber}
                  onChange={(e) => setTargetNumber(e.target.value)}
                  placeholder="(00) 00000-0000"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="transfercalldialog-nome-opcional">Nome (opcional)</Label>
                <Input id="transfercalldialog-nome-opcional"
                  value={targetName}
                  onChange={(e) => setTargetName(e.target.value)}
                  placeholder="Nome do destinatário"
                />
              </div>
            </TabsContent>
          </Tabs>

          <Button onClick={handleTransfer} className="w-full" disabled={!podeTransferir}>
            Transferir
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
