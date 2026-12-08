import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';
import type { AnomalyKind, AnomalyMetric } from './useVoipAnomalies';

const log = logger.create('useAnomalyRemediation');

export interface RemediationPlan {
  action_type: string;
  category: 'codec' | 'campaign' | 'alert' | 'noop';
  severity: 'info' | 'warning' | 'critical';
  description: string;
  destructive: boolean;
}

interface RemediationResponse {
  applied: boolean;
  dryRun?: boolean;
  reason?: string;
  action_id?: string;
  applied_at?: string;
  existing_action_id?: string;
  /** true quando a ação não é destrutiva: a edge registra a sugestão e não executa nada. */
  suggestion?: boolean;
  plan: RemediationPlan;
  request_id: string;
}

interface RemediationInput {
  anomalyId: string;
  metric: AnomalyMetric;
  kind: AnomalyKind;
  dryRun?: boolean;
  notes?: string;
  silent?: boolean;
}

export function useAnomalyRemediation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ silent: _silent, ...payload }: RemediationInput): Promise<RemediationResponse> => {
      const { data, error } = await supabase.functions.invoke<RemediationResponse>(
        'voip-anomaly-remediation',
        { body: payload },
      );
      if (error) throw error;
      if (!data) throw new Error('Resposta vazia da remediação');
      return data;
    },
    onSuccess: (data, vars) => {
      // Motivo: mesmo no modo silencioso (auto-remediação) o selo de "já remediado" precisa aparecer.
      void queryClient.invalidateQueries({ queryKey: ['voip-anomaly-remediation-history'] });
      if (vars.silent) return;
      void queryClient.invalidateQueries({ queryKey: ['voip-anomalies'] });
      if (data.applied) {
        toast.success('Remediação aplicada', { description: data.plan.description });
      } else if (data.reason === 'idempotent_skip') {
        toast.info('Remediação já aplicada recentemente', {
          description: 'Próxima ação permitida em até 1h.',
        });
      } else if (data.dryRun) {
        toast.info('Simulação (dry-run)', { description: data.plan.description });
      } else if (data.suggestion) {
        // Motivo: a edge grava a ação como `suggested` (etapa 177); dizer "aplicada" ou
        // "sem ação mapeada" mentia sobre o que aconteceu.
        toast.info('Sugestão registrada no histórico', { description: data.plan.description });
      } else {
        toast.warning('Sem ação automática mapeada', { description: data.plan.description });
      }
    },
    onError: (err) => {
      log.error('Falha ao aplicar remediação', err);
      toast.error('Falha ao aplicar remediação automática');
    },
  });
}
