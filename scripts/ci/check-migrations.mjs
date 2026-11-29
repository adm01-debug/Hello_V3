#!/usr/bin/env node
/**
 * Guard das migrations de supabase/migrations/ (etapa 289, A-094/A-122).
 *
 * O timestamp que abre o nome do arquivo e a chave de versao no ledger do
 * Supabase CLI. Dois arquivos com o mesmo timestamp fazem o CLI aplicar so um
 * deles e marcar o outro como ja aplicado, sem erro. Timestamp no futuro faz o
 * CLI aplicar fora de ordem. Nome fora do padrao nao e reconhecido de jeito
 * nenhum. Os tres casos passam hoje despercebidos; este guard reprova.
 */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const DIR = 'supabase/migrations';
const PADRAO = /^(\d{14})_[a-z0-9_-]+\.sql$/;

const arquivos = readdirSync(DIR).filter((f) => f.endsWith('.sql')).sort();
const erros = [];
const porTimestamp = new Map();
const agora = new Date();

for (const arquivo of arquivos) {
  const m = PADRAO.exec(arquivo);
  if (!m) {
    erros.push(`nome fora do padrao AAAAMMDDHHMMSS_descricao.sql: ${arquivo}`);
    continue;
  }
  const ts = m[1];
  if (!porTimestamp.has(ts)) porTimestamp.set(ts, []);
  porTimestamp.get(ts).push(arquivo);

  const data = new Date(
    Number(ts.slice(0, 4)),
    Number(ts.slice(4, 6)) - 1,
    Number(ts.slice(6, 8)),
    Number(ts.slice(8, 10)),
    Number(ts.slice(10, 12)),
    Number(ts.slice(12, 14)),
  );
  if (Number.isNaN(data.getTime())) {
    erros.push(`timestamp invalido: ${arquivo}`);
  } else if (data.getTime() > agora.getTime() + 86_400_000) {
    erros.push(`timestamp no futuro (${ts}): ${arquivo}`);
  }
}

for (const [ts, lista] of porTimestamp) {
  if (lista.length > 1) erros.push(`timestamp duplicado ${ts}: ${lista.join(', ')}`);
}

if (erros.length) {
  console.error(`check-migrations: ${erros.length} problema(s) em ${DIR}`);
  for (const e of erros) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`check-migrations OK: ${arquivos.length} migrations, ${porTimestamp.size} timestamps unicos`);
