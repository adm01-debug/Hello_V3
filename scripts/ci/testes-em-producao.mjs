#!/usr/bin/env node
/**
 * Roda, em sessao somente leitura, os testes de supabase/tests listados em testes-em-producao.txt.
 *
 * Usado contra a producao (migrations.yml) e, com a mesma lista, contra o banco descartavel (ci.yml): se um
 * teste da lista passar a escrever, reprova na PR, antes de chegar a producao. Todos os testes, inclusive os
 * que escrevem, rodam no descartavel por scripts/ci/run-rls-tests.sh.
 *
 * O banco recusa a escrita (default_transaction_read_only). A leitura do texto cobre o que escaparia disso:
 * conexao paralela, desligar a propria trava, comando do psql e encerrar conexao de outros.
 *
 * Uso: DATABASE_URL=... node scripts/ci/testes-em-producao.mjs
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
export const PASTA = resolve(AQUI, '../../supabase/tests');
export const LISTA = join(AQUI, 'testes-em-producao.txt');

export const lerLista = (texto) => texto.split('\n').map((l) => l.replace(/#.*/, '').trim()).filter(Boolean);

const PROIBIDO = [
  ['escreve em tabela', /\b(insert\s+into|delete\s+from|merge\s+into|truncate\s|update\s+(only\s+)?[\w."%]+\s+(\w+\s+)?set\b|copy\s+[\w."]+.*\bfrom\b)/i],
  ['muda estrutura ou permissao', /\b(create|drop|alter|reindex|vacuum|cluster|refresh)\s+\w|\b(grant|revoke)\s+[\w ,]+\s+on\b/i],
  ['trava tabela', /\block\s+(table\s+)?[\w."]+\s+in\b/i],
  ['abre outra conexao', /\bdblink/i],
  ['desliga a trava de leitura', /\bread\s+write\b|transaction_read_only|\b(reset|discard)\s+all\b/i],
  ['mexe no servidor', /\bpg_(terminate_backend|cancel_backend|reload_conf|stat_reset\w*|stat_statements_reset|promote|switch_wal)\b/i],
  ['comando do psql', /^\s*\\(?!set\b|echo\b|pset\b|if\b|elif\b|else\b|endif\b|gset\b|unset\b|timing\b)/m],
];

/** Motivos para o teste nao rodar na producao. Comentario e texto entre aspas nao contam. */
export function motivosDeRecusa(sql) {
  const codigo = sql
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/--[^\n]*/g, ' ')
    .replace(/'(?:[^']|'')*'/g, "''");
  const semAspas = PROIBIDO.filter(([, padrao]) => padrao.test(codigo)).map(([motivo]) => motivo);
  // Dentro de aspas so importa o que escaparia da trava do banco (comando montado em texto).
  const escapa = PROIBIDO.filter(([m, p]) => /conexao|trava de leitura|servidor/.test(m) && p.test(sql.replace(/--[^\n]*/g, ' ')));
  return [...new Set([...semAspas, ...escapa.map(([m]) => m)])];
}

const LIGAR = "set default_transaction_read_only = on; set lock_timeout = '3s'; set statement_timeout = '60s';";
const CONFERIR = `do $$ begin
  if current_setting('transaction_read_only') <> 'on' then
    raise exception 'sessao aceita escrita: teste interrompido';
  end if;
end $$;`;

function rodar(url, arquivo) {
  const r = spawnSync(
    'psql',
    [url, '-X', '-w', '-v', 'ON_ERROR_STOP=1', '-c', LIGAR, '-c', CONFERIR, '-f', arquivo, '-c', 'rollback', '-c', CONFERIR],
    { encoding: 'utf8', timeout: 180_000 },
  );
  return { ok: r.status === 0, saida: `${r.stdout ?? ''}${r.stderr ?? ''}${r.error ? r.error.message : ''}` };
}

function principal() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('::error::defina DATABASE_URL');
    return 2;
  }
  const nomes = lerLista(readFileSync(LISTA, 'utf8'));
  if (nomes.length === 0) {
    console.error('::error::testes-em-producao.txt vazia');
    return 2;
  }
  let falhas = 0;
  for (const nome of nomes) {
    const arquivo = join(PASTA, nome);
    const motivos = existsSync(arquivo) ? motivosDeRecusa(readFileSync(arquivo, 'utf8')) : ['arquivo nao existe'];
    if (motivos.length > 0) {
      falhas += 1;
      console.error(`::error::${nome} nao pode rodar na producao: ${motivos.join(', ')}. Tire de testes-em-producao.txt.`);
      continue;
    }
    const { ok, saida } = rodar(url, arquivo);
    console.log(`${ok ? 'PASSOU' : 'FALHOU'} ${nome}`);
    if (!ok) {
      falhas += 1;
      const erro = saida.split('\n').find((l) => /ERROR|ERRO:|FATAL/.test(l)) ?? saida.slice(-300);
      console.error(`::error::${nome}: ${erro}`);
    }
  }
  console.log(`testes de leitura: ${nomes.length} | falharam: ${falhas}`);
  return falhas === 0 ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = principal();
