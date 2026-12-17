import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { safeParseInt } from '@/lib/safe-number';

/**
 * Metricas de interacao com contatos agregadas NO BANCO
 * (RPC `get_contact_interaction_metrics`, SECURITY DEFINER, exige sessao).
 *
 * A pagina /contacts/insights monta os graficos no cliente a partir dos contatos
 * carregados; esta RPC conta `contact_interactions` inteiro na janela, sem
 * depender do que o cliente trouxe. Era backend sem consumidor ate 2026-12-17.
 */
export const CONTACT_INTERACTION_METRICS_KEY = ['contact-interaction-metrics'] as const;

export interface ContactInteractionMetrics {
  windowDays: number;
  total: number;
  distinctContacts: number;
  porTipo: Array<{ tipo: string; qtd: number }>;
  porDia: Array<{ date: string; count: number }>;
  sentimento: Array<{ sentimento: string; qtd: number }>;
}

function toPairs(valor: unknown, chave: 'tipo' | 'sentimento') {
  if (valor == null || typeof valor !== 'object' || Array.isArray(valor)) return [];
  return Object.entries(valor as Record<string, unknown>)
    .map(([nome, qtd]) => ({ [chave]: nome, qtd: safeParseInt(qtd as number | string | null | undefined, { fallback: 0, context: 'ContactInteractionMetrics.qtd' }) }))
    .sort((a, b) => b.qtd - a.qtd);
}

export function parseContactInteractionMetrics(raw: unknown): ContactInteractionMetrics {
  const obj = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const porDiaRaw = Array.isArray(obj.por_dia) ? obj.por_dia : [];
  return {
    windowDays: safeParseInt(obj.window_days as number | string | null | undefined, { fallback: 0, context: 'ContactInteractionMetrics.window_days' }),
    total: safeParseInt(obj.total as number | string | null | undefined, { fallback: 0, context: 'ContactInteractionMetrics.total' }),
    distinctContacts: safeParseInt(obj.distinct_contacts as number | string | null | undefined, { fallback: 0, context: 'ContactInteractionMetrics.distinct_contacts' }),
    porTipo: toPairs(obj.por_tipo, 'tipo') as Array<{ tipo: string; qtd: number }>,
    sentimento: toPairs(obj.sentimento, 'sentimento') as Array<{ sentimento: string; qtd: number }>,
    porDia: porDiaRaw
      .filter((d): d is Record<string, unknown> => d != null && typeof d === 'object')
      .map((d) => ({ date: String(d.date ?? ''), count: safeParseInt(d.count as number | string | null | undefined, { fallback: 0, context: 'ContactInteractionMetrics.por_dia.count' }) })),
  };
}

export function useContactInteractionMetrics(days: number) {
  return useQuery({
    queryKey: [...CONTACT_INTERACTION_METRICS_KEY, days],
    queryFn: async (): Promise<ContactInteractionMetrics> => {
      const { data, error } = await supabase.rpc('get_contact_interaction_metrics', { p_days: days });
      if (error) throw error;
      return parseContactInteractionMetrics(data);
    },
    staleTime: 5 * 60 * 1000,
  });
}
