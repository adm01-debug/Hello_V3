import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { achouSenha, provarRamal } from '../prova-ramal.mjs';

const ENV = {
  SUPABASE_URL: 'https://exemplo.supabase.co',
  CHAVE_PUBLICA: 'chave',
  EMAIL: 'teste@exemplo.com',
  SENHA: 'x',
  ORIGEM: 'https://exemplo.app',
};

/** Respostas falsas: login, sip-config e logout. */
function falso(corpoRamal, statusRamal = 200) {
  const chamadas = [];
  const buscar = async (url, opcoes = {}) => {
    chamadas.push({ url, opcoes });
    const json = (dados, status = 200) => ({ ok: status < 400, status, headers: new Headers(), json: async () => dados });
    if (url.endsWith('/login-attempt')) return json({ access_token: 'a', refresh_token: 'r' });
    if (url.endsWith('/sip-config')) return json(corpoRamal, statusRamal);
    return json({});
  };
  return { buscar, chamadas };
}

describe('prova do ramal', () => {
  it('acha a senha solta no corpo', () => {
    assert.equal(achouSenha({ server: 'sip.x', password: 'segredo' }), 'password');
  });

  it('acha a senha aninhada na credencial', () => {
    assert.equal(achouSenha({ connectable: true, credencial: { senha: 'segredo' } }), 'credencial.senha');
  });

  it('acha mesmo com outro nome', () => {
    assert.equal(achouSenha({ trunk: { SIP_PASSWORD: 'segredo' } }), 'trunk.SIP_PASSWORD');
  });

  it('campo vazio nao conta como senha', () => {
    assert.equal(achouSenha({ password: '' }), null);
  });

  it('a resposta correta passa', () => {
    assert.equal(achouSenha({ connectable: true, has_password: true, credential_source: 'vault' }), null);
  });

  it('aprova quando a resposta nao traz senha', async () => {
    const { buscar } = falso({ connectable: true, has_password: true });
    assert.equal((await provarRamal(ENV, buscar)).seguro, true);
  });

  it('reprova quando a resposta traz a senha', async () => {
    const { buscar } = falso({ connectable: true, password: 'segredo' });
    const r = await provarRamal(ENV, buscar);
    assert.equal(r.seguro, false);
    assert.match(r.frase, /campo password/);
  });

  it('reprova quando a funcao nao responde 200', async () => {
    const { buscar } = falso({ code: 'UNAUTHORIZED' }, 401);
    assert.equal((await provarRamal(ENV, buscar)).seguro, false);
  });

  it('reprova quando falta configuracao', async () => {
    assert.equal((await provarRamal({})).seguro, false);
  });

  it('encerra a sessao da prova', async () => {
    const { buscar, chamadas } = falso({ connectable: true });
    await provarRamal(ENV, buscar);
    assert.ok(chamadas.some((c) => c.url.includes('/auth/v1/logout')));
  });
});