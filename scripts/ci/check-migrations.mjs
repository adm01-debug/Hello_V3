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
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = 'supabase/migrations';
const PADRAO = /^(\d{14})_[a-z0-9_-]+\.sql$/;

const arquivos = readdirSync(DIR).filter((f) => f.endsWith('.sql')).sort();
const erros = [];
const FORA = 'docs/banco/aplicadas-sem-arquivo';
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

  const ano = Number(ts.slice(0, 4));
  const mes = Number(ts.slice(4, 6));
  const dia = Number(ts.slice(6, 8));
  const hora = Number(ts.slice(8, 10));
  const min = Number(ts.slice(10, 12));
  const seg = Number(ts.slice(12, 14));
  const data = new Date(Date.UTC(ano, mes - 1, dia, hora, min, seg));
  // Hora >= 24 e convencao deste repo (25 migrations usam 24:00 ate 37:00 para
  // sequenciar dentro do mesmo dia); o aplicador ordena pelo nome, nao pela data.
  const ehConvencaoSequencial = hora >= 24 && min === 0 && seg === 0;
  const dataBase = new Date(Date.UTC(ano, mes - 1, dia));
  const dataExiste =
    dataBase.getUTCFullYear() === ano && dataBase.getUTCMonth() === mes - 1 && dataBase.getUTCDate() === dia;
  const relogioValido = ehConvencaoSequencial || (hora < 24 && min < 60 && seg < 60);
  if (!dataExiste || !relogioValido) {
    erros.push(`timestamp invalido (nao e uma data real): ${arquivo}`);
  } else if (data.getTime() > agora.getTime() + 86_400_000) {
    erros.push(`timestamp no futuro — o CLI aplica fora de ordem (${ts}): ${arquivo}`);
  }
}

for (const [ts, lista] of porTimestamp) {
  if (lista.length > 1) erros.push(`timestamp duplicado ${ts}: ${lista.join(', ')}`);
}

// Aplicadas na producao com outro numero. A volta delas para a pasta destrava a integracao do Supabase no GitHub,
// que reaplicaria na producao tudo o que o livro dela nao conhece (motivo em docs/banco/aplicadas-sem-arquivo).
for (const { versao, arquivo, sha256, na_main_como: sucessores } of JSON.parse(readFileSync(join(FORA, 'indice.json'), 'utf8')).aplicadas) {
  if (porTimestamp.has(versao)) {
    erros.push(`${versao} nao pode voltar para ${DIR}: a integracao do Supabase reaplicaria migrations na producao. Veja ${FORA}/README.md`);
  }
  const original = join(FORA, arquivo);
  if (!existsSync(original) || createHash('sha256').update(readFileSync(original)).digest('hex') !== sha256) {
    erros.push(`${original} sumiu ou mudou: precisa ser igual ao que rodou na producao`);
  }
  for (const s of sucessores) if (!arquivos.includes(s)) erros.push(`${s} sumiu de ${DIR}: e ela que recria o efeito da ${versao}`);
}

if (erros.length) {
  console.error(`check-migrations: ${erros.length} problema(s) em ${DIR}`);
  for (const e of erros) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`check-migrations OK: ${arquivos.length} migrations, ${porTimestamp.size} timestamps unicos`);
