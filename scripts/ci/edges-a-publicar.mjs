#!/usr/bin/env node
/**
 * Diz quais edge functions precisam ser publicadas, a partir dos arquivos que mudaram.
 *
 * A funcao entra se mudou qualquer arquivo que ela carrega: o index.ts, um vizinho (handler.ts, schema.ts) ou um
 * `_shared` que ela importa, direto ou por outro. Ate 27/12/2026 so o index.ts contava, e mudanca em handler.ts ou
 * em `_shared` ficava na main sem ir ao ar.
 *
 * Funcao que ainda nao esta no ar so entra se mudou arquivo da pasta dela. Mudanca em `_shared` nao coloca no ar
 * o que esta fora de proposito.
 *
 * Uso: git diff --name-only A B | node scripts/ci/edges-a-publicar.mjs --publicadas lista.json
 *   lista.json: saida de `supabase functions list -o json`. Devolve os nomes separados por espaco.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = 'supabase/functions';

/** Caminhos relativos que o arquivo importa: import/export ... from, import "x" e import("x"). */
export function importados(codigo) {
  const semComentario = codigo.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const achados = semComentario.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])(\.{1,2}\/[^'"]+)\1/g);
  return [...achados].map((m) => m[2]);
}

/** Tudo o que a funcao carrega, a partir do index.ts. Import quebrado nao derruba a conta: o arquivo so nao entra. */
export function arquivosDaFuncao(nome, { raiz = RAIZ, ler = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : null) } = {}) {
  const vistos = new Set();
  const fila = [join(raiz, nome, 'index.ts')];
  while (fila.length > 0) {
    const atual = normalize(fila.pop());
    if (vistos.has(atual)) continue;
    const codigo = ler(atual);
    if (codigo === null) continue;
    vistos.add(atual);
    if (/\.(ts|tsx|js|mjs)$/.test(atual)) for (const i of importados(codigo)) fila.push(join(dirname(atual), i));
  }
  return vistos;
}

export const funcoes = (raiz = RAIZ) =>
  readdirSync(raiz, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('_') && existsSync(join(raiz, d.name, 'index.ts')))
    .map((d) => d.name)
    .sort();

export function funcoesAPublicar(mudados, opcoes = {}) {
  const alvo = new Set(mudados.map((m) => normalize(m.trim())).filter((m) => m && m !== '.'));
  const lista = opcoes.funcoes ?? funcoes(opcoes.raiz);
  const noAr = opcoes.publicadas ? new Set(opcoes.publicadas) : null;
  return lista.filter((nome) => {
    const mudou = [...arquivosDaFuncao(nome, opcoes)].filter((a) => alvo.has(a));
    const daPasta = mudou.some((a) => a.startsWith(`${opcoes.raiz ?? RAIZ}/${nome}/`));
    return daPasta || (mudou.length > 0 && (noAr === null || noAr.has(nome)));
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--publicadas');
  if (i < 0) {
    console.error('::error::falta --publicadas <lista.json>');
    process.exit(2);
  }
  const publicadas = JSON.parse(readFileSync(process.argv[i + 1], 'utf8')).map((f) => f.slug);
  if (publicadas.length === 0) {
    console.error('::error::lista de funcoes publicadas veio vazia');
    process.exit(2);
  }
  process.stdout.write(`${funcoesAPublicar(readFileSync(0, 'utf8').split('\n'), { publicadas }).join(' ')}\n`);
}
