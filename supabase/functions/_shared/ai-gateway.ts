// Ponto unico do chat de IA das edge functions: DeepSeek, com o segredo DEEPSEEK_API_KEY.
//
// Continuam no OpenRouter (OPENROUTER_API_KEY) as duas edges cujo recurso o DeepSeek nao
// oferece: `embed-kb-article` (embeddings) e `ocr-virtual-fax` (PDF embutido na mensagem).

export const AI_CHAT_URL = 'https://api.deepseek.com/chat/completions';

/** So o Flash: os modelos Pro e reasoner foram vetados pelo dono por custo. */
export const AI_CHAT_MODEL = 'deepseek-flash';

/**
 * Campos que toda chamada de chat envia. O raciocinio do DeepSeek vem ligado por
 * padrao e e cobrado como saida; aqui ele fica desligado.
 */
export const AI_CHAT_DEFAULTS = {
  model: AI_CHAT_MODEL,
  thinking: { type: 'disabled' },
} as const;
