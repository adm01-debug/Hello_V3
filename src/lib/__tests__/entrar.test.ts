import { beforeEach, describe, expect, it, vi } from 'vitest';

const { invoke, setSession, signInWithPassword } = vi.hoisted(() => ({ invoke: vi.fn(), setSession: vi.fn(), signInWithPassword: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke }, auth: { setSession, signInWithPassword } } }));

import { entrar, LoginRecusado } from '../entrar';

const recusa = (status: number, corpo: unknown) => ({
  data: null,
  error: Object.assign(new Error('Edge Function returned a non-2xx status code'), { context: new Response(JSON.stringify(corpo), { status }) }),
});
const erroDe = (p: Promise<unknown>) => p.then(() => { throw new Error('deveria recusar'); }, (e: unknown) => e as LoginRecusado);

describe('entrar', () => {
  beforeEach(() => vi.clearAllMocks());

  it('entra pela função e abre a sessão que ela devolve, sem falar com o Auth direto', async () => {
    invoke.mockResolvedValue({ data: { access_token: 'a', refresh_token: 'r' }, error: null });
    setSession.mockResolvedValue({ data: { user: { id: 'u1' }, session: { access_token: 'a' } }, error: null });
    expect((await entrar(' Ana@Teste.local ', 'x')).user.id).toBe('u1');
    expect(invoke).toHaveBeenCalledWith('login-attempt', { body: { action: 'login', email: 'ana@teste.local', password: 'x' } });
    expect(setSession).toHaveBeenCalledWith({ access_token: 'a', refresh_token: 'r' });
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it('senha errada e conta bloqueada trazem a situação da conta', async () => {
    invoke.mockResolvedValueOnce(recusa(401, { code: 'INVALID_CREDENTIALS', error: 'Email ou senha incorretos', locked: false, attempts: 2, remaining_attempts: 3 }));
    const errada = await erroDe(entrar('a@b.c', 'x'));
    expect([errada.message, errada.code, errada.situacao?.remainingAttempts]).toEqual(['Email ou senha incorretos', 'INVALID_CREDENTIALS', 3]);

    invoke.mockResolvedValueOnce(recusa(423, { code: 'ACCOUNT_LOCKED', error: 'Conta temporariamente bloqueada', locked: true, attempts: 6, remaining_seconds: 90 }));
    const presa = await erroDe(entrar('a@b.c', 'x'));
    expect([presa.situacao?.locked, presa.situacao?.remainingSeconds]).toEqual([true, 90]);
    expect(setSession).not.toHaveBeenCalled();
  });

  it('limite e serviço fora mostram o texto da função, sem falar da conta', async () => {
    invoke.mockResolvedValueOnce(recusa(429, { code: 'RATE_LIMITED', error: 'Limite excedido, tente novamente em instantes.' }));
    const limite = await erroDe(entrar('a@b.c', 'x'));
    expect([limite.message, limite.situacao]).toEqual(['Limite excedido, tente novamente em instantes.', null]);
  });

  it('sem internet: diz isso, e não que a senha está errada', async () => {
    invoke.mockResolvedValue({ data: null, error: Object.assign(new Error('Failed to send a request to the Edge Function'), { context: new TypeError('fetch') }) });
    const e = await erroDe(entrar('a@b.c', 'x'));
    expect(e).toBeInstanceOf(LoginRecusado);
    expect(e.message).toContain('Verifique a internet');
  });

  it('sessão que não abre não vira login', async () => {
    invoke.mockResolvedValue({ data: { access_token: 'a', refresh_token: 'r' }, error: null });
    setSession.mockResolvedValue({ data: { user: null, session: null }, error: new Error('token inválido') });
    await expect(entrar('a@b.c', 'x')).rejects.toThrow('token inválido');
  });
});
