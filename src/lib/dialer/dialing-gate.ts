/**
 * Etapa 297 — porta unica de conformidade antes de discar.
 *
 * Medido no repositorio em 2026-12-09: as edges `check-dnc` e
 * `check-calling-hours` existiam e a regra de negocio ja estava no banco
 * (`check_dnc`, `check_calling_hours`), mas **nenhum arquivo de `src` as
 * chamava**. O softphone discava direto (`useSipCall.startCall`) e o canal
 * WhatsApp-Voz tambem (`useWavoipCall.start`), entao lista de nao-perturbe,
 * horario legal e feriado nunca eram consultados.
 *
 * Regra de emergencia: 190/191/192/193 nunca passam por lista de nao-perturbe
 * nem por janela de horario — sao servicos publicos de emergencia.
 *
 * Falha de verificacao bloqueia a ligacao (fail-closed): sem resposta da lista
 * de nao-perturbe nao existe prova de que o numero pode receber a chamada.
 *
 * Etapa 424: esta consulta e AVISO ao atendente, nao a barreira. A decisao de
 * entregar o contato passou a ser do banco (`public.pode_discar`), porque
 * navegador modificado contornava esta checagem. Ver
 * supabase/migrations/20261229200000_discagem_decidida_no_banco.sql.
 */

import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';

const log = logger.create('DialingGate');

/** Servicos publicos de emergencia (discagem sempre liberada). */
export const EMERGENCY_NUMBERS: readonly string[] = ['190', '191', '192', '193'];

export function normalizeDialNumber(raw: string): string {
  return (raw ?? '').replace(/\D/g, '');
}

export function isEmergencyNumber(raw: string): boolean {
  return EMERGENCY_NUMBERS.includes(normalizeDialNumber(raw));
}

export interface DialGateResult {
  allowed: boolean;
  emergency: boolean;
  reasons: string[];
}

interface GateDeps {
  invoke: (fn: string, body: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
}

const defaultDeps: GateDeps = {
  invoke: (fn, body) => supabase.functions.invoke(fn, { body }),
};

/**
 * Consulta lista de nao-perturbe e janela de horario em paralelo.
 * Numero de emergencia nao consulta nada: retorna liberado.
 */
export async function checkDialingGate(raw: string, deps: GateDeps = defaultDeps): Promise<DialGateResult> {
  const phone = normalizeDialNumber(raw);
  if (!phone) return { allowed: false, emergency: false, reasons: ['Número vazio'] };
  if (isEmergencyNumber(phone)) return { allowed: true, emergency: true, reasons: [] };

  const [dnc, hours] = await Promise.all([
    deps.invoke('check-dnc', { phone }).catch((err) => ({ data: null, error: err })),
    deps.invoke('check-calling-hours', { region_code: 'BR' }).catch((err) => ({ data: null, error: err })),
  ]);

  const reasons: string[] = [];

  if (dnc.error) {
    log.error('Falha ao consultar lista de nao-perturbe', { err: dnc.error });
    reasons.push('Não foi possível consultar a lista de não-perturbe — ligação bloqueada por segurança');
  } else if ((dnc.data as { blocked?: boolean } | null)?.blocked === true) {
    reasons.push('Número na lista de não-perturbe (DNC) — ligação bloqueada');
  }

  if (hours.error) {
    log.error('Falha ao consultar janela de horario', { err: hours.error });
    reasons.push('Não foi possível verificar o horário legal de discagem — ligação bloqueada por segurança');
  } else {
    const data = hours.data as { can_call?: boolean; reason?: string } | null;
    if (data?.can_call !== true) {
      reasons.push(data?.reason || 'Fora do horário legal de discagem');
    }
  }

  return { allowed: reasons.length === 0, emergency: false, reasons };
}
