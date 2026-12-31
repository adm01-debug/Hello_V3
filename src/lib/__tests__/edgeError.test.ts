import { describe, it, expect } from 'vitest';
import { parseEdgeErrorResponse, parseEdgeError, kindFromStatus } from '../edgeError';

const resp = (body: unknown, status: number, headers: Record<string, string> = {}) =>
  new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });

describe('etapa 213 — leitor unico de erro das edges', () => {
  it('le o envelope padrao { code, message, fields }', async () => {
    const e = await parseEdgeErrorResponse(
      resp(
        { code: 'VALIDATION_ERROR', message: 'Telefone inválido', fields: [{ field: 'phone', message: 'obrigatório' }] },
        422,
      ),
    );
    expect(e.code).toBe('VALIDATION_ERROR');
    expect(e.message).toBe('Telefone inválido');
    expect(e.kind).toBe('validation');
    expect(e.fields).toEqual([{ field: 'phone', message: 'obrigatório' }]);
  });

  it('le o formato legado { error: string } — o mais comum no repositorio', async () => {
    const e = await parseEdgeErrorResponse(resp({ error: 'Nao autorizado' }, 401));
    expect(e.message).toBe('Nao autorizado');
    expect(e.kind).toBe('auth');
    expect(e.code).toBe('UNAUTHORIZED');
  });

  it('le o formato { success: false, error: { message } } do wavoip/webauthn', async () => {
    const e = await parseEdgeErrorResponse(
      resp({ success: false, error: { message: 'Credencial expirada' } }, 403),
    );
    expect(e.message).toBe('Credencial expirada');
    expect(e.kind).toBe('auth');
  });

  it('usa a mensagem do status quando o corpo nao existe — antes a mensagem sumia', async () => {
    const e = await parseEdgeErrorResponse(new Response(null, { status: 500 }));
    expect(e.message).toBeTruthy();
    expect(e.message).not.toBe('');
    expect(e.kind).toBe('internal');
  });

  it('aceita corpo de texto puro devolvido por edge antiga', async () => {
    const e = await parseEdgeErrorResponse(resp('Limite excedido', 429));
    expect(e.message).toBe('Limite excedido');
    expect(e.kind).toBe('rate_limit');
  });

  it('o envelope tem precedencia sobre o legado', async () => {
    const e = await parseEdgeErrorResponse(
      resp({ message: 'campo x invalido', error: 'erro antigo' }, 422),
    );
    expect(e.message).toBe('campo x invalido');
  });

  it('pega o correlation id do corpo ou do header', async () => {
    const doCorpo = await parseEdgeErrorResponse(resp({ error: 'x', request_id: 'abc' }, 500));
    expect(doCorpo.correlationId).toBe('abc');

    const doHeader = await parseEdgeErrorResponse(
      resp({ error: 'x' }, 500, { 'x-request-id': 'hdr-1' }),
    );
    expect(doHeader.correlationId).toBe('hdr-1');
  });

  it('descarta fields malformados sem quebrar', async () => {
    const e = await parseEdgeErrorResponse(
      resp({ message: 'm', fields: [{ field: 'a' }, null, 'x', { field: 'b', message: 'ok' }] }, 422),
    );
    expect(e.fields).toEqual([{ field: 'b', message: 'ok' }]);
  });

  it('mapeia os status fixos do contrato', () => {
    expect(kindFromStatus(400)).toBe('bad_request');
    expect(kindFromStatus(401)).toBe('auth');
    expect(kindFromStatus(403)).toBe('auth');
    expect(kindFromStatus(422)).toBe('validation');
    expect(kindFromStatus(429)).toBe('rate_limit');
    expect(kindFromStatus(503)).toBe('unavailable');
    expect(kindFromStatus(500)).toBe('internal');
  });

  it('adapta o erro do supabase.functions.invoke lendo o Response do context', async () => {
    const { parseEdgeErrorFromContext } = await import('../edgeError');
    const e = await parseEdgeErrorFromContext({
      message: 'Edge Function returned a non-2xx status code',
      context: resp({ code: 'VALIDATION_ERROR', message: 'E-mail inválido' }, 422),
    });
    expect(e.message).toBe('E-mail inválido');
    expect(e.kind).toBe('validation');

    const semContexto = await parseEdgeErrorFromContext(new Error('rede caiu'));
    expect(semContexto.message).toBe('rede caiu');
  });

  it('parseEdgeError nao devolve mensagem vazia', () => {
    expect(parseEdgeError(new Error('')).message).toBeTruthy();
    expect(parseEdgeError(new Error('falhou')).message).toBe('falhou');
    expect(parseEdgeError('string solta', 503).kind).toBe('unavailable');
  });

  it('motivoDaEdge: so indisponibilidade e limite viram texto para a pessoa', async () => {
    const { motivoDaEdge } = await import('../edgeError');
    const erro = (status: number, error: string) => ({ context: new Response(JSON.stringify({ error }), { status }) });
    expect(await motivoDaEdge(erro(503, 'O limite de uso da IA de hoje acabou.'))).toEqual([{ description: 'O limite de uso da IA de hoje acabou.' }]);
    expect(await motivoDaEdge(erro(429, 'Muitas requisições'))).toEqual([{ description: 'Muitas requisições' }]);
    expect(await motivoDaEdge(erro(500, 'stack trace'))).toEqual([]);
    expect(await motivoDaEdge(new Error('rede caiu'))).toEqual([]);
  });
});
