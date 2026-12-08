import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';
import { traceHeaders, withTrace } from '@/lib/tracing';
import { toast } from 'sonner';

export interface SlaPolicy {
  id: string;
  name: string;
  description: string | null;
  channel: string | null;
  priority: string | null;
  first_response_minutes: number;
  resolution_minutes: number;
  business_hours_only: boolean;
  is_active: boolean;
  applies_to_tags: string[] | null;
  created_at: string;
  updated_at: string;
}

/** Quantas ocorrencias recentes a tela de SLA lista; so elas vao para o navegador. */
const SLA_COMPLIANCE_BREACHES_LIMIT = 50;
/** Amostra maxima para a media de atraso (o total vem do `count` exato). */
const SLA_VIOLATION_STATS_SAMPLE = 2000;
/** Quantas conversas em atraso *agora* a tela carrega por vez. */
const SLA_LIVE_OVERDUE_LIMIT = 20;

export interface SlaComplianceRow {
  id: string;
  sla_breached: boolean | null;
  status: string | null;
  channel: string | null;
  created_at: string;
  sla_resolution_due_at?: string | null;
  first_response_at?: string | null;
}

/**
 * Situacoes avaliadas pelo `enforce-sla` (etapa 112). Adiar ou fechar nao
 * apaga um prazo que ja passou, entao a conformidade tambem precisa ve-las.
 */

/** A conversa ja passou do prazo de resolucao? (so quem venceu entra na conta) */
export function venceuPrazo(c: SlaComplianceRow, agora: number): boolean {
  if (!c.sla_resolution_due_at) return false;
  return new Date(c.sla_resolution_due_at).getTime() < agora;
}

export function useSlaPolicies() {
  return useQuery({
    queryKey: ['sla-policies'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sla_policies')
        .select('*')
        .order('priority', { ascending: true });
      if (error) {
        logger.error('useSlaPolicies.fetch', { error });
        throw error;
      }
      return (data ?? []) as SlaPolicy[];
    },
  });
}

export interface SlaComplianceByChannel {
  total: number;
  breached: number;
}

/**
 * Conformidade de SLA nos ultimos 7 dias.
 *
 * Etapa 238: antes eram ate 2.000 conversas trazidas para o navegador somar.
 * Passando de 2.000 no periodo, o percentual era calculado sobre uma amostra
 * arbitraria — errado, nao so lento. Agora o banco faz o `GROUP BY` por canal
 * (RPC `get_sla_compliance`) e a tela recebe a contagem real. A lista das
 * ocorrencias recentes (`breaches`) continua vindo paginada, limitada ao que a
 * tela mostra.
 */
export function useSlaCompliance() {
  return useQuery({
    queryKey: ['sla-compliance'],
    queryFn: async () => {
      const dias = 7;
      const since = new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString();
      // Etapa 238: a conta (situacoes avaliadas E prazo vencido -- etapa 112) roda
      // no banco e volta ja somada por canal. So as ocorrencias recentes, que a
      // tela lista, continuam vindo como linhas.
      const [agregado, recentes] = await Promise.all([
        supabase.rpc('get_sla_compliance', { p_days: dias }),
        supabase
          .from('conversations')
          .select('id, sla_breached, status, channel, created_at')
          .eq('sla_breached', true)
          .gte('created_at', since)
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .range(0, SLA_COMPLIANCE_BREACHES_LIMIT - 1),
      ]);
      if (agregado.error) {
        logger.error('useSlaCompliance.fetch', { error: agregado.error });
        throw agregado.error;
      }
      if (recentes.error) {
        logger.error('useSlaCompliance.fetchBreaches', { error: recentes.error });
        throw recentes.error;
      }

      const porCanal = (agregado.data ?? []) as unknown as Array<{
        channel: string | null;
        total: number | string;
        breached: number | string;
        compliance_pct: number | string | null;
      }>;
      const byChannel: Record<string, SlaComplianceByChannel> = {};
      let total = 0;
      let breached = 0;
      for (const linha of porCanal) {
        byChannel[linha.channel ?? 'unknown'] = {
          total: Number(linha.total ?? 0),
          breached: Number(linha.breached ?? 0),
        };
        total += Number(linha.total ?? 0);
        breached += Number(linha.breached ?? 0);
      }
      // Sem nenhuma conversa vencida no periodo nao ha o que medir: 100% seria
      // mentira, entao null e a tela mostra "sem dados".
      const compliancePct = total > 0 ? Math.round(((total - breached) / total) * 100) : null;

      const breaches = (recentes.data ?? []) as SlaComplianceRow[];
      return { total, breached, compliancePct, byChannel, breaches };
    },
  });
}

