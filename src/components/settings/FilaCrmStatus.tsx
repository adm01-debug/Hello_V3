import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  Play,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { toast } from 'sonner';

type Row = Database['public']['Tables']['crm_sync_queue']['Row'];
type EstadoFila = 'in_progress' | 'success' | 'failed' | 'pending';

/** A tabela guarda DOIS vocabularios (`processing`/`completed` da edge e
 *  `in_progress`/`success` do cliente). Sem normalizar, linha processada pelo
 *  cron aparecia como "Pendente". */
const normalizar = (status: string | null | undefined): EstadoFila => {
  switch (status) {
    case 'in_progress':
    case 'processing':
      return 'in_progress';
    case 'success':
    case 'completed':
      return 'success';
    case 'failed':
      return 'failed';
    default:
      return 'pending';
  }
};

const StatusBadge = ({ status }: { status: EstadoFila }) => {
  switch (status) {
    case 'in_progress':
      return (
        <Badge variant="secondary" className="gap-1">
          <Loader2 className="h-3 w-3 animate-spin" /> Em progresso
        </Badge>
      );
    case 'success':
      return (
        <Badge className="gap-1 bg-success/10 text-success border border-success/20">
          <CheckCircle2 className="h-3 w-3" /> Sucesso
        </Badge>
      );
    case 'failed':
      return (
        <Badge variant="destructive" className="gap-1">
          <XCircle className="h-3 w-3" /> Falha
        </Badge>
      );
    case 'pending':
    default:
      return (
        <Badge variant="outline" className="gap-1">
          <Clock className="h-3 w-3" /> Pendente
        </Badge>
      );
  }
};

/**
 * Substituto do `BitrixSyncStatus`. A fila `crm_sync_queue` continua sendo o
 * mecanismo de retentativa, mas o destino das escritas deixa de ser o Bitrix24:
 * cada item e gravado no proprio CRM (barramento de eventos) e o que sobra para
 * integracao externa e drenado pela edge `sync-crm-queue`.
 */
export function FilaCrmStatus() {
  const [processando, setProcessando] = useState(false);

  const {
    data: itens = [],
    isLoading,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['crm-sync-attempts'],
    queryFn: async (): Promise<Row[]> => {
      const { data, error } = await supabase
        .from('crm_sync_queue')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(30);
      if (error) throw error;
      return (data ?? []) as Row[];
    },
    staleTime: 15_000,
    // O canal realtime nao entrega nada com a publicacao vazia (A-393/A-394);
    // sem esta releitura o painel ficaria na primeira foto.
    refetchInterval: 30_000,
  });

  useEffect(() => {
    const channel = supabase
      .channel('crm-sync-queue-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'crm_sync_queue' },
        () => refetch(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [refetch]);

  const resumo = useMemo(() => {
    const contagem = { in_progress: 0, success: 0, failed: 0, pending: 0 };
    for (const item of itens) contagem[normalizar(item.status)] += 1;
    return contagem;
  }, [itens]);

  // A fila tambem e drenada pelo job de 5 min (migration 20261128110000); este
  // botao forca uma passada agora.
  const processarFilaAgora = async () => {
    setProcessando(true);
    try {
      const { data, error } = await supabase.functions.invoke('sync-crm-queue', {
        body: { trigger: 'manual' },
      });
      if (error) throw error;
      const results = (data as { results?: unknown[] } | null)?.results ?? [];
      if (results.length > 0) {
        toast.success(`Fila processada: ${results.length} item(ns)`);
      } else {
        toast.info('Nada pendente para processar agora');
      }
      await refetch();
    } catch (e) {
      toast.error('Nao foi possivel processar a fila agora', {
        description: e instanceof Error ? e.message : undefined,
      });
    } finally {
      setProcessando(false);
    }
  };

  const ultimoErro = itens.find((i) => normalizar(i.status) === 'failed')?.last_error ?? null;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="p-3 rounded-lg border">
          <p className="text-xs text-muted-foreground">Pendentes</p>
          <p className="text-xl font-semibold">{resumo.pending}</p>
        </div>
        <div className="p-3 rounded-lg border">
          <p className="text-xs text-muted-foreground">Em progresso</p>
          <p className="text-xl font-semibold">{resumo.in_progress}</p>
        </div>
        <div className="p-3 rounded-lg border">
          <p className="text-xs text-muted-foreground">Concluidos</p>
          <p className="text-xl font-semibold">{resumo.success}</p>
        </div>
        <div className="p-3 rounded-lg border">
          <p className="text-xs text-muted-foreground">Com falha</p>
          <p className="text-xl font-semibold">{resumo.failed}</p>
        </div>
      </div>

      {ultimoErro && (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
          <AlertCircle className="h-4 w-4 text-destructive mt-0.5" />
          <p className="text-xs text-muted-foreground break-all">{ultimoErro}</p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          className="gap-2"
          disabled={isFetching}
          onClick={() => refetch()}
        >
          <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
        <Button variant="premium" className="gap-2" disabled={processando} onClick={processarFilaAgora}>
          <Play className="h-4 w-4" />
          {processando ? 'Processando...' : 'Processar fila agora'}
        </Button>
      </div>

      <div className="space-y-2 max-h-64 overflow-y-auto">
        {isLoading && <p className="text-sm text-muted-foreground">Carregando fila...</p>}
        {!isLoading && itens.length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhum item na fila.</p>
        )}
        {itens.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{item.action}</p>
              <p className="text-xs text-muted-foreground">
                {item.attempts ?? 0} tentativa(s)
              </p>
            </div>
            <StatusBadge status={normalizar(item.status)} />
          </div>
        ))}
      </div>
    </div>
  );
}