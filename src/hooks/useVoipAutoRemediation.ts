import { useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';
import { supabase } from '@/integrations/supabase/client';

const log = logger.create('VoipAutoRemediation');

interface RemediationActions {
  /** Reconecta o stack SIP do zero. */
  reconnect: () => Promise<void> | void;
  /** Encerra chamada (fallback drástico). */
  endCall: () => void;
}

interface RemediavelInfo {
  mos: number;
  slope: number;
  /** Sessão de chamada em andamento — vira o id da recomendação na trilha. */
  callSessionId?: string | null;
}

/**
 * Sugere ações concretas ao detectar degradação severa de qualidade VoIP.
 * Nunca executa ação automática — usuário sempre confirma via toast action.
 */
export function useVoipAutoRemediation(actions: RemediationActions) {
  const lastSuggestedRef = useRef<number>(0);

  // Trilha em voip_recommendation_actions: antes a sugestão só existia no toast e
  // desaparecia com a sessão do navegador (item H2-12).
  const registrar = useCallback(
    async (outcome: 'suggested' | 'applied' | 'dismissed', info: RemediavelInfo) => {
      try {
        const { data } = await supabase.auth.getUser();
        const userId = data?.user?.id;
        if (!userId) return;
        const { error } = await supabase.from('voip_recommendation_actions').insert([{
          user_id: userId,
          recommendation_id: info.callSessionId
            ? `sip-qualidade-${info.callSessionId}`
            : 'sip-qualidade-sessao-atual',
          category: 'qualidade',
          severity: 'critical',
          action_type: 'reconnect_sip',
          outcome,
          action_payload: {
            mos: Number(info.mos.toFixed(2)),
            slope: Number(info.slope.toFixed(3)),
          },
        }]);
        if (error) log.warn('Sugestão não registrada na trilha', error);
      } catch (e) {
        log.warn('Sugestão não registrada na trilha', e);
      }
    },
    [],
  );

  const suggest = useCallback(
    (info: RemediavelInfo) => {
      const now = Date.now();
      // Throttle: não sugere mais de uma vez a cada 30s
      if (now - lastSuggestedRef.current < 30_000) return;
      lastSuggestedRef.current = now;

      log.warn('Sugerindo auto-remediação', info);
      void registrar('suggested', info);
      toast.error('Qualidade crítica detectada', {
        description: `MOS ${info.mos.toFixed(2)} — reconectar o SIP pode restaurar a chamada.`,
        duration: 12_000,
        action: {
          label: 'Reconectar SIP',
          onClick: async () => {
            try {
              await actions.reconnect();
              void registrar('applied', info);
              toast.success('Reconexão iniciada');
            } catch (e) {
              log.error('Falha ao reconectar', e);
              toast.error('Não foi possível reconectar');
            }
          },
        },
        cancel: {
          label: 'Encerrar',
          onClick: () => {
            void registrar('dismissed', info);
            actions.endCall();
            toast.info('Chamada encerrada');
          },
        },
      });
    },
    [actions, registrar],
  );


  return { suggest };
}
