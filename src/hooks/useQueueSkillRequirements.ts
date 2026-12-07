import { useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';

const log = logger.create('QueueSkillRequirements');

const REQUIREMENTS_KEY = ['queue-skill-requirements'] as const;

export interface QueueSkillRequirement {
  id: string;
  queue_name: string;
  skill_id: string;
  min_proficiency: number;
  weight: number;
}

/** Limites espelham os CHECK constraints de `queue_skill_requirements`. */
export const MIN_PROFICIENCY_RANGE = { min: 1, max: 5 } as const;
export const WEIGHT_RANGE = { min: 0.1, max: 10 } as const;

export function clampProficiency(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 3;
  return Math.min(MIN_PROFICIENCY_RANGE.max, Math.max(MIN_PROFICIENCY_RANGE.min, Math.round(n)));
}

export function clampWeight(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 1;
  return Math.min(WEIGHT_RANGE.max, Math.max(WEIGHT_RANGE.min, Math.round(n * 10) / 10));
}

/**
 * Requisitos de habilidade por fila, usados quando a fila distribui por
 * `strategy = 'skillbased'`. A chave da tabela e o `name` da fila.
 */
export function useQueueSkillRequirements() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: REQUIREMENTS_KEY,
    queryFn: async (): Promise<QueueSkillRequirement[]> => {
      const { data, error } = await supabase
        .from('queue_skill_requirements')
        .select('id, queue_name, skill_id, min_proficiency, weight')
        .order('queue_name', { ascending: true });
      if (error) throw error;
      return (data ?? []) as QueueSkillRequirement[];
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  const invalidate = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: REQUIREMENTS_KEY });
  }, [queryClient]);

  const upsertRequirement = useMutation({
    mutationFn: async (input: {
      queue_name: string;
      skill_id: string;
      min_proficiency: number;
      weight: number;
    }) => {
      const payload = {
        queue_name: input.queue_name.trim(),
        skill_id: input.skill_id,
        min_proficiency: clampProficiency(input.min_proficiency),
        weight: clampWeight(input.weight),
      };
      const { error } = await supabase
        .from('queue_skill_requirements')
        .upsert(payload, { onConflict: 'queue_name,skill_id' });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Requisito salvo');
      invalidate();
    },
    onError: (error: unknown) => {
      log.error('Falha ao salvar requisito de habilidade', { error });
      toast.error('Nao foi possivel salvar o requisito');
    },
  });

  const removeRequirement = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('queue_skill_requirements').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Requisito removido');
      invalidate();
    },
    onError: (error: unknown) => {
      log.error('Falha ao remover requisito de habilidade', { error });
      toast.error('Nao foi possivel remover o requisito');
    },
  });

  const byQueueName = (query.data ?? []).reduce<Record<string, QueueSkillRequirement[]>>(
    (acc, requirement) => {
      const list = acc[requirement.queue_name] ?? [];
      list.push(requirement);
      acc[requirement.queue_name] = list;
      return acc;
    },
    {},
  );

  return {
    requirements: query.data ?? [],
    byQueueName,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    upsertRequirement,
    removeRequirement,
  };
}