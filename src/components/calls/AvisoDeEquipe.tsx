import { Users } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { avisoDeEquipe, useMinhaEquipe } from '@/hooks/useMinhaEquipe';

/** Diz ao gestor sem equipe definida por que ele vê só as próprias ligações. Para os demais, não aparece. */
export function AvisoDeEquipe() {
  const { data } = useMinhaEquipe();
  const aviso = avisoDeEquipe(data);
  if (!aviso) return null;
  return (
    <Alert role="status">
      <Users className="h-4 w-4" />
      <AlertTitle>Você está vendo só as suas ligações</AlertTitle>
      <AlertDescription>{aviso}</AlertDescription>
    </Alert>
  );
}
