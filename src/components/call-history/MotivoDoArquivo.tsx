import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { mensagemDeArquivo, motivoValido, useMudarArquivo } from '@/hooks/useArquivarLigacao';

interface Props {
  ligacaoId: string;
  arquivar: boolean;
  onFeito: () => void;
  onCancelar: () => void;
}

/** Pede o motivo e arquiva ou reabre a ligação. */
export function MotivoDoArquivo({ ligacaoId, arquivar, onFeito, onCancelar }: Props) {
  const [motivo, setMotivo] = useState('');
  const mudar = useMudarArquivo();

  const confirmar = () =>
    mudar.mutate({ ligacaoId, motivo, arquivar }, {
      onSuccess: () => {
        toast.success(arquivar ? 'Ligação arquivada' : 'Ligação de volta ao histórico');
        onFeito();
      },
      onError: (e) =>
        toast.error(arquivar ? 'A ligação não foi arquivada' : 'A ligação não foi reaberta', {
          description: mensagemDeArquivo(e as { code?: string; message?: string }),
        }),
    });

  return (
    <div className="space-y-2 rounded-lg border border-border p-3">
      <label htmlFor={`motivo-${ligacaoId}`} className="text-sm font-medium">
        {arquivar ? 'Por que arquivar?' : 'Por que reabrir?'}
      </label>
      <Textarea
        id={`motivo-${ligacaoId}`}
        value={motivo}
        maxLength={500}
        rows={2}
        autoFocus
        onChange={(e) => setMotivo(e.target.value)}
        placeholder={arquivar ? 'Ex.: ligação de teste' : 'Ex.: arquivada por engano'}
      />
      {arquivar && (
        <p className="text-xs text-muted-foreground">
          Ela sai do histórico e dos relatórios por atendente, para todos. Nada é apagado, e dá para reabrir.
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onCancelar} disabled={mudar.isPending}>Cancelar</Button>
        <Button size="sm" onClick={confirmar} disabled={!motivoValido(motivo) || mudar.isPending}>
          {mudar.isPending ? 'Salvando' : arquivar ? 'Arquivar ligação' : 'Reabrir ligação'}
        </Button>
      </div>
    </div>
  );
}
