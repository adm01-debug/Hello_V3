import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addMinutes } from 'date-fns';
import { CalendarClock, Check, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { supabase } from '@/integrations/supabase/client';
import { dialerTarget } from '@/lib/dialerLink';
import { logger } from '@/lib/logger';
import { safeFormatDatePtBR } from '@/lib/safe-date';

const AVISAR_ANTES_MIN = 30;
const NA_LISTA = 10;
const CHAVE = ['retornos-na-hora'];

/** Retornos atrasados ou marcados para os proximos 30 minutos. O banco ja entrega so os que a pessoa pode ver. */
async function buscarRetornosNaHora() {
  const { data, count, error } = await supabase
    .from('scheduled_callbacks')
    .select('id, caller_name, caller_phone, scheduled_at', { count: 'exact' })
    .eq('status', 'pending')
    .lte('scheduled_at', addMinutes(new Date(), AVISAR_ANTES_MIN).toISOString())
    .order('scheduled_at', { ascending: true })
    .limit(NA_LISTA);
  if (error) throw error;
  return { retornos: data, total: count ?? data.length };
}

async function concluirRetorno(id: string) {
  const { data, error } = await supabase
    .from('scheduled_callbacks')
    .update({ status: 'completed', completed_at: new Date().toISOString() })
    .eq('id', id)
    .select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('Nenhuma linha atualizada');
}

/** Aviso no cabecalho: so aparece quando ha retorno na hora, em qualquer tela. */
export function CallbackNotificationBadge() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [aberto, setAberto] = useState(false);
  // Falha de leitura nao vira aviso a cada minuto em todas as telas: a tela /callbacks mostra o erro.
  const { data } = useQuery({ queryKey: CHAVE, queryFn: buscarRetornosNaHora, refetchInterval: 60_000 });
  const concluir = useMutation({
    mutationFn: concluirRetorno,
    onSuccess: () => toast.success('Retorno concluído'),
    onError: (erro) => {
      logger.error('Falha ao concluir o retorno pelo aviso', erro);
      toast.error('Não foi possível concluir o retorno');
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });

  if (!data?.total) return null;

  const ir = (para: string, state?: unknown) => {
    setAberto(false);
    navigate(para, { state });
  };
  const agora = Date.now();

  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={`Retornos na hora: ${data.total}`}>
          <CalendarClock className="h-5 w-5" />
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground"
          >
            {data.total > 99 ? '99+' : data.total}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 max-w-[calc(100vw-2rem)] p-0" align="end">
        <p className="border-b px-4 py-3 text-sm font-semibold">Retornos na hora</p>
        <ul className="max-h-80 divide-y overflow-y-auto">
          {data.retornos.map((r) => {
            const atrasado = new Date(r.scheduled_at).getTime() < agora;
            const discador = dialerTarget(r.caller_phone, r.caller_name, { autoDial: true });
            return (
              <li key={r.id} className="flex items-center gap-2 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{r.caller_name}</p>
                  <p className="font-mono text-xs text-muted-foreground">{r.caller_phone}</p>
                  <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                    {safeFormatDatePtBR(r.scheduled_at, "dd/MM 'às' HH:mm")}
                    {atrasado && <Badge variant="destructive" className="text-[10px]">Atrasado</Badge>}
                  </p>
                </div>
                <Button size="icon" className="h-8 w-8" aria-label={`Ligar para ${r.caller_name}`} onClick={() => ir(discador.to, discador.state)}>
                  <Phone className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="outline"
                  className="h-8 w-8"
                  aria-label={`Concluir o retorno de ${r.caller_name}`}
                  disabled={concluir.isPending}
                  onClick={() => concluir.mutate(r.id)}
                >
                  <Check className="h-4 w-4" />
                </Button>
              </li>
            );
          })}
        </ul>
        <div className="border-t p-2">
          <Button variant="ghost" size="sm" className="w-full" onClick={() => ir('/callbacks')}>
            Ver todos os retornos
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
