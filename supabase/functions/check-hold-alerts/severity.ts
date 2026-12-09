// Regra de severidade do alerta de tempo de espera, fora do handler HTTP para
// poder ser exercitada por teste sem Supabase local nem service_role.

export interface LimiarEspera {
  warningThresholdSeconds: number;
  criticalThresholdSeconds: number;
}

export const LIMIAR_PADRAO: LimiarEspera = {
  warningThresholdSeconds: 60,
  criticalThresholdSeconds: 180,
};

export type SeveridadeEspera = 'critical' | 'warning';

/**
 * Decide a severidade a emitir para um hold ativo.
 * - `critical`: passou do limiar critico e ainda nao existe alerta critico
 *   (o warning anterior e promovido).
 * - `warning`: passou do limiar de aviso e nao existe alerta nenhum.
 * - `null`: nada a emitir — abaixo do limiar, ou ja alertado naquele nivel.
 */
export function classificarSeveridade(
  duracaoSegundos: number,
  ultimaSeveridade: string | null | undefined,
  limiar: LimiarEspera = LIMIAR_PADRAO,
): SeveridadeEspera | null {
  if (duracaoSegundos >= limiar.criticalThresholdSeconds && ultimaSeveridade !== 'critical') {
    return 'critical';
  }
  if (duracaoSegundos >= limiar.warningThresholdSeconds && !ultimaSeveridade) {
    return 'warning';
  }
  return null;
}

/** Limiar a partir da linha de `hold_alert_settings` (vazio usa o padrao). */
export function limiarDeSettings(
  settings: {
    warning_threshold_seconds?: number | null;
    critical_threshold_seconds?: number | null;
  } | null | undefined,
): LimiarEspera {
  return {
    warningThresholdSeconds: settings?.warning_threshold_seconds || LIMIAR_PADRAO.warningThresholdSeconds,
    criticalThresholdSeconds: settings?.critical_threshold_seconds || LIMIAR_PADRAO.criticalThresholdSeconds,
  };
}