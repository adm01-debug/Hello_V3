import type { ExecutivePeriod } from '@/hooks/useVoipExecutiveSummary';

interface Props {
  period?: ExecutivePeriod;
}

/**
 * E163: a exportacao do relatorio executivo foi retirada do sistema.
 * O componente continua existindo (e continua sem desenhar nada) para nao
 * quebrar a tela de Diagnosticos, que o importa.
 */
export function ExecutiveReportExport(_props: Props) {
  return null;
}
