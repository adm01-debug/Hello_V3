import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { arquivosDaFuncao, funcoes, funcoesAPublicar, importados } from '../edges-a-publicar.mjs';

const arvore = {
  'supabase/functions/a/index.ts': "import { handler } from './handler.ts';\nDeno.serve(handler);",
  'supabase/functions/a/handler.ts': "import { x } from \"../_shared/x.ts\";\nconst y = await import('../_shared/tarde.ts');\nimport { createClient } from 'https://esm.sh/x';",
  'supabase/functions/_shared/x.ts': "export { z } from './z.ts';",
  'supabase/functions/_shared/z.ts': "import './x.ts';",
  'supabase/functions/_shared/tarde.ts': '',
  'supabase/functions/b/index.ts': "// import { x } from '../_shared/x.ts';\nDeno.serve(() => new Response());",
};
const opcoes = { funcoes: ['a', 'b'], ler: (p) => arvore[p] ?? null };
const publicar = (...m) => funcoesAPublicar(m, opcoes);

test('mudar o index, o handler ou um _shared, direto ou por outro, publica a funcao', () => {
  for (const f of ['a/index.ts', 'a/handler.ts', '_shared/x.ts', '_shared/z.ts', '_shared/tarde.ts']) {
    assert.deepEqual(publicar(`supabase/functions/${f}`), ['a'], f);
  }
  assert.deepEqual(publicar('supabase/functions/b/index.ts', 'supabase/functions/_shared/z.ts'), ['a', 'b']);
});

test('funcao fora do ar: _shared nao a publica de carona, a propria pasta sim', () => {
  const fora = (m) => funcoesAPublicar([m], { ...opcoes, publicadas: ['b'] });
  assert.deepEqual(fora('supabase/functions/_shared/x.ts'), []);
  assert.deepEqual(fora('supabase/functions/a/handler.ts'), ['a']);
});

test('teste, texto e _shared que ninguem carrega nao publicam nada', () => {
  assert.deepEqual(publicar('supabase/functions/a/__tests__/h.test.ts', 'supabase/functions/_shared/sozinho.ts', 'src/a.ts', ''), []);
});

test('importados: estatico, dinamico, reexportado e so efeito; ignora comentario e pacote de fora', () => {
  assert.deepEqual(importados("import a from './a.ts'; export * from \"./b.ts\"; import './c.ts'; import('../d.ts'); /* from './e.ts' */ import x from 'npm:x';\n// from './f.ts'"),
    ['./a.ts', './b.ts', './c.ts', '../d.ts']);
});

test('no repositorio: toda funcao se carrega, e as de handler.ts o incluem', () => {
  const nomes = funcoes();
  assert.ok(nomes.length > 90);
  for (const nome of nomes) {
    const arquivos = arquivosDaFuncao(nome);
    assert.ok(arquivos.has(`supabase/functions/${nome}/index.ts`), nome);
    for (const a of arquivos) assert.ok(!/__tests__|\.test\.ts$/.test(a), `${nome} carrega teste: ${a}`);
  }
  assert.ok(arquivosDaFuncao('analyze-sentiment').has('supabase/functions/analyze-sentiment/handler.ts'));
  assert.deepEqual(funcoesAPublicar(['supabase/functions/analyze-sentiment/handler.ts']), ['analyze-sentiment']);
});

test('o deploy automatico usa este script', () => {
  const fluxo = readFileSync('.github/workflows/deploy-edge.yml', 'utf8');
  assert.ok(fluxo.includes('node scripts/ci/edges-a-publicar.mjs --publicadas'));
});
