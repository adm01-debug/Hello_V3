import { useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';

const log = logger.create('TrunkFailover');

interface TrunkRow {
  name?: string;
  failover_count?: number;
  failover_reason?: string;
}

export function useTrunkFailoverMonitor() {
  const snapshot = useRef<Map<string, TrunkRow>>(new Map());
  const primed = useRef(false);

  useEffect(() => {
    const channel = supabase
      .channel('voip-failover-events')
      .on(
        'postgres_changes',
        { 
          event: 'UPDATE', 
          schema: 'public', 
          table: 'voip_trunks',
          filter: 'last_failover_at=is.not.null' 
        },
        (payload) => {
          const oldData = payload.old as TrunkRow;
          const newData = payload.new as TrunkRow;

          // Se o failover_count aumentou, houve um failover recente
          if ((newData.failover_count ?? 0) > (oldData.failover_count || 0)) {
            log.warn('Trunk failover event detected', { 
              trunk: newData.name, 
              reason: newData.failover_reason 
            });

            toast.warning('Failover Automático Realizado', {
              description: `O tronco "${newData.name}" apresentou falha. A linha foi alternada para um tronco reserva para manter a estabilidade.`,
              duration: 8000,
              icon: '🔄',
            });
          }
        }
      )
      .subscribe();

    // Motivo: `supabase_realtime` esta sem tabelas (migrations 20260403173838..20260418123303 removem todas), entao
    // o canal acima nunca dispara. O intervalo compara `failover_count` com a leitura anterior para avisar o agente.
    const checkFailovers = async () => {
      const { data, error } = await supabase
        .from('voip_trunks')
        .select('id, name, failover_count, failover_reason')
        .order('name');
      if (error) {
        log.warn('Falha ao ler troncos no monitor de failover', { error: error.message });
        return;
      }
      const next = new Map<string, TrunkRow>();
      for (const row of (data ?? []) as Array<TrunkRow & { id: string }>) {
        if (primed.current) {
          const before = snapshot.current.get(row.id)?.failover_count ?? 0;
          if ((row.failover_count ?? 0) > before) {
            log.warn('Trunk failover event detected', { trunk: row.name, reason: row.failover_reason });
            toast.warning('Failover Automático Realizado', {
              description: `O tronco "${row.name}" apresentou falha. A linha foi alternada para um tronco reserva para manter a estabilidade.`,
              duration: 8000,
              icon: '\u{1F504}',
            });
          }
        }
        next.set(row.id, row);
      }
      snapshot.current = next;
      primed.current = true;
    };
    void checkFailovers();
    const poll = setInterval(() => { void checkFailovers(); }, 60_000);

    return () => {
      clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, []);
}
