#!/usr/bin/env node
// Etapa 290 (A-097) — toda variavel de ambiente lida em runtime tem que estar no .env.example.
// Sem isso, quem recria o ambiente nao sabe o que configurar e a funcionalidade falha em silencio.
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';

const RAIZ = process.cwd();
const EXEMPLO = join(RAIZ, '.env.example');

// Fornecidas pela plataforma ou pelo proprio bundler, nunca vao no .env.example.
const IGNORADAS = new Set(['DEV', 'PROD', 'MODE', 'SSR', 'BASE_URL']);

// Variaveis usadas so em arquivos de teste nao precisam de documentacao.
const EH_TESTE = /(\/__tests__\/|_test\.ts$|\.test\.tsx?$)/;

function caminhar(dir, saida = []) {
  if (!existsSync(dir)) return saida;
  for (const nome of readdirSync(dir)) {
    if (nome === 'node_modules' || nome === 'dist' || nome.startsWith('.')) continue;
    const p = join(dir, nome);
    const st = statSync(p);
    if (st.isDirectory()) caminhar(p, saida);
    else if (['.ts', '.tsx'].includes(extname(nome))) saida.push(p);
  }
  return saida;
}

const encontradas = new Map(); // nome -> Set(arquivo)

const registrar = (nome, arquivo) => {
  if (IGNORADAS.has(nome)) return;
  if (EH_TESTE.test(arquivo.replace(/\\/g, '/'))) return;
  if (!encontradas.has(nome)) encontradas.set(nome, new Set());
  encontradas.get(nome).add(arquivo.replace(RAIZ + '/', ''));
};

for (const arquivo of caminhar(join(RAIZ, 'src'))) {
  const src = readFileSync(arquivo, 'utf8');
  for (const m of src.matchAll(/import\.meta\.env\.([A-Z0-9_]+)/g)) registrar(m[1], arquivo);
}

for (const arquivo of caminhar(join(RAIZ, 'supabase', 'functions'))) {
  const src = readFileSync(arquivo, 'utf8');
  for (const m of src.matchAll(/Deno\.env\.get\(\s*['"]([A-Z0-9_]+)['"]/g)) registrar(m[1], arquivo);
}

const documentadas = new Set();
if (existsSync(EXEMPLO)) {
  for (const linha of readFileSync(EXEMPLO, 'utf8').split('\n')) {
    const t = linha.trim();
    if (!t || t.startsWith('#')) continue;
    const nome = t.split('=')[0].trim();
    if (nome) documentadas.add(nome);
  }
}

const faltando = [...encontradas.keys()].filter((n) => !documentadas.has(n)).sort();

if (faltando.length) {
  console.error(`::error::Guard de variaveis de ambiente: ${faltando.length} variavel(is) lida(s) no codigo e ausente(s) do .env.example`);
  for (const nome of faltando) {
    console.error(`  - ${nome}  (lida em ${[...encontradas.get(nome)].slice(0, 2).join(', ')})`);
  }
  console.error('Documente o nome, onde e usada e o que quebra sem ela — nunca o valor.');
  process.exit(1);
}

console.log(`Variaveis de ambiente OK: ${encontradas.size} lidas em runtime, todas no .env.example.`);