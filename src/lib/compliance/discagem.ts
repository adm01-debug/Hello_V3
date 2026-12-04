/**
 * Etapa 121 (A-026): as tres regras de compliance que estavam so na tela passam a
 * barrar a discagem. Funcoes puras de proposito — `preDialCheck` esta no caminho
 * critico desde a etapa 034 e um erro aqui so aparece como "chamada nao sai", sem
 * stack util.
 *
 * Unidade: `min_interval_between_calls` e **segundos** (etapa 123; a tela mostra
 * minutos e converte). O `max_attempts_per_day` conta tentativas **outbound** do dia.
 */

export interface HistoricoDoNumero {
  /** Tentativas outbound para este numero no dia local. */
  tentativasNoDia: number;
  /** Instante (ISO) da ultima tentativa, ou null se nunca houve. */
  ultimaTentativaEm: string | null;
}

export interface ConsentimentoDoNumero {
  /** Ha registro de consentimento vigente (dado e nao revogado e nao expirado). */
  vigente: boolean;
  /** Existe algum registro para o numero (distingue "nunca pediu" de "recusou"). */
  registrado: boolean;
}

export interface ResultadoRegras {
  /** Motivos de recusa; vazio = pode discar. */
  motivos: string[];
}

function normalizarTelefone(telefone: unknown): string {
  return typeof telefone === 'string' ? telefone.replace(/\D/g, '') : '';
}

/**
 * O mesmo numero pode estar gravado como `+55 (11) 99999-9999` ou `5511999999999`.
 * Compara so os digitos, e casa quando um termina com o outro (DDD ausente de um
 * lado), o que e o caso real de `consent_history.phone` versus `call_sessions`.
 */
export function mesmoTelefone(a: unknown, b: unknown): boolean {
  const da = normalizarTelefone(a);
  const db = normalizarTelefone(b);
  if (!da || !db) return false;
  if (da === db) return true;
  return da.endsWith(db) || db.endsWith(da);
}

/** Valor numerico de uma configuracao que pode vir como number, "3" ou null. */
export function comoNumero(valor: unknown, padrao: number): number {
  if (typeof valor === 'number' && Number.isFinite(valor)) return valor;
  if (typeof valor === 'string' && valor.trim() !== '') {
    const n = Number(valor);
    if (Number.isFinite(n)) return n;
  }
  return padrao;
}

/** Minutos exibidos na tela a partir dos segundos gravados (etapa 123). */
export function segundosParaMinutos(segundos: number): number {
  return Math.round(segundos / 60);
}

export function minutosParaSegundos(minutos: number): number {
  return Math.max(0, Math.round(minutos * 60));
}

export function avaliarRegrasDeDiscagem(params: {
  maxTentativasPorDia: number;
  intervaloSegundos: number;
  historico: HistoricoDoNumero | null;
  lgpdExigeConsentimento: boolean;
  consentimento: ConsentimentoDoNumero | null;
  agora: Date;
}): ResultadoRegras {
  const motivos: string[] = [];
  const { historico, agora } = params;

  if (Number.isFinite(params.maxTentativasPorDia) && params.maxTentativasPorDia > 0) {
    const usadas = historico?.tentativasNoDia ?? 0;
    if (usadas >= params.maxTentativasPorDia) {
      motivos.push(
        `Limite de ${params.maxTentativasPorDia} tentativa(s) por dia atingido para este número`,
      );
    }
  }

  if (Number.isFinite(params.intervaloSegundos) && params.intervaloSegundos > 0) {
    const ultima = historico?.ultimaTentativaEm ? new Date(historico.ultimaTentativaEm) : null;
    if (ultima && !Number.isNaN(ultima.getTime())) {
      const decorridos = (agora.getTime() - ultima.getTime()) / 1000;
      if (decorridos < params.intervaloSegundos) {
        const faltam = Math.ceil((params.intervaloSegundos - decorridos) / 60);
        motivos.push(
          `Intervalo mínimo entre ligações não respeitado (aguarde mais ${faltam} min)`,
        );
      }
    }
  }

  if (params.lgpdExigeConsentimento && !params.consentimento?.vigente) {
    motivos.push(
      params.consentimento?.registrado
        ? 'Titular recusou ou revogou o consentimento LGPD para contato'
        : 'Sem consentimento LGPD registrado para este número',
    );
  }

  return { motivos };
}

/**
 * Consentimento vigente: o registro mais recente do numero precisa ser
 * `consent_given = true`, nao revogado e nao expirado. Usar o mais recente (e nao
 * "existe algum true") e o que faz a revogacao valer.
 */
export function consentimentoVigente(
  registros: readonly { consent_given: boolean; revoked_at: string | null; expires_at: string | null; recorded_at: string | null }[],
  agora: Date,
): ConsentimentoDoNumero {
  if (registros.length === 0) return { vigente: false, registrado: false };
  const maisRecente = [...registros].sort((a, b) => {
    const ta = a.recorded_at ? new Date(a.recorded_at).getTime() : 0;
    const tb = b.recorded_at ? new Date(b.recorded_at).getTime() : 0;
    return tb - ta;
  })[0];
  if (!maisRecente.consent_given) return { vigente: false, registrado: true };
  if (maisRecente.revoked_at) return { vigente: false, registrado: true };
  if (maisRecente.expires_at && new Date(maisRecente.expires_at).getTime() <= agora.getTime()) {
    return { vigente: false, registrado: true };
  }
  return { vigente: true, registrado: true };
}