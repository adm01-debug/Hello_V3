/**
 * Cliente do widget de chat público (edge `chat-widget-session`).
 *
 * O endpoint tem `verify_jwt = false`: roda sem login e se protege por rate limit
 * de IP. Por isso aqui não há chave de API nem sessão — o único segredo é o
 * `visitor_token`, sorteado pela própria função no `create`.
 */

export type ChatWidgetAction = 'create' | 'send_message' | 'fetch_messages';

export interface ChatWidgetMessage {
  id: string;
  direction: 'inbound' | 'outbound';
  sender_type: string;
  sender_name: string | null;
  content: string;
  content_type: string;
  created_at: string;
}

export interface ChatWidgetSession {
  visitor_token: string;
  session_id: string;
}

export class ChatWidgetError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = 'ChatWidgetError';
    this.code = code;
    this.status = status;
  }
}

export function chatWidgetEndpoint(baseUrl: string): string {
  return `${baseUrl.replace(/\/+$/, '')}/functions/v1/chat-widget-session`;
}

async function chamar<T>(
  baseUrl: string,
  body: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<T> {
  const resposta = await fetch(chatWidgetEndpoint(baseUrl), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  const payload = await resposta.json().catch(() => null);

  if (!resposta.ok) {
    const code =
      payload && typeof payload.code === 'string' ? payload.code : `HTTP_${resposta.status}`;
    const message =
      payload && typeof payload.error === 'string' ? payload.error : 'Não foi possível falar com o atendimento';
    throw new ChatWidgetError(message, code, resposta.status);
  }

  return payload as T;
}

export function criarSessao(
  baseUrl: string,
  dados: { origin_url?: string; referrer?: string; visitor_name?: string; visitor_email?: string },
  signal?: AbortSignal,
): Promise<ChatWidgetSession> {
  return chamar<ChatWidgetSession>(
    baseUrl,
    {
      action: 'create',
      origin_url: dados.origin_url,
      referrer: dados.referrer,
      visitor_name: dados.visitor_name,
      visitor_email: dados.visitor_email,
      device_info: { language: navigator.language, platform: navigator.platform },
    },
    signal,
  );
}

export function enviarMensagem(
  baseUrl: string,
  visitorToken: string,
  message: string,
  signal?: AbortSignal,
): Promise<{ success: boolean; conversation_id: string }> {
  return chamar<{ success: boolean; conversation_id: string }>(
    baseUrl,
    { action: 'send_message', visitor_token: visitorToken, message },
    signal,
  );
}

export async function buscarMensagens(
  baseUrl: string,
  visitorToken: string,
  signal?: AbortSignal,
): Promise<ChatWidgetMessage[]> {
  const payload = await chamar<{ messages?: ChatWidgetMessage[] }>(
    baseUrl,
    { action: 'fetch_messages', visitor_token: visitorToken },
    signal,
  );
  return payload.messages ?? [];
}