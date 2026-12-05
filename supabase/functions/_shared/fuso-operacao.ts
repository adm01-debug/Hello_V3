/**
 * Hora local da operacao a partir de um instante UTC (etapa 116 / achado A-033).
 *
 * Antes, `compute-best-time` usava `d.getHours()`/`d.getDay()`, que no Deno
 * devolvem a hora **UTC** — 3 horas a frente do horario de Brasilia. O sistema
 * recomendava ligar na hora errada.
 *
 * Usa nome de fuso IANA (`America/Sao_Paulo`) e nunca deslocamento fixo, para
 * o horario de verao, se voltar, ser tratado pelo proprio banco de fusos.
 */

export const FUSO_PADRAO = 'America/Sao_Paulo';

/** Fuso configurado da operacao, com queda para o padrao se o nome for invalido. */
export function fusoDaOperacao(): string {
  const bruto = Deno.env.get('OPERATION_TIME_ZONE')?.trim();
  if (!bruto) return FUSO_PADRAO;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: bruto }).format(new Date());
    return bruto;
  } catch {
    console.error(`[fuso] OPERATION_TIME_ZONE invalido: ${bruto}; usando ${FUSO_PADRAO}`);
    return FUSO_PADRAO;
  }
}

const formatadores = new Map<string, Intl.DateTimeFormat>();

function formatador(timeZone: string): Intl.DateTimeFormat {
  let f = formatadores.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      weekday: 'short',
      hour12: false,
    });
    formatadores.set(timeZone, f);
  }
  return f;
}

const DIA_POR_NOME: Record<string, number> = {
  Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6,
};

export interface HoraLocal {
  /** 0-23 na hora local da operacao. */
  hora: number;
  /** 0 = domingo … 6 = sabado, na hora local da operacao. */
  diaDaSemana: number;
}

/** Hora e dia da semana de um instante, no fuso informado. */
export function horaLocal(instante: string | Date, timeZone: string): HoraLocal {
  const d = typeof instante === 'string' ? new Date(instante) : instante;
  const partes = formatador(timeZone).formatToParts(d);
  const pegar = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? '';
  // `hour12: false` pode devolver "24" para meia-noite em alguns runtimes.
  const hora = Number.parseInt(pegar('hour'), 10) % 24;
  const diaDaSemana = DIA_POR_NOME[pegar('weekday')] ?? 0;
  return { hora, diaDaSemana };
}