import { useEffect, useState } from 'react';
import { FileText, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';
import type { Recording, TranscriptionSegment } from '@/hooks/useRecordings';
import { TranscriptionDialog } from './TranscriptionDialog';

const POR_PEDIDO = 200;

/** Das ligações antigas da tela, quais têm texto que a pessoa pode ler. Sem resposta do banco, nenhuma. */
export function useLigacoesComTexto(recordings: Recording[]): Set<string> {
  const [comTexto, setComTexto] = useState<Set<string>>(() => new Set());
  const ligacoes = recordings.filter((r) => r.origem === 'bitrix').flatMap((r) => r.ligacao_id ?? []);
  const chave = ligacoes.join(',');

  useEffect(() => {
    if (ligacoes.length === 0) return;
    let vivo = true;
    const consultar = async () => {
      const achadas: string[] = [];
      for (let i = 0; i < ligacoes.length; i += POR_PEDIDO) {
        const { data: ids, error } = await supabase.rpc('ligacoes_com_texto' as never, { p_ligacoes: ligacoes.slice(i, i + POR_PEDIDO) } as never);
        if (error) { logger.warn('Textos das ligações antigas não consultados', error); break; }
        achadas.push(...((ids ?? []) as string[]));
      }
      if (vivo) setComTexto(new Set(achadas));
    };
    void consultar();
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);

  return comTexto;
}

/** Abre o texto de uma ligação antiga. O banco confere o acesso e registra a leitura. */
export function TextoAntigo({ recording, quando }: { recording: Recording; quando: string }) {
  const [abrindo, setAbrindo] = useState(false);
  const [falas, setFalas] = useState<TranscriptionSegment[] | null>(null);

  const abrir = async () => {
    setAbrindo(true);
    try {
      const { data, error } = await supabase.rpc('transcricao_antiga' as never, { p_ligacao: recording.ligacao_id! } as never);
      if (error) throw error;
      setFalas((data ?? []) as unknown as TranscriptionSegment[]);
    } catch (e) {
      logger.error('TextoAntigo: texto não carregado', e);
      toast.error((e as { code?: string }).code === '42501' ? 'Seu acesso não inclui esta ligação' : 'Não foi possível abrir o texto. Tente de novo.');
    } finally {
      setAbrindo(false);
    }
  };

  return (
    <>
      <Button aria-label={`Ler a transcrição de ${quando}`} title="Ver transcrição" variant="ghost" size="icon" onClick={abrir} disabled={abrindo}>
        {abrindo ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <FileText className="h-4 w-4" aria-hidden="true" />}
      </Button>
      {falas && (
        <TranscriptionDialog open onOpenChange={(aberto) => { if (!aberto) setFalas(null); }}
          transcription={{ text: falas.map((f) => f.text).join('\n'), segments: falas, recording }}
          analyzingSentiment={false} />
      )}
    </>
  );
}