export function useUpsertSlaPolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (policy: Partial<SlaPolicy> & { name: string }) => {
      const { data, error } = await supabase
        .from('sla_policies')
        .upsert(policy as never)
        .select()
        .single();
      if (error) throw error;
      return data as SlaPolicy;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sla-policies'] });
      toast.success('Política SLA salva');
    },
    onError: (err) => {
      logger.error('useUpsertSlaPolicy.error', { err });
      toast.error('Falha ao salvar política');
    },
  });
}

export interface SlaViolationRow {
  id: string;
  channel: string;
  priority: string;
  status: string;
  created_at: string;
  first_response_at: string | null;
  sla_first_response_due_at: string | null;
  sla_resolution_due_at: string | null;
  resolved_at: string | null;
  assigned_agent_name: string | null;
  contacts: { name: string | null; phone: string | null } | null;
}

export interface SlaViolationFilters {
  days: number;
  channel: string;
  onlyOpen: boolean;
  page: number;
}

export const SLA_VIOLATIONS_PAGE_SIZE = 20;
export const SLA_OPEN_STATUSES = ['open', 'pending'];

type BreachInput = {
  sla_first_response_due_at: string | null;
  sla_resolution_due_at: string | null;
  first_response_at: string | null;
  resolved_at: string | null;
};

export type SlaBreachKind = 'first_response' | 'resolution' | 'unknown';

/**
 * Classifica o prazo estourado de uma conversa marcada como sla_breached.
 * A coluna `sla_breached` sozinha não diz qual dos dois prazos venceu — isso
 * importa para saber se o problema foi demora em atender ou em concluir.
 */
export function describeSlaBreach(row: BreachInput, now: number = Date.now()): {
  kind: SlaBreachKind;
  dueAt: string | null;
  delayMinutes: number | null;
} {
  const diff = (end: string | null, due: string | null): number | null => {
    if (!due) return null;
    const dueMs = new Date(due).getTime();
    const endMs = end ? new Date(end).getTime() : now;
    if (Number.isNaN(dueMs) || Number.isNaN(endMs)) return null;
    return Math.max(0, Math.round((endMs - dueMs) / 60000));
  };

  const firstResponseDelay = diff(row.first_response_at, row.sla_first_response_due_at);
  if (firstResponseDelay !== null && firstResponseDelay > 0) {
    return { kind: 'first_response', dueAt: row.sla_first_response_due_at, delayMinutes: firstResponseDelay };
  }
  const resolutionDelay = diff(row.resolved_at, row.sla_resolution_due_at);
  if (resolutionDelay !== null && resolutionDelay > 0) {
    return { kind: 'resolution', dueAt: row.sla_resolution_due_at, delayMinutes: resolutionDelay };
  }
  // Marcada como violada mas sem prazo vencido calculável: mantém o rótulo genérico
  // em vez de inventar um atraso que o banco não registrou.
  return {
    kind: 'unknown',
    dueAt: row.sla_resolution_due_at ?? row.sla_first_response_due_at,
    delayMinutes: null,
  };
}

export function formatDelay(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.floor(hours / 24);
  const restHours = hours % 24;
  return restHours > 0 ? `${days} d ${restHours} h` : `${days} d`;
}

const VIOLATION_COLUMNS =
  'id, channel, priority, status, created_at, first_response_at, sla_first_response_due_at, sla_resolution_due_at, resolved_at, assigned_agent_name, contacts(name, phone)';

/**
 * Conversas que estao fora do prazo neste instante e que o `enforce-sla` ainda
 * nao marcou (`sla_breached` false/null). Motivo: a tela lia so a flag gravada
 * pelo cron, entao um atraso em curso ficava invisivel ate a proxima varredura
 * (item 179) — e o supervisor precisa agir no que esta estourando agora.
 */
