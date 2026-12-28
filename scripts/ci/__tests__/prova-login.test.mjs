import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { provarLogin } from '../prova-login.mjs';

const ORIGEM = 'https://sistema.exemplo';
const ENV = { SUPABASE_URL: 'https://banco.exemplo/', CHAVE_PUBLICA: 'chave-pub', EMAIL: ' Teste@Exemplo.com ', SENHA: 'segredo-123', FUNCAO: 'entrar', ORIGEM, CORPO_FIXO: '{"action":"login"}' };
const CORS = { 'access-control-allow-origin': ORIGEM, 'access-control-allow-headers': 'Authorization, x-client-info, apikey, content-type' };
const json = (corpo, status = 200, headers = CORS) => new Response(JSON.stringify(corpo), { status, headers });
const SESSAO = { access_token: 'token-abc', refresh_token: 'renova-xyz' };

/** Servico de mentira: cada passo pode ser trocado. Guarda os pedidos. */
function servico(troca = {}) {
  const pedidos = [];
  const passos = { previa: () => new Response(null, { status: 204, headers: CORS }), login: () => json(SESSAO), pessoa: () => json({ id: 'u1' }), saida: () => new Response(null, { status: 204 }), ...troca };
  const buscar = async (url, o = {}) => {
    const qual = o.method === 'OPTIONS' ? 'previa' : url.includes('/functions/') ? 'login' : url.includes('/user') ? 'pessoa' : 'saida';
    pedidos.push({ qual, url, ...o });
    return passos[qual]();
  };
  return { pedidos, buscar };
}

test('entra uma vez, confere a sessao e encerra so ela', async () => {
  const s = servico();
  assert.deepEqual(await provarLogin(ENV, s.buscar), { entrou: true, frase: 'entrou' });
  assert.deepEqual(s.pedidos.map((p) => p.qual), ['previa', 'login', 'pessoa', 'saida']);
  assert.deepEqual(JSON.parse(s.pedidos[1].body), { action: 'login', email: 'teste@exemplo.com', password: 'segredo-123' });
  assert.equal(s.pedidos[1].url, 'https://banco.exemplo/functions/v1/entrar');
  assert.match(s.pedidos[3].url, /scope=local$/);
});

test('aceita a sessao dentro de `session`', async () => {
  assert.equal((await provarLogin(ENV, servico({ login: () => json({ session: SESSAO }) }).buscar)).entrou, true);
});

test('cada recusa vira uma frase, sem segunda tentativa', async () => {
  const casos = [
    [{ login: () => json({ code: 'INVALID_CREDENTIALS' }, 401) }, /segredos da conta de teste.*401/],
    [{ login: () => json({ code: 'ACCOUNT_LOCKED' }, 423) }, /bloqueada.*423/],
    [{ login: () => json({ code: 'toString' }, 500) }, /outro motivo \(resposta 500\)/],
    [{ login: () => new Response('<html>', { status: 502 }) }, /outro motivo \(resposta 502\)/],
    [{ login: () => json({ ok: true }) }, /não devolveu a sessão/],
    [{ login: () => json(SESSAO, 200, {}) }, /ler a resposta/],
    [{ previa: () => new Response(null, { status: 204, headers: { ...CORS, 'access-control-allow-origin': 'https://outro.exemplo' } }) }, /permissão/],
    [{ previa: () => new Response(null, { status: 204, headers: { ...CORS, 'access-control-allow-headers': 'content-type' } }) }, /permissão/],
    [{ pessoa: () => json({}, 401) }, /não aceita \(resposta 401\)/],
    [{ login: () => { throw new Error('segredo-123'); } }, /durante o login$/],
  ];
  for (const [troca, esperado] of casos) {
    const s = servico(troca);
    const r = await provarLogin(ENV, s.buscar);
    assert.equal(r.entrou, false);
    assert.match(r.frase, esperado);
    assert.ok(s.pedidos.filter((p) => p.qual === 'login').length <= 1);
  }
});

test('nenhuma frase leva dado da conta, da sessao ou da resposta', async () => {
  const vaza = { code: 'segredo-123', error: 'Teste@Exemplo.com token-abc', message: 'renova-xyz' };
  for (const troca of [{}, { login: () => json(vaza, 400) }, { pessoa: () => json(vaza, 500) }, { saida: () => { throw new Error('token-abc'); } }]) {
    assert.doesNotMatch((await provarLogin(ENV, servico(troca).buscar)).frase, /segredo-123|exemplo|token-abc|renova-xyz|chave-pub/i);
  }
});

test('sem configuracao nao chama nada e sai com erro', async () => {
  const s = servico();
  assert.match((await provarLogin({ ...ENV, SENHA: '' }, s.buscar)).frase, /falta configurar SENHA$/);
  assert.equal(s.pedidos.length, 0);
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('../prova-login.mjs', import.meta.url))], { env: {}, encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /^não entrou: falta configurar/);
});
