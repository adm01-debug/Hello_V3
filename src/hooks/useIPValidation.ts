import { useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';
import { traceHeaders, withTrace } from '@/lib/tracing';

export function useIPValidation() {
  const validateIP = useCallback(async () => {
    try {
      return await withTrace('ip.validate', async () => {
        const { data, error } = await supabase.functions.invoke('validate-ip', {
          headers: traceHeaders(),
        });

        // Falha fechada: sem resposta da edge nao da para saber se o IP do
        // usuario esta na whitelist. Deixar passar (`allowed: true`) desligava
        // a restricao de IP justamente quando a checagem nao aconteceu.
        if (error) {
          logger.error('IP validation error:', error);
          return { allowed: false, indeterminate: true, error: error.message };
        }

        return data;
      });
    } catch (error) {
      logger.error('IP validation exception:', error);
      return { allowed: false, indeterminate: true, error: 'Validation service unavailable' };
    }
  }, []);

  return { validateIP };
}
