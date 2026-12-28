import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { lerSituacao, type SituacaoDaConta } from '@/lib/entrar';
import { logger } from '@/lib/logger';

/**
 * Situação da conta na tela de login: bloqueada, e por quanto tempo. Só leitura: quem conta senha errada e bloqueia é a
 * função `login-attempt`, que também recusa a conta bloqueada. Se esta consulta falhar, a tela só deixa de avisar antes.
 */
export function useLoginLockout() {
  const [lockoutStatus, setLockoutStatus] = useState<SituacaoDaConta | null>(null);

  const checkLockout = useCallback(async (email: string): Promise<void> => {
    try {
      const { data, error } = await supabase.functions.invoke('login-attempt', {
        body: { email: email.trim().toLowerCase(), action: 'check' },
      });
      if (error) throw error;
      setLockoutStatus(lerSituacao(data));
    } catch (err) {
      logger.error('Error checking lockout:', err);
    }
  }, []);

  const formatRemainingTime = useCallback((seconds: number): string => {
    if (seconds < 60) {
      return `${seconds} segundos`;
    }
    const minutes = Math.ceil(seconds / 60);
    return `${minutes} minuto${minutes > 1 ? 's' : ''}`;
  }, []);

  return { lockoutStatus, setLockoutStatus, checkLockout, formatRemainingTime };
}
