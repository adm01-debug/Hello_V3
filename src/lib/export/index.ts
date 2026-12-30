/**
 * E163: o dado fica no sistema. Nenhuma funcao daqui gera arquivo para fora
 * (CSV, JSON, HTML). Quem ainda chamar recebe erro em vez de baixar dado.
 */
function exportacaoIndisponivel(): never {
  throw new Error('Exportacao desativada: os dados ficam no sistema.');
}

export function exportacaoEstaDesativada(): true {
  return true;
}

export interface ExportColumn {
  key: string;
  label: string;
  format?: (value: unknown) => string;
}

export function exportToCSV<T extends Record<string, unknown>>(
  _data: T[],
  _columns: ExportColumn[],
  _filename: string
): void {
  exportacaoIndisponivel();
}

export function exportToJSON<T>(_data: T[], _filename: string): void {
  exportacaoIndisponivel();
}

export function exportToHTML<T extends Record<string, unknown>>(
  _data: T[],
  _columns: ExportColumn[],
  _title: string,
  _filename: string
): void {
  exportacaoIndisponivel();
}
