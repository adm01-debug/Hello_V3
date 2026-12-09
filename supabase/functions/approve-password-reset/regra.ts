// Regras do pedido de reset de senha que o handler aplica depois de conferir o
// admin — extraidas para poderem ser testadas sem banco.
//
// `decidirPedido` responde o que fazer com o pedido; `marcarExpirado` diz se o
// pedido vencido precisa ser gravado como `expired` antes de recusar.

export type AcaoPedido = 'aprovar' | 'nao_encontrado' | 'ja_processado' | 'expirado';

export interface PedidoReset {
  status?: string | null;
  expires_at?: string | null;
}

export function decidirPedido(pedido: PedidoReset | null | undefined, agora: Date = new Date()): AcaoPedido {
  if (!pedido) return 'nao_encontrado';
  if (pedido.status !== 'pending') return 'ja_processado';
  const expira = pedido.expires_at ? new Date(pedido.expires_at) : null;
  if (expira && expira.getTime() < agora.getTime()) return 'expirado';
  return 'aprovar';
}

/** Um vencimento ilegivel nao vira "expirado": o pedido segue para aprovacao. */
export function marcarExpirado(acao: AcaoPedido): boolean {
  return acao === 'expirado';
}