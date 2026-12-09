// Normalizacao do email do pedido publico de reset, fora do handler para poder
// ser exercitada por teste. Mantem a regra que ja existia no handler: valor
// vazio, tipo diferente de string ou mais de 255 caracteres sao recusados antes
// do trim/lowercase.

export const RESPOSTA_GENERICA = {
  success: true,
  message: 'Se o email existir, uma solicitação será enviada para aprovação.',
};

export const TAMANHO_MAXIMO_EMAIL = 255;

/** Devolve o email normalizado, ou `null` quando o valor nao serve. */
export function normalizarEmail(valor: unknown): string | null {
  if (!valor || typeof valor !== 'string' || valor.length > TAMANHO_MAXIMO_EMAIL) return null;
  return valor.trim().toLowerCase();
}