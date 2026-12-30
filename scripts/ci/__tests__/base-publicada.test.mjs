import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// O deploy-edge.yml tomava como base o ultimo envio com `conclusion: success`, sem olhar
// se ele publicou alguma funcao. A execucao 52769214117 (commit 9afaa1d6a, 30/12 14h23)
// terminou verde com "alvos: <nenhum>": virou base, e as 34 funcoes mergeadas antes dela
// (27/12 #936/#931, 11-12/12) ficaram fora do diff para sempre -- no ar, o codigo de 27/12.
// Estes casos travam a regra: so avanca a conta a execucao que publicou de fato.
const FLUXO = readFileSync('.github/workflows/deploy-edge.yml', 'utf8');

test('a base so pode ser a execucao que publicou alguma funcao', () => {
  assert.ok(FLUXO.includes('select(.conclusion == "success")'), 'precisa filtrar o step de publicar pelo success');
  assert.match(FLUXO, /Publicar pela CLI \(deploy-edge-functions\.yml ja provou que funciona\)/,
    'o filtro tem de ser o step que publica, pelo nome exato');
});

test('quem nao publicou nao fecha a conta: o laco continua procurando', () => {
  assert.match(FLUXO, /publicado=""/, 'comeca vazio e so preenche com quem publicou');
  assert.ok(FLUXO.includes('publicado="$sha"; break'), 'para na primeira que publicou');
});

test('o step de publicar tem id para ser consultado nas execucoes anteriores', () => {
  assert.match(FLUXO, /- name: Publicar pela CLI \(deploy-edge-functions\.yml ja provou que funciona\)\n\s+id: publicar\n/);
});

test('cada execucao antiga e consultada pela API, nao assumida verde', () => {
  assert.ok(FLUXO.includes('/actions/runs/${id}/jobs'), 'consulta os steps de cada execucao');
  assert.match(FLUXO, /status=success&per_page=20/, 'so olha execucoes que terminaram verdes');
});
