// E475 — o que sai para a IA nao leva telefone nem e-mail legivel.
//
// Um lugar so, usado pelo cliente comum de IA (`ai-chat.ts`) antes do `JSON.stringify`, e
// pelas duas edges que falam com o provedor por conta propria (`ocr-virtual-fax` e
// `embed-kb-article`). So a copia enviada e mascarada: o dado gravado nao muda (DD-108: nada e
// apagado, a guarda e para sempre).
//
// Mascara so o telefone e o e-mail. CPF, cartao e CEP ficam como estao: a analise de ligacao
// depende deles para ler o que o cliente pediu, e mascarar tudo cegaria a IA.
//
// Telefone reconhecido: com ou sem +55/55, DDD entre parenteses, espacos, pontos, hifen, e o
// nono digito. O marcador diz que havia um telefone e quantos digitos ele tinha, o que basta para
// a IA entender "cliente informou telefone" sem receber o numero. Valor, data e numero de pedido
// nao casam com as regras e ficam intactos.

/** No lugar do telefone: mesma quantidade de digitos, sem nenhum deles. */
const MARCADOR_TELEFONE = '[telefone]';
const MARCADOR_EMAIL = '[email]';

/**
 * Telefone brasileiro: 8 a 9 digitos no assinante e DDD de 2 digitos, com separadores opcionais.
 * Exige grupo de digitos agrupado (nao casa sequencia colada de 20 digitos, que e protocolo).
 */
const TELEFONE = /(?<![\d])(?:\+?55[\s.-]*)?(?:\(\s*)?(?:0?[1-9][1-9])\s*\)?[\s.-]*(?:9[\s.-]*)?\d{4}[\s.-]?\d{4}(?![\d])/g;

/** Telefone estrangeiro no formato internacional, com pelo menos 10 digitos totais. */
const TELEFONE_INTERNACIONAL = /(?<![\d+])\+(?!55\b)\d{1,3}[\s.-]?(?:\(\d{1,4}\)[\s.-]?)?\d{2,4}(?:[\s.-]\d{2,5}){1,3}(?![\d])/g;

const EMAIL = /(?<![\w.+-])[\w.+-]+@[\w-]+(?:\.[\w-]+)+(?![\w-])/g;

function mascararTexto(texto: string): string {
  return texto
    .replace(TELEFONE, MARCADOR_TELEFONE)
    .replace(TELEFONE_INTERNACIONAL, MARCADOR_TELEFONE)
    .replace(EMAIL, MARCADOR_EMAIL);
}

/**
 * Mascara telefone e e-mail em qualquer ponto do valor: texto livre, historico de mensagens,
 * instrucoes e campos estruturados (objeto, lista, numero). Devolve uma copia; o original nao e
 * tocado. Lanca se nao conseguir percorrer o valor — quem envia trata a falha como "nao enviar".
 */
export function semTelefone<T>(valor: T): T {
  return mascarar(valor, 0) as T;
}

function mascarar(valor: unknown, profundidade: number): unknown {
  if (profundidade > 20) throw new Error('mascarar: estrutura profunda demais');
  if (typeof valor === 'string') return mascararTexto(valor);
  if (valor === null || typeof valor !== 'object') return valor;
  if (Array.isArray(valor)) return valor.map((item) => mascarar(item, profundidade + 1));
  if (valor instanceof Date) return valor;
  const saida: Record<string, unknown> = {};
  for (const [chave, item] of Object.entries(valor as Record<string, unknown>)) {
    saida[mascararTexto(chave)] = mascarar(item, profundidade + 1);
  }
  return saida;
}

/** Texto pronto para log: mesma regra, sem mudar o tipo. */
export function telefoneForaDoLog(texto: string): string {
  return mascararTexto(String(texto));
}