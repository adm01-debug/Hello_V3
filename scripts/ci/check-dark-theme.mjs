#!/usr/bin/env node
/**
 * Etapa 275 — o tema escuro nao pode esconder informacao.
 *
 * Uma classe como `text-emerald-600` some no fundo escuro (verde sobre preto).
 * O repo resolve isso com o par `dark:text-emerald-400`. Este guard recusa cor
 * de texto escura (600/700/800) sem par `dark:` na mesma linha.
 *
 * Isento: arquivos de teste (nao renderizam) e hex de cor de marca
 * (Google, QR code), que precisam ser fixos.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ = 'src';
const COR_ESCURA = /\btext-(?:emerald|amber|green|red|yellow|blue|orange|rose|sky|violet|purple|indigo|teal|cyan|lime|pink|fuchsia)-(?:600|700|800)\b/g;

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
  const linhas = readFileSync(arquivo, 'utf8').split('\n');
  linhas.forEach((linha, i) => {
    const cores = linha.match(COR_ESCURA);
    if (!cores) return;
    // Uma classe clara por par dark: na mesma linha ja cobre o caso real do repo.
    const pares = (linha.match(/\bdark:text-[a-z]+-\d{3}\b/g) ?? []).length;
    if (pares >= new Set(cores).size) return;
    faltas.push(`${arquivo}:${i + 1}  ${[...new Set(cores)].join(', ')} sem dark:`);
  });
}

if (faltas.length > 0) {
  console.error('Cor de texto escura sem par no tema escuro:');
  for (const f of faltas) console.error('  ' + f);
  console.error(`\n${faltas.length} linha(s). Use a forma text-<cor>-600 dark:text-<cor>-400.`);
  process.exit(1);
}
console.log('Tema escuro: nenhuma cor de texto escura sem par dark:.');