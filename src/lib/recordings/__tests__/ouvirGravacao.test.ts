import { describe, it, expect, vi, beforeEach } from 'vitest';

const { invokeMock } = vi.hoisted(() => ({ invokeMock: vi.fn() }));

vi.mock('@/lib/logger', () => {
  const lvl = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
  return { logger: { create: vi.fn(() => lvl), ...lvl } };
});

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { functions: { invoke: invokeMock } },
}));

import { carregarGravacao, ouvirGravacao } from '@/lib/recordings/ouvirGravacao';

const respostaDeErro = (status: number, corpo: unknown) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });

beforeEach(() => { vi.clearAllMocks(); });

describe('ouvirGravacao', () => {
  it('devolve o link curto e o id da escuta', async () => {
    invokeMock.mockResolvedValue({
      data: { url: 'https://x/curta', expira_em_segundos: 60, escuta_id: 'e1' },
      error: null,
    });
    const r = await ouvirGravacao('g1');
    expect(invokeMock).toHaveBeenCalledWith('ouvir-gravacao', { body: { gravacao_id: 'g1' } });
    expect(r).toEqual({ ok: true, url: 'https://x/curta', escutaId: 'e1' });
  });

  it.each([
    [401, 'UNAUTHORIZED', 'Sua sessão expirou'],
    [403, 'SEM_PERMISSAO', 'Sua função não dá acesso'],
    [404, 'NAO_ENCONTRADA', 'Gravação não encontrada'],
    [404, 'SEM_AUDIO', 'Esta ligação não tem áudio'],
  ])('traduz %i %s com mensagem clara', async (status, code, mensagemEsperada) => {
    invokeMock.mockResolvedValue({
      data: null,
      error: { context: respostaDeErro(status, { code, message: `${mensagemEsperada}.` }) },
    });
    const r = await ouvirGravacao('g1');
    expect(r.ok).toBe(false);
    if (r.ok) throw new Error('esperava erro');
    expect(r.erro.codigo).toBe(code);
    expect(r.erro.status).toBe(status);
    expect(r.erro.mensagem).toContain(mensagemEsperada);
  });

  it('cai no texto por código quando a função só devolve o status', async () => {
    invokeMock.mockResolvedValue({ data: null, error: { context: new Response('', { status: 403 }) } });
    const r = await ouvirGravacao('g1');
    if (r.ok) throw new Error('esperava erro');
    expect(r.erro.codigo).toBe('SEM_PERMISSAO');
    expect(r.erro.mensagem).toBe('Sua função não dá acesso a esta gravação.');
  });

  it('erro sem corpo e resposta sem url viram erro genérico', async () => {
    invokeMock.mockResolvedValueOnce({ data: null, error: new Error('rede') });
    let r = await ouvirGravacao('g1');
    if (r.ok) throw new Error('esperava erro');
    expect(r.erro.codigo).toBe('OUTRO');

    invokeMock.mockResolvedValueOnce({ data: { expira_em_segundos: 60 }, error: null });
    r = await ouvirGravacao('g1');
    if (r.ok) throw new Error('esperava erro');
    expect(r.erro.codigo).toBe('OUTRO');
  });

  it('exceção da chamada não escapa para a tela', async () => {
    invokeMock.mockRejectedValueOnce(new Error('boom'));
    const r = await ouvirGravacao('g1');
    expect(r.ok).toBe(false);
  });
});

describe('carregarGravacao', () => {
  const revogar = vi.fn();
  beforeEach(() => {
    invokeMock.mockResolvedValue({ data: { url: 'https://x/curta', expira_em_segundos: 60, escuta_id: 'e1' }, error: null });
    URL.createObjectURL = vi.fn(() => 'blob:audio');
    URL.revokeObjectURL = revogar;
  });

  it('traz o áudio para a memória e libera quando pedem', async () => {
    const buscar = vi.fn().mockResolvedValue(new Response('som'));
    vi.stubGlobal('fetch', buscar);
    const r = await carregarGravacao('g1');
    expect(buscar).toHaveBeenCalledWith('https://x/curta');
    if (!r.ok) throw new Error('esperava áudio');
    expect(r.url).toBe('blob:audio');
    expect(revogar).not.toHaveBeenCalled();
    r.liberar();
    expect(revogar).toHaveBeenCalledWith('blob:audio');
  });

  it('link recusado pelo armazenamento vira aviso, nunca áudio vazio', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('expirou', { status: 400 })));
    const r = await carregarGravacao('g1');
    expect(r.ok).toBe(false);
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it('escuta negada não busca áudio nenhum', async () => {
    invokeMock.mockResolvedValue({ data: null, error: { context: respostaDeErro(403, { code: 'SEM_PERMISSAO', message: 'Seu acesso não inclui esta gravação' }) } });
    const buscar = vi.fn();
    vi.stubGlobal('fetch', buscar);
    const r = await carregarGravacao('g1');
    expect(r.ok).toBe(false);
    expect(buscar).not.toHaveBeenCalled();
  });
});
