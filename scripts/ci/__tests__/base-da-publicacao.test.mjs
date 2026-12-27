import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { escolherBase } from '../base-da-publicacao.mjs';

// Historia em linha: A <- B <- C <- D. HEAD varia por caso.
const linha = ['A', 'B', 'C', 'D'];
const na = (head) => (a, b) => linha.indexOf(a === 'HEAD' ? head : a) <= linha.indexOf(b === 'HEAD' ? head : b) && linha.includes(a === 'HEAD' ? head : a);

test('a do meio foi cancelada: parte da ultima publicada, e leva as duas', () => {
  assert.deepEqual(escolherBase({ publicado: 'A', anterior: 'C', contem: na('D') }), { base: 'A' });
});

test('em dia: parte do envio anterior, que foi publicado', () => {
  assert.deepEqual(escolherBase({ publicado: 'C', anterior: 'C', contem: na('D') }), { base: 'C' });
});

test('repetir uma execucao antiga nao traz a versao velha de volta', () => {
  assert.equal(escolherBase({ publicado: 'D', anterior: 'A', contem: na('B') }).base, null);
});

test('repetir a ultima publicada nao tem o que publicar', () => {
  assert.deepEqual(escolherBase({ publicado: 'D', anterior: 'C', contem: na('D') }), { base: 'D' });
});

test('sem publicacao anterior, ou com historico reescrito, vale o que o envio mudou', () => {
  assert.deepEqual(escolherBase({ publicado: '', anterior: 'C', contem: na('D') }), { base: 'C' });
  assert.deepEqual(escolherBase({ publicado: 'sumiu', anterior: 'C', contem: na('D') }), { base: 'C' });
});

test('sem ponto de partida nenhum, falha em vez de adivinhar', () => {
  const r = escolherBase({ publicado: 'sumiu', anterior: '', contem: na('D') });
  assert.deepEqual([r.base, r.falha], [null, true]);
});

// ---- num repositorio git de verdade, com o mesmo comando do workflow --------------------------------------
function repositorio() {
  const pasta = mkdtempSync(join(tmpdir(), 'base-'));
  after(() => rmSync(pasta, { recursive: true, force: true }));
  const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t.invalid', ...a], { cwd: pasta, encoding: 'utf8' }).trim();
  git('init', '-q', '-b', 'main');
  const gravar = (arquivos) => {
    for (const [nome, texto] of Object.entries(arquivos)) {
      const p = join(pasta, 'supabase/functions', nome);
      mkdirSync(dirname(p), { recursive: true });
      if (texto === null) rmSync(p);
      else writeFileSync(p, texto);
    }
  };
  const commit = (arquivos = {}) => {
    gravar(arquivos);
    git('add', '-A');
    git('commit', '-q', '--allow-empty', '-m', 'x');
    return git('rev-parse', 'HEAD');
  };
  const arquivos = (...args) => execFileSync('node', [resolve('scripts/ci/base-da-publicacao.mjs'), ...args], { cwd: pasta, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    .split('\n').filter(Boolean).map((a) => a.replace('supabase/functions/', ''));
  return { git, commit, gravar, arquivos };
}

test('caso 1: B publica f1 e falha em f2, C desfaz f1: as duas sobem', () => {
  const r = repositorio();
  const a = r.commit({ 'f1/index.ts': '1', 'f2/index.ts': '1' });
  const b = r.commit({ 'f1/index.ts': '2', 'f2/index.ts': '2' });
  r.commit({ 'f1/index.ts': '1' });
  assert.deepEqual(r.arquivos(a, b), ['f1/index.ts', 'f2/index.ts']);
});

test('caso 2: repetir a execucao antiga de B, com C ja na main, leva a versao de C', () => {
  // A no ar; B e C falharam. Quem repete a de B le a ponta da main, e nao B: sobe tudo o que falta, na versao de C.
  const r = repositorio();
  const a = r.commit({ 'f1/index.ts': '1', 'f2/index.ts': '1' });
  const b = r.commit({ 'f1/index.ts': '2' });
  const c = r.commit({ 'f1/index.ts': '3', 'f2/index.ts': '3' });
  r.git('checkout', '-q', 'main');
  assert.equal(r.git('rev-parse', 'HEAD'), c);
  assert.deepEqual(r.arquivos(a, a), ['f1/index.ts', 'f2/index.ts']);
  // Se alguem voltar a ler o commit da execucao, depois que C subiu nada antigo vai ao ar.
  r.git('checkout', '-q', b);
  assert.deepEqual(r.arquivos(c, a), []);
});

test('entrega por merge conta uma vez, e o que morreu dentro do ramo nao conta', () => {
  const r = repositorio();
  const a = r.commit({ 'f1/index.ts': '1' });
  r.git('checkout', '-q', '-b', 'ramo');
  r.commit({ 'f1/index.ts': '2', 'rascunho/index.ts': '1' });
  r.commit({ 'rascunho/index.ts': null });
  r.git('checkout', '-q', 'main');
  r.commit({ 'f3/index.ts': '1' });
  r.git('merge', '-q', '--no-ff', '-m', 'm', 'ramo');
  assert.deepEqual(r.arquivos(a, a), ['f1/index.ts', 'f3/index.ts']);
});

test('arquivo renomeado conta com os dois nomes', () => {
  const r = repositorio();
  const a = r.commit({ '_shared/velho.ts': 'conteudo igual' });
  r.commit({ '_shared/velho.ts': null, '_shared/novo.ts': 'conteudo igual' });
  assert.deepEqual(r.arquivos(a, ''), ['_shared/novo.ts', '_shared/velho.ts']);
});

test('nome com acento sai inteiro, sem aspas do git', () => {
  const r = repositorio();
  const a = r.commit({ 'f1/index.ts': '1' });
  r.commit({ 'f1/saudação.ts': '1' });
  assert.deepEqual(r.arquivos(a, ''), ['f1/saudação.ts']);
});

test('sem ponto de partida o comando falha', () => {
  const r = repositorio();
  r.commit({ 'f1/index.ts': '1' });
  assert.throws(() => r.arquivos('', '0'.repeat(40)));
});

// ---- o que os workflows precisam manter -------------------------------------------------------------------
test('quem publica ou remove funcao usa a mesma fila, sem cancelar ninguem', () => {
  for (const nome of ['deploy-edge', 'deploy-edge-functions', 'remover-edge-function']) {
    const y = readFileSync(`.github/workflows/${nome}.yml`, 'utf8');
    assert.match(y, /^concurrency:\n(?: +#.*\n)* {2}group: deploy-edge\n {2}queue: max\n {2}cancel-in-progress: false$/m, nome);
  }
});

test('o envio le a ponta da main, e nao o commit da execucao', () => {
  const y = readFileSync('.github/workflows/deploy-edge.yml', 'utf8').replace(/^\s*#.*$/gm, '');
  assert.match(y, /ref: \$\{\{ inputs\.ref \|\| github\.ref \}\}/);
  assert.doesNotMatch(y, /github\.sha/);
});
