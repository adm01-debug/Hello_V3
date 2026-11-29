#!/usr/bin/env node
/**
 * Guard do `.env.example` (etapa 290 do plano de QA).
 *
 * Compara o arquivo com o codigo nos DOIS sentidos:
 *  - variavel lida no codigo e ausente no `.env.example`  -> reprova;
 *  - variavel no `.env.example` que ninguem le           -> reprova.
 *
 * Fontes de leitura reconhecidas:
 *  - `import.meta.env.NOME`                       (front, Vite)
 *  - `Deno.env.get('NOME')` / `Deno.env.get("NOME")`     (edge functions)
 *  - `process.env.NOME`                           (scripts)
 *
 * Ignoradas por serem do runtime, nao do produto: `import.meta.env.DEV`/`PROD`,
 * `NODE_ENV`, `TEST`, `CONTEXT`, `TEAMCITY_VERSION`, `WORKERS_CI`. Nomes com
 * prefixo `TESTE_` sao artefatos de teste e tambem ficam de fora.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname, sep } from 'node:path';

const RAIZ = process.cwd();
const ARQUIVO = join(RAIZ, '.env.example');
const PASTAS = ['src', 'supabase', 'scripts'];

const IGNORADAS = new Set([
  'DEV', 'PROD', 'SSR', 'BASE_URL', 'MODE', 'NODE_ENV',
  'TEST', 'CONTEXT', 'CI', 'TEAMCITY_VERSION', 'WORKERS_CI', 'HOME',
  'PATH', 'SUPABASE_FUNCTION', 'DENO_REGION',
]);

// Nome de variavel tem que ser MAIUSCULO: `process.env.A === '1'` em script de
// cenario usa A/B/C como exemplo e nao e variavel de ambiente do produto.
const PADROES = [
  /import\.meta\.env\.([A-Z_][A-Z0-9_]{2,})/g,
  /Deno\.env\.get\(\s*['"`]([A-Z][A-Z0-9_]+)['"`]/g,
  /process\.env\.([A-Z_][A-Z0-9_]{2,})/g,
];

/**
 * `verifyHmac(req, corpo, 'SEGREDO', ...)` le o segredo pelo NOME como
 * argumento, entao o regex acima nao o enxerga: sem isto o `.env.example`
 * pode documentar um segredo de webhook que ninguem le e o guard nao percebe.
 */
const PADRAO_SEGREDO_POR_ARGUMENTO = /verifyHmac\([^)]*['"`]([A-Z][A-Z0-9_]+_(?:SECRET|TOKEN|KEY))['"`]/g;

const EXT = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.sh']);

/**
 * Ambientes de TESTE sinteticos: montam `env` falso para exercitar o gerador de
 * contexto e as mensagens de configuracao, com nomes inventados (VITE_A,
 * SCRIPT_ONLY, SRK...). Nao sao ambiente de runtime do produto.
 */
const AMBIENTE_SINTETICO = [
  'scripts/ai-context/cenarios.mjs',
  'scripts/ai-context/gerar.unit.mjs',
  'scripts/ci/check-env-example.mjs',
];

function* arquivos(dir) {
  for (const nome of readdirSync(dir)) {
    if (nome === 'node_modules' || nome === 'dist' || nome === '.git') continue;
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) yield* arquivos(caminho);
    else yield caminho;
  }
}

const usadas = new Map();
for (const pasta of PASTAS) {
  let existe = true;
  try { statSync(join(RAIZ, pasta)); } catch { existe = false; }
  if (!existe) continue;
  for (const caminho of arquivos(join(RAIZ, pasta))) {
    if (!EXT.has(extname(caminho))) continue;
    const texto = readFileSync(caminho, 'utf8');
    const rel = caminho.slice(RAIZ.length + sep.length).replace(/\\/g, '/');
    if (AMBIENTE_SINTETICO.includes(rel)) continue;
    for (const padrao of [...PADROES, PADRAO_SEGREDO_POR_ARGUMENTO]) {
      padrao.lastIndex = 0;
      let m;
      while ((m = padrao.exec(texto)) !== null) {
        const nome = m[1];
        if (IGNORADAS.has(nome) || nome.startsWith('TESTE_')) continue;
        // `process.env[nome]` e afins nao casam com os padroes acima, so acesso literal.
        if (!usadas.has(nome)) usadas.set(nome, new Set());
        usadas.get(nome).add(rel);
      }
    }
  }
}

const documentadas = new Set();
for (const linha of readFileSync(ARQUIVO, 'utf8').split(/\r?\n/)) {
  if (linha.trim().startsWith('#')) continue;
  const m = /^([A-Za-z_][A-Za-z0-9_]*)=/.exec(linha.trim());
  if (m) documentadas.add(m[1]);
}

const faltando = [...usadas.keys()].filter((n) => !documentadas.has(n)).sort();
const sobrando = [...documentadas].filter((n) => !usadas.has(n)).sort();

if (faltando.length) {
  console.error(`Variaveis lidas no codigo e NAO documentadas no .env.example (${faltando.length}):`);
  for (const n of faltando) console.error(`  - ${n}  (em ${[...usadas.get(n)].slice(0, 3).join(', ')})`);
}
if (sobrando.length) {
  console.error(`Variaveis documentadas no .env.example que nenhum codigo le (${sobrando.length}):`);
  for (const n of sobrando) console.error(`  - ${n}`);
}
if (faltando.length || sobrando.length) process.exit(1);

console.log(`check-env-example OK: ${usadas.size} variaveis usadas, todas documentadas; ${documentadas.size} documentadas, todas usadas.`);
