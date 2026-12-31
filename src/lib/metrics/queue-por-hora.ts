import { abandonmentRate, averageWaitTime, serviceLevel, type QueueCallSample } from './queue';

export interface ChamadaDoDia extends QueueCallSample {
  created_at: string;
}

export interface HoraDaFila {
  hora: string;
  espera: number | null;
  abandono: number | null;
  servico: number | null;
}

const arredondar = (valor: number | null) => (valor === null ? null : Math.round(valor));

/**
 * Agrupa as chamadas do dia por hora local, da primeira hora com chamada ate a hora atual.
 * Hora sem amostra fica `null` (buraco no grafico), nunca zero.
 */
export function filaPorHora(chamadas: ChamadaDoDia[], limiarSegundos: number, agora = new Date()): HoraDaFila[] {
  const porHora = new Map<number, ChamadaDoDia[]>();
  for (const chamada of chamadas) {
    const hora = new Date(chamada.created_at).getHours();
    const grupo = porHora.get(hora);
    if (grupo) grupo.push(chamada);
    else porHora.set(hora, [chamada]);
  }
  if (porHora.size === 0) return [];

  const horas: HoraDaFila[] = [];
  for (let h = Math.min(...porHora.keys()); h <= agora.getHours(); h++) {
    const grupo = porHora.get(h) ?? [];
    horas.push({
      hora: `${String(h).padStart(2, '0')}h`,
      espera: arredondar(averageWaitTime(grupo)),
      abandono: arredondar(abandonmentRate(grupo)),
      servico: arredondar(serviceLevel(grupo, limiarSegundos)),
    });
  }
  return horas;
}
