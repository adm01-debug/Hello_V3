import { Badge } from '@/components/ui/badge';

const MARCAS: Record<string, { texto: string; explicacao: string }> = {
  sem_texto: { texto: 'Sem texto', explicacao: 'O limite de transcrição do mês foi usado. No mês que vem, é só clicar em transcrever.' },
  sem_fala: { texto: 'Sem fala', explicacao: 'O áudio foi analisado e não tem fala para transcrever.' },
};

/** Por que esta ligação está sem transcrição. Nas demais situações, não aparece. */
export function MarcaDaTranscricao({ situacao }: { situacao: string | undefined }) {
  const marca = situacao ? MARCAS[situacao] : undefined;
  if (!marca) return null;
  return <Badge variant="outline" className="text-xs" title={marca.explicacao}>{marca.texto}</Badge>;
}
