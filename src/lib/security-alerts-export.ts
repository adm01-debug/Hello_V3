export interface ExportableAlert {
  id: string;
  created_at: string;
  severity: string;
  type: string;
  source_type: string | null;
  title: string;
  message: string;
  is_read: boolean;
  read_at: string | null;
  action_url: string | null;
  metadata: Record<string, unknown> | null;
}

/**
 * E163: alertas nao saem do sistema em CSV nem em PDF.
 */
export function exportarAlertas(): never {
  throw new Error('Exportacao desativada: os dados ficam no sistema.');
}
