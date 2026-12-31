/**
 * URL do discador (rota "/") com o numero ja preenchido.
 *
 * O audio da chamada so existe na instancia de SIP montada pelo discador, entao
 * qualquer tela que "liga" navega para la em vez de abrir um estado de chamada
 * sem audio. `autoDial` faz o discador disparar a chamada ao abrir.
 *
 * Achado 52: o pedido de discagem automatica vai no `state` da navegacao, NAO na
 * URL. URL e forjavel por qualquer link externo: antes, `/?number=<numero-
 * premium>&auto=1` fazia o navegador de um agente logado discar sem clique. O
 * state do react-router so existe na navegacao feita pelo proprio app.
 */
export interface DialerTarget {
  /** Caminho do discador, com numero e nome na query (nao dispara chamada). */
  to: string;
  /** Estado da navegacao: `{ autoDial: true }` dispara a chamada ao abrir. */
  state: { autoDial: true } | undefined;
}

/** Alvo completo para `navigate(...)` no discador. */
export function dialerTarget(
  phone: string,
  name?: string | null,
  options: { autoDial?: boolean } = {},
): DialerTarget {
  const params = new URLSearchParams({ number: phone });
  if (name) params.set('nome', name);
  return {
    to: `/?${params.toString()}`,
    state: options.autoDial ? { autoDial: true } : undefined,
  };
}

/** So o caminho (compativel com quem nao precisa do `state`). */
export function dialerUrl(phone: string, name?: string | null): string {
  return dialerTarget(phone, name).to;
}