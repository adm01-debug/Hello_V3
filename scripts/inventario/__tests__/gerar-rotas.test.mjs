/**
 * Regressao do gerador de rotas (etapa 292 do plano de QA).
 *
 * O gerador resolvia o componente da rota so pelo padrao `const X = lazy(() => import(...))`.
 * Toda rota cujo `element` vem de um export NOMEADO (`import { CallHistoryAlias } from ...`)
 * era reportada como `rota_sem_arquivo`, e a pagina real entrava em `paginas_orfas` — foi
 * exatamente assim que `SecurityAuditDashboard` ja foi dado como orfa numa versao anterior.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { lerImportNomeado, lerImportDireto, lerRotas, gerarRotas } from '../gerar-rotas.mjs';

test('import nomeado simples e com apelido viram entrada no mapa', () => {
  const mapa = lerImportNomeado(`
import { CallHistoryAlias } from '@/routes/CallHistoryAlias';
import { Painel as PainelAdmin } from '@/pages/admin/Painel';
import type { X } from './x';
`);
  assert.equal(mapa.CallHistoryAlias, '@/routes/CallHistoryAlias');
  assert.equal(mapa.PainelAdmin, '@/pages/admin/Painel');
  assert.equal(mapa.Painel, undefined);
});

test('import default e namespace viram entrada no mapa', () => {
  const mapa = lerImportDireto(`
import Pagina from '@/pages/Pagina';
import * as Tudo from '@/pages/Tudo';
`);
  assert.equal(mapa.Pagina, '@/pages/Pagina');
  assert.equal(mapa.Tudo, '@/pages/Tudo');
});

/** Repo minimo em tmp: uma rota com `lazy`, uma com import nomeado, uma pagina orfa de verdade. */
function repoFalso() {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'rotas-'));
  const escrever = (rel, conteudo) => {
    const abs = path.join(raiz, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, conteudo);
  };
  escrever('src/routes/protectedRoutes.tsx', `
import { CallHistoryAlias } from '@/routes/CallHistoryAlias';
const Lazy = lazy(() => import('@/pages/Lazy'));
export const protectedRoutes = [
  { path: '/lazy', element: Lazy, roles: ['admin'] },
  { path: '/call-history', element: CallHistoryAlias },
];
`);
  escrever('src/routes/publicRoutes.tsx', `
const Login = lazy(() => import('@/pages/Login'));
export const publicRoutes = [{ path: '/', element: Login }];
`);
  escrever('src/routes/CallHistoryAlias.tsx', 'export function CallHistoryAlias() { return null; }');
  escrever('src/pages/Lazy.tsx', 'export default function Lazy() { return null; }');
  escrever('src/pages/Login.tsx', 'export default function Login() { return null; }');
  escrever('src/pages/SemRota.tsx', 'export default function SemRota() { return null; }');
  return raiz;
}

test('rota com componente importado por nome resolve o arquivo', () => {
  const raiz = repoFalso();
  const rotas = lerRotas(raiz);
  assert.equal(rotas.find((r) => r.caminho === '/call-history').arquivo, 'src/routes/CallHistoryAlias.tsx');
  assert.equal(rotas.find((r) => r.caminho === '/lazy').arquivo, 'src/pages/Lazy.tsx');
});

test('so a pagina que nenhuma rota alcanca entra em paginas_orfas', () => {
  const inventario = gerarRotas(repoFalso());
  assert.deepEqual(inventario.paginas_orfas, ['src/pages/SemRota.tsx']);
  assert.equal(inventario.problemas.filter((p) => p.tipo === 'rota_sem_arquivo').length, 0);
});
