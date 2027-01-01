/**
 * Regra de acesso por IP, a mesma do `validate-ip`, sem precisar de sessao.
 *
 * O `validate-ip` exige um usuario autenticado: ate entao a trava de IP so
 * valia para quem passava pela tela de login, depois de a senha ja ter aberto a
 * sessao. Aqui fica a decisao pura, para ser aplicada antes de a sessao existir
 * (login-attempt, depois de a senha conferir e antes de a funcao devolver o
 * token) e continuar sendo usada pelo `validate-ip`.
 */

export interface ResultadoIp {
  permitido: boolean;
  /** Motivo gravado em `blocked_access_logs` quando o acesso e recusado. */
  motivo?: string;
}

/**
 * `restricaoLigada` = user_ip_restrictions.enabled do usuario.
 * A lista global (`ip_whitelist`) vale como allowlist quando nao vazia.
 * A lista do usuario (`user_allowed_ips`) so e consultada fora da global.
 */
export function decidirAcessoPorIp(
  restricaoLigada: boolean,
  ip: string | null,
  global: readonly { ip_address: string; is_cidr?: boolean | null }[] | null | undefined,
  doUsuario: readonly { ip_address: string; is_cidr?: boolean | null }[] | null | undefined,
  casa: (ip: string | null, lista: readonly { ip_address: string; is_cidr?: boolean | null }[] | null | undefined) => boolean,
): ResultadoIp {
  if (!restricaoLigada) return { permitido: true };
  if (!ip) return { permitido: false, motivo: 'IP not in whitelist' };
  // Lista global com itens e o allowlist do ambiente: quem nao esta nela e
  // recusado, e a lista do usuario nao fura isso (regra do validate-ip).
  if ((global ?? []).length > 0) {
    if (casa(ip, global)) return { permitido: true };
    return { permitido: false, motivo: 'IP not in whitelist' };
  }
  if (casa(ip, doUsuario)) return { permitido: true };
  return { permitido: false, motivo: 'IP not in whitelist' };
}

/** Linha de `user_ip_restrictions` que interessa: so o `enabled`. */
export function restricaoLigada(linha: { enabled?: unknown } | null | undefined): boolean {
  return linha?.enabled === true;
}