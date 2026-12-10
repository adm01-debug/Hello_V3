import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ChatWidgetError,
  buscarMensagens,
  chatWidgetEndpoint,
  criarSessao,
  enviarMensagem,
} from '../client';

function resposta(status: number, body: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe('chat widget client', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('monta o endpoint sem barra duplicada', () => {
    expect(chatWidgetEndpoint('https://projeto.supabase.co/')).toBe(
      'https://projeto.supabase.co/functions/v1/chat-widget-session',
    );
  });

  it('cria sessão anônima e devolve o visitor_token', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(resposta(200, { visitor_token: 'tok-1', session_id: 'sid-1' }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(criarSessao('https://x.supabase.co', { origin_url: 'https://site' })).resolves.toEqual({
      visitor_token: 'tok-1',
      session_id: 'sid-1',
    });

    const [, init] = fetchMock.mock.calls[0];
    expect(JSON.parse(init.body)).toMatchObject({ action: 'create', origin_url: 'https://site' });
  });

  it('traduz 429 em erro com código RATE_LIMITED', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(resposta(429, { code: 'RATE_LIMITED', error: 'Limite excedido' })),
    );

    await expect(enviarMensagem('https://x.supabase.co', 'tok', 'oi')).rejects.toMatchObject({
      name: 'ChatWidgetError',
      code: 'RATE_LIMITED',
      status: 429,
    });
  });

  it('sessão desconhecida vira erro 404 identificável para o widget recriar', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(resposta(404, { code: 'NOT_FOUND', error: 'Sessão inválida' })),
    );

    const erro = await buscarMensagens('https://x.supabase.co', 'tok').catch((e) => e);
    expect(erro).toBeInstanceOf(ChatWidgetError);
    expect((erro as ChatWidgetError).status).toBe(404);
  });

  it('lista vazia quando a resposta não traz mensagens', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(resposta(200, { messages: undefined })));

    await expect(buscarMensagens('https://x.supabase.co', 'tok')).resolves.toEqual([]);
  });
});