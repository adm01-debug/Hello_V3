/**
 * Capacidade de canais simultaneos da operacao, na fonte que a administracao
 * controla (`voip_trunks.max_channels`) em vez de constante no codigo.
 *
 * Ate aqui as tres edges de VoIP comparavam o pico de chamadas simultaneas com
 * um `CONCURRENT_CAP = 3` fixo: um tronco de 10 canais era reportado como
 * saturado (recomendacao "aumente o cap" e health score derrubado) e um de 1
 * canal aparecia folgado.
 */
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

/** Vale so quando a operacao nao tem nenhum tronco ativo cadastrado. */
export const DEFAULT_OPERATION_CAP = 3;

export interface TrunkCapacityRow {
  max_channels: number | null;
  is_active?: boolean | null;
}

/** Soma os canais dos troncos ativos; linha invalida ou desativada nao conta. */
export function sumActiveChannels(rows: readonly TrunkCapacityRow[] | null | undefined): number {
  if (!rows?.length) return 0;
  return rows
    .filter((row) => row.is_active !== false)
    .reduce((total, row) => {
      const canais = Number(row.max_channels);
      return Number.isFinite(canais) && canais > 0 ? total + Math.floor(canais) : total;
    }, 0);
}

/** `sum` nulo/zero (sem tronco legivel) cai para o padrao da operacao. */
export function resolveOperationCap(sum: number | null | undefined): number {
  if (sum === null || sum === undefined) return DEFAULT_OPERATION_CAP;
  if (!Number.isFinite(sum) || sum <= 0) return DEFAULT_OPERATION_CAP;
  return Math.floor(sum);
}

/**
 * Le a soma de canais dos troncos ativos.
 *
 * `voip_trunks` tem RLS de admin (`voip_trunks_admin_select`), entao o client
 * com o JWT do chamador devolve vazio para supervisor/agent. Quem chama passa
 * o client de service role **depois** de validar a identidade - a leitura e de
 * `max_channels`/`is_active` e nada de `sip_password`. Falha de leitura nao
 * derruba a edge: volta o padrao.
 */
export async function loadOperationCap(supabase: SupabaseClient): Promise<number> {
  try {
    const { data, error } = await supabase
      .from("voip_trunks")
      .select("max_channels, is_active")
      .eq("is_active", true);
    if (error || !Array.isArray(data)) return DEFAULT_OPERATION_CAP;
    return resolveOperationCap(sumActiveChannels(data as TrunkCapacityRow[]));
  } catch {
    return DEFAULT_OPERATION_CAP;
  }
}
