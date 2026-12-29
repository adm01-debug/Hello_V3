import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { parseEdgeErrorFromContext } from '@/lib/edgeError';

/** Situação da conta que a função de login devolve junto da recusa. */
export interface SituacaoDaConta {
  locked: boolean;
  attempts: number;
  remainingAttempts?: number;
  remainingSeconds?: number;
  lockedUntil?: string;
}

export function lerSituacao(corpo: unknown): SituacaoDaConta {
  const c = (corpo ?? {}) as Record<string, unknown>;
  return {
    locked: c.locked === true,
    attempts: typeof c.attempts === 'number' ? c.attempts : 0,
    remainingAttempts: c.remaining_attempts as number | undefined,
    remainingSeconds: c.remaining_seconds as number | undefined,
    lockedUntil: c.locked_until as string | undefined,
  };
}

/** Recusa da função de login. `message` já é o texto para a pessoa. */
export class LoginRecusado extends Error {
  constructor(
    message: string,
    /** INVALID_CREDENTIALS, ACCOUNT_LOCKED, RATE_LIMITED, AUTH_UNAVAILABLE ou o código do erro. */
    readonly code: string,
    /** Só quando a recusa fala da conta: senha errada ou conta bloqueada. */
    readonly situacao: SituacaoDaConta | null,
  ) {
    super(message);
    this.name = 'LoginRecusado';
  }
}

/**
 * Entra pela função `login-attempt`: ela confere a senha, registra o resultado e devolve a sessão. O navegador não diz se
 * a senha estava certa. Lança `LoginRecusado` quando não entra.
 */
export async function entrar(email: string, password: string): Promise<{ user: User; session: Session }> {
  const { data, error } = await supabase.functions.invoke('login-attempt', {
    body: { action: 'login', email: email.trim().toLowerCase(), password },
  });
  if (error) {
    const contexto = (error as { context?: unknown }).context;
    const corpo = contexto instanceof Response ? await contexto.clone().json().catch(() => null) : null;
    const { message, code } = await parseEdgeErrorFromContext(error);
    const daConta = code === 'INVALID_CREDENTIALS' || code === 'ACCOUNT_LOCKED';
    throw new LoginRecusado(contexto instanceof Response ? message : 'Não foi possível entrar. Verifique a internet e tente de novo.', code, daConta ? lerSituacao(corpo) : null);
  }

  const { access_token, refresh_token } = data as { access_token: string; refresh_token: string };
  const { data: sessao, error: sessaoErro } = await supabase.auth.setSession({ access_token, refresh_token });
  if (sessaoErro) throw sessaoErro;
  if (!sessao.user || !sessao.session) throw new Error('A sessão não abriu. Tente de novo.');
  return { user: sessao.user, session: sessao.session };
}
