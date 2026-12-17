import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { safeParseInt } from '@/lib/safe-number';

/**
 * Visao agregada das filas de atendimento, calculada no banco
 * (RPC `get_call_queues_overview`, SECURITY DEFINER).
 *
 * O que ela traz e a tela nao tinha: `total_members` por fila. O cartao de cada
 * fila conta os membros ATIVOS no cliente, entao membro desativado some da tela;
 * com os dois numeros da para ver quantos estao fora de operacao.
 * Era backend sem consumidor ate 2026-12-17.
 */
export const CALL_QUEUES_OVERVIEW_KEY = ['call-queues-overview'] as const;

export interface CallQueueOverviewRow {
  id: string;
  name: string;
  is_active: boolean;
  priority: number;
  active_members: number;
  total_members: number;
  inactive_members: number;
}

function asInt(valor: unknown, context: string): number {
  return safeParseInt(valor as number | string | null | undefined, { fallback: 0, context });
}

export function parseCallQueuesOverview(raw: unknown): CallQueueOverviewRow[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((r): r is Record<string, unknown> => r != null && typeof r === 'object')
    .map((r) => {
      const ativos = asInt(r.active_members, 'CallQueuesOverview.active_members');
      const total = asInt(r.total_members, 'CallQueuesOverview.total_members');
      return {
        id: String(r.id ?? ''),
        name: String(r.name ?? ''),
        is_active: r.is_active === true,
        priority: asInt(r.priority, 'CallQueuesOverview.priority'),
        active_members: ativos,
        total_members: total,
        inactive_members: Math.max(0, total - ativos),
      };
    });
}

export function useCallQueuesOverview() {
  return useQuery({
    queryKey: CALL_QUEUES_OVERVIEW_KEY,
    queryFn: async (): Promise<CallQueueOverviewRow[]> => {
      const { data, error } = await supabase.rpc('get_call_queues_overview');
      if (error) throw error;
      return parseCallQueuesOverview(data);
    },
    staleTime: 5 * 60 * 1000,
  });
}
