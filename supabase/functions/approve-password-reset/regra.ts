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

/**
 * Dominio de destino do link de recuperacao.
 * Derivar de SUPABASE_URL colocava o usuario em `*.lovable.app` — o dominio da
 * plataforma de origem, nao o da producao — e o link morria em pagina
 * inexistente. A variavel `APP_SITE_URL` permite apontar outro dominio sem
 * deploy; sem ela, usa a producao conhecida.
 */
export function resolverSiteUrl(env: () => string | undefined): string {
  const declarado = env()?.trim();
  const base = declarado && declarado.length > 0 ? declarado : 'https://hello-v3.vercel.app';
  return base.replace(/\/+$/, '');
}

/** URL completa para onde a recuperacao de senha devolve o usuario. */
export function urlResetSenha(siteUrl: string): string {
  return `${siteUrl.replace(/\/+$/, '')}/reset-password`;
}