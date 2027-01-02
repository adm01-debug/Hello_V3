import type { ReactNode } from 'react';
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

interface ConfirmarExclusaoProps {
  titulo: string;
  descricao: string;
  /** Texto do botão que executa a exclusão. */
  acao?: string;
  onConfirm: () => void;
  /** Modo controlado: para quando o gatilho vive dentro de um menu que fecha ao clicar. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Botão que abre a confirmação (modo não controlado). */
  children?: ReactNode;
}

export function ConfirmarExclusao({
  titulo,
  descricao,
  acao = 'Excluir',
  onConfirm,
  open,
  onOpenChange,
  children,
}: ConfirmarExclusaoProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      {children && <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          <AlertDialogDescription>{descricao}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={onConfirm}
          >
            {acao}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
