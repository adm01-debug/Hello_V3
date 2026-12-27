import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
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
  assert.deepEqual(escolherBase({ publicado: '', anterior: '', contem: na('D') }), { base: 'HEAD~1' });
});

test('num repositorio de verdade', () => {
  const pasta = mkdtempSync(join(tmpdir(), 'base-'));
  after(() => rmSync(pasta, { recursive: true, force: true }));
  const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t.invalid', ...a], { cwd: pasta, encoding: 'utf8' }).trim();
  git('init', '-q');
  const commit = (m) => { git('commit', '-q', '--allow-empty', '-m', m); return git('rev-parse', 'HEAD'); };
  const [a, b, c] = ['a', 'b', 'c'].map(commit);
  const rodar = (...args) => execFileSync('node', [resolve('scripts/ci/base-da-publicacao.mjs'), ...args], { cwd: pasta, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  assert.equal(rodar(a, b), a);
  git('checkout', '-q', b);
  assert.equal(rodar(c, a), '');
  assert.equal(rodar('', a), a);
});
