import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { useLigacoesArquivadas } from '@/hooks/useArquivarLigacao';
import { safeFormatDatePtBR } from '@/lib/safe-date';
import { MotivoDoArquivo } from './MotivoDoArquivo';

interface Props {
  aberto: boolean;
  onFechar: () => void;
  /** Chamado depois de reabrir, para o histórico buscar de novo. */
  onReaberta: () => void;
}

/** Ligações arquivadas que a pessoa pode ver, com motivo, autor e a volta. */
export function LigacoesArquivadas({ aberto, onFechar, onReaberta }: Props) {
  const { data, isLoading, isError, refetch } = useLigacoesArquivadas(aberto);
  const [reabrindo, setReabrindo] = useState<string | null>(null);

  return (
    <Dialog open={aberto} onOpenChange={(v) => { if (!v) { setReabrindo(null); onFechar(); } }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Ligações arquivadas</DialogTitle>
          <DialogDescription>Fora do histórico e dos relatórios por atendente. Nada foi apagado.</DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <div className="space-y-2" aria-label="Carregando arquivadas">
            {[0, 1].map((i) => <Skeleton key={i} className="h-20 w-full" />)}
          </div>
        ) : isError ? (
          <EmptyState variant="error" iconType="error" title="Não foi possível carregar as arquivadas"
            description="A lista não respondeu." action={{ label: 'Tentar de novo', onClick: () => { refetch(); } }} />
        ) : (data ?? []).length === 0 ? (
          <EmptyState title="Nenhuma ligação arquivada" description="As que você arquivar aparecem aqui." />
        ) : (
          <ScrollArea className="max-h-[60vh]">
            <ul className="space-y-3 pr-3">
              {(data ?? []).map((l) => (
                <li key={l.ligacao_id} className="space-y-2 rounded-lg border border-border p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">{l.cliente_nome || l.telefone || 'Sem identificação'}</p>
                      <p className="text-xs text-muted-foreground">
                        {safeFormatDatePtBR(l.iniciada_em, "dd/MM/yyyy 'às' HH:mm")}
                        {l.atendente_nome && ` · ${l.atendente_nome}`}
                      </p>
                    </div>
                    {reabrindo !== l.ligacao_id && (
                      <Button variant="outline" size="sm" onClick={() => setReabrindo(l.ligacao_id)}>Reabrir</Button>
                    )}
                  </div>
                  <p className="text-sm">{l.motivo}</p>
                  <p className="text-xs text-muted-foreground">
                    Arquivada por {l.arquivada_por_nome ?? 'autor não identificado'} em {safeFormatDatePtBR(l.arquivada_em, "dd/MM/yyyy 'às' HH:mm")}
                  </p>
                  {reabrindo === l.ligacao_id && (
                    <MotivoDoArquivo ligacaoId={l.ligacao_id} arquivar={false} onCancelar={() => setReabrindo(null)}
                      onFeito={() => { setReabrindo(null); onReaberta(); }} />
                  )}
                </li>
              ))}
            </ul>
          </ScrollArea>
        )}
      </DialogContent>
    </Dialog>
  );
}
