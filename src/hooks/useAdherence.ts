import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { usePageVisibility } from '@/hooks/usePageVisibility';

export interface AdherenceData {
  scheduled_minutes: number;
  actual_minutes: number;
  // Etapa 296: nulo quando nao ha historico de status para o turno. Antes a
  // funcao devolvia 100 fixo e o painel mostrava nota cheia sem ter medido nada.
  adherence_percent: number | null;
  deviations: Array<{ type: 'away_too_long' | 'offline_during_shift'; minutes: number }>;
  has_history: boolean;
  in_progress: boolean;
}

export function useAdherence(date?: string) {
  const isVisible = usePageVisibility();
  return useQuery({
    queryKey: ['adherence', date],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('compute-adherence', {
        body: { date: date || new Date().toISOString().split('T')[0] },
      });
      if (error) throw error;
      return data as { date: string; adherence: Record<string, AdherenceData> };
    },
    refetchInterval: isVisible ? 60000 : false,
  });
}
