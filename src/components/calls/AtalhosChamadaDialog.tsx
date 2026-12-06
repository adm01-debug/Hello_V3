import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ATALHOS_CHAMADA, type AcaoAtalhoChamada } from '@/hooks/useAtalhosChamada';

interface AtalhosChamadaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Ações que existem nesta tela (o discador não tem espera; o softphone de /calls não atende). */
  disponiveis: ReadonlyArray<AcaoAtalhoChamada>;
}

function Tecla({ children }: { children: string }) {
  return <kbd className="rounded border border-border bg-muted px-2 py-0.5 font-mono text-xs text-foreground">{children}</kbd>;
}

export function AtalhosChamadaDialog({ open, onOpenChange, disponiveis }: AtalhosChamadaDialogProps) {
  const itens = ATALHOS_CHAMADA.filter((a) => disponiveis.includes(a.acao));
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Atalhos de teclado</DialogTitle>
          <DialogDescription>Valem nesta tela, mesmo com o cursor no campo do número.</DialogDescription>
        </DialogHeader>
        <dl className="space-y-3">
          {itens.map((a) => (
            <div key={a.acao} className="flex items-center justify-between gap-4 text-sm">
              <dt className="text-muted-foreground">{a.descricao}</dt>
              <dd><Tecla>{a.teclas}</Tecla></dd>
            </div>
          ))}
          <div className="flex items-center justify-between gap-4 text-sm">
            <dt className="text-muted-foreground">Abrir esta lista</dt>
            <dd><Tecla>?</Tecla></dd>
          </div>
        </dl>
      </DialogContent>
    </Dialog>
  );
}
