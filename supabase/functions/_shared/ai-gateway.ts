// Ponto unico do chat de IA das edge functions: DeepSeek, com o segredo DEEPSEEK_API_KEY.
//
// Embeddings e PDF embutido na mensagem o DeepSeek nao oferece: seguem no OpenRouter, com
// OPENROUTER_API_KEY. A lista dessas edges esta em `ai-gateway_test.ts`.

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