async function fetchLiveOverdue(
  limit: number,
  channel: string,
): Promise<{ rows: SlaViolationRow[]; total: number }> {
  const now = new Date().toISOString();
  let query = supabase
    .from('conversations')
    .select(VIOLATION_COLUMNS, { count: 'exact' })
    .or(
      `and(sla_first_response_due_at.lt.${now},first_response_at.is.null),and(sla_resolution_due_at.lt.${now},resolved_at.is.null)`,
    )
    .in('status', SLA_OPEN_STATUSES)
    .not('sla_breached', 'is', true);
  if (channel !== 'all') query = query.eq('channel', channel);
  const { data, error, count } = await query.order('created_at', { ascending: true }).limit(limit);
  if (error) {
    // Motivo: e uma lista auxiliar; falhar aqui nao pode derrubar a lista principal.
    logger.error('useSlaViolations.live', { error });
    return { rows: [], total: 0 };
  }
  return { rows: (data ?? []) as unknown as SlaViolationRow[], total: count ?? (data ?? []).length };
}

export function useSlaViolations({ days, channel, onlyOpen, page }: SlaViolationFilters) {
  return useQuery({
    queryKey: ['sla-violations', days, channel, onlyOpen, page],
    queryFn: async () => {
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
      const from = page * SLA_VIOLATIONS_PAGE_SIZE;
      let query = supabase
        .from('conversations')
        .select(VIOLATION_COLUMNS, { count: 'exact' })
        .eq('sla_breached', true)
        .gte('created_at', since)
        .order('created_at', { ascending: false })
        .range(from, from + SLA_VIOLATIONS_PAGE_SIZE - 1);
      if (channel !== 'all') query = query.eq('channel', channel);
      if (onlyOpen) query = query.in('status', SLA_OPEN_STATUSES);

      const { data, error, count } = await query;
      if (error) {
        logger.error('useSlaViolations.fetch', { error });
        throw error;
      }
      const live =
        page === 0
          ? await fetchLiveOverdue(SLA_LIVE_OVERDUE_LIMIT, channel)
          : { rows: [], total: 0 };
      return {
        rows: (data ?? []) as unknown as SlaViolationRow[],
        total: count ?? 0,
        live: live.rows,
        liveTotal: live.total,
      };
    },
  });
}

export function useSlaViolationStats(days: number) {
  return useQuery({
    queryKey: ['sla-violations-stats', days],
    queryFn: async () => {
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
      // Etapa 238: o `.limit(2000)` era o PostgREST cortando em silencio — a
      // media de atraso saia de uma amostra arbitraria. Agora a amostra e
      // paginada e o `total` continua sendo a contagem exata no periodo.
      const { data, error, count } = await supabase
        .from('conversations')
        .select('id, channel, status, first_response_at, sla_first_response_due_at, sla_resolution_due_at, resolved_at', { count: 'exact' })
        .eq('sla_breached', true)
        .gte('created_at', since)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(0, SLA_VIOLATION_STATS_SAMPLE - 1);
      if (error) {
        logger.error('useSlaViolationStats.fetch', { error });
        throw error;
      }
      const rows = data ?? [];
      const now = Date.now();
      const open = rows.filter((r) => SLA_OPEN_STATUSES.includes(r.status ?? '')).length;
      const delays = rows
        .map((r) => describeSlaBreach(r, now).delayMinutes)
        .filter((d): d is number => d !== null);
      const byChannel: Record<string, number> = {};
      for (const r of rows) {
        const ch = r.channel ?? 'sem canal';
        byChannel[ch] = (byChannel[ch] ?? 0) + 1;
      }
      const topChannel = Object.entries(byChannel).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
      return {
        total: count ?? rows.length,
        open,
        avgDelayMinutes: delays.length > 0 ? Math.round(delays.reduce((a, b) => a + b, 0) / delays.length) : 0,
        byChannel,
        topChannel,
      };
    },
  });
}

/** Dispara enforcement do SLA (varredura de breaches). Tracing propagado. */
export function useEnforceSla() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await withTrace('sla.enforce', () =>
        supabase.functions.invoke('enforce-sla', { headers: traceHeaders() }),
      );
      if (error) throw error;
      return data as { evaluated: number; breached: number };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['sla-compliance'] });
      toast.success(`SLA enforced: ${data?.evaluated ?? 0} avaliadas, ${data?.breached ?? 0} em breach`);
    },
    onError: (err) => {
      logger.error('useEnforceSla.error', { err });
      toast.error('Falha ao executar enforcement de SLA');
    },
  });
}
