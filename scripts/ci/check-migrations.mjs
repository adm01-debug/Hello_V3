#!/usr/bin/env node
// Etapa 289 (A-094, A-122) — guard da fila de migrations.
// O timestamp do nome do arquivo e a chave de versao no ledger `schema_migrations`.
// Dois arquivos com o mesmo timestamp viram a mesma versao: um deles nunca aplica.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const DIR = join(process.cwd(), 'supabase', 'migrations');
// Nomes legitimos: slug livre ou UUID do Supabase (com hifens), sempre em minusculas.
const PADRAO = /^(\d{14})_[a-z0-9][a-z0-9_-]*\.sql$/;
const FOLGA_FUTURO_MS = 24 * 60 * 60 * 1000;

const arquivos = readdirSync(DIR).filter((f) => f.endsWith('.sql'));
const problemas = [];
const porTimestamp = new Map();

for (const nome of arquivos) {
  const m = PADRAO.exec(nome);
  if (!m) {
    problemas.push(`nome fora do padrao (esperado 14 digitos + _ + slug + .sql): ${nome}`);
    continue;
  }
  const ts = m[1];
  if (!porTimestamp.has(ts)) porTimestamp.set(ts, []);
  porTimestamp.get(ts).push(nome);

  const ano = Number(ts.slice(0, 4));
  const mes = Number(ts.slice(4, 6));
  const dia = Number(ts.slice(6, 8));
  const hora = Number(ts.slice(8, 10));
  const min = Number(ts.slice(10, 12));
  const seg = Number(ts.slice(12, 14));
  const quando = Date.UTC(ano, mes - 1, dia, hora, min, seg);
  const data = new Date(quando);
  // Hora >= 24 e convencao aceita neste repo (25 migrations usam 24:00 ate 37:00 para
  // sequenciar dentro do mesmo dia). O aplicador ordena pelo nome, nao pela data.
  const ehConvencaoSequencial = hora >= 24 && min === 0 && seg === 0;
  const dataBase = new Date(Date.UTC(ano, mes - 1, dia));
  const valida =
    ehConvencaoSequencial
      ? dataBase.getUTCFullYear() === ano && dataBase.getUTCMonth() === mes - 1 && dataBase.getUTCDate() === dia
      : data.getUTCFullYear() === ano && data.getUTCMonth() === mes - 1 && data.getUTCDate() === dia &&
        hora < 24 && min < 60 && seg < 60;
  if (!valida) {
    problemas.push(`timestamp invalido (nao e uma data real): ${nome}`);
    continue;
  }
  if (quando > Date.now() + FOLGA_FUTURO_MS) {
    problemas.push(`timestamp no futuro — o CLI aplica fora de ordem: ${nome}`);
  }
}

for (const [ts, lista] of porTimestamp) {
  if (lista.length > 1) {
    problemas.push(`timestamp duplicado ${ts}: ${lista.join(', ')}`);
  }
}

if (problemas.length) {
  console.error(`::error::Guard de migrations: ${problemas.length} problema(s)`);
  for (const p of problemas) console.error(`  - ${p}`);
  process.exit(1);
}

console.log(`Migrations OK: ${arquivos.length} arquivos, sem timestamp duplicado, todos no padrao e sem data futura.`);