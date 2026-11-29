#!/usr/bin/env node
/**
 * Etapa 277 — formato unico de data, hora e numero.
 *
 * `toLocaleDateString()`/`toLocaleTimeString()`/`toLocaleString()` sem o
 * primeiro argumento usam o idioma da MAQUINA do usuario: num navegador em
 * ingles a data aparece 11/29/2026 em vez de 29/11/2026. O repo ja usa a forma
 * explicita (`toLocaleTimeString('pt-BR', {...})`). Este guard recusa a forma
 * sem locale em qualquer arquivo que va para a tela.
 *
 * Isento: arquivos de teste.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ = 'src';
const SEM_LOCALE = /\btoLocale(?:Date|Time)?String\(\s*\)/g;

function varrer(dir, acc = []) {
  for (const nome of readdirSync(dir)) {
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) {
      if (nome === '__tests__' || nome === 'node_modules') continue;
      varrer(p, acc);
    } else if (/\.tsx?$/.test(nome) && !/\.test\.tsx?$/.test(nome)) {
      acc.push(p);
    }
  }
  return acc;
}

const faltas = [];
for (const arquivo of varrer(RAIZ)) {
  readFileSync(arquivo, 'utf8')
    .split('\n')
    .forEach((linha, i) => {
      if (linha.trimStart().startsWith('*') || linha.trimStart().startsWith('//')) return;
      const achados = linha.match(SEM_LOCALE);
      if (achados) faltas.push(`${arquivo}:${i + 1}  ${achados[0]}`);
    });
}

if (faltas.length > 0) {
  console.error('toLocale*String() sem locale — usa o idioma da maquina do usuario:');
  for (const f of faltas) console.error('  ' + f);
  console.error("\nPasse o locale: toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })");
  process.exit(1);
}
console.log('Formatacao: nenhum toLocale*String() sem locale.');