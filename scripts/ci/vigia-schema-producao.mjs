#!/usr/bin/env node
/**
 * Objeto que vive em producao e nenhuma migration do repositorio cria (etapa 283, A-003).
 *
 * A varredura de 09/12/2026 achou exatamente um caso assim: a constraint
 * hold_events_exige_chamada estava validada no banco de producao e nenhum arquivo de
 * supabase/migrations a criava. Um banco novo nascia sem a guarda, e um restore quebraria o
 * defeito A-003 em silencio -- sem nenhum teste vermelho, porque todo teste aplica o repositorio
 * num Postgres limpo e nunca olha a producao de volta.
 *
 * Este script faz o caminho inverso: lista tabela, funcao, policy, trigger e CHECK de producao e
 * confere cada nome contra o texto de TODAS as migrations. Nome que nao aparece em nenhuma =
 * objeto sem DDL no repositorio.
 *
 * CHECK inline nao tem nome no arquivo (o Postgres gera <tabela>_<coluna>_check), entao ele so
 * conta como orfao quando o CREATE TABLE da propria tabela nao declara nenhum CHECK -- sem essa
 * regra, os 65 CHECKs inline do repo apareceriam como falsos orfaos.
 *
 * Limite conhecido: a prova e textual. Nome citado num comentario ou num select sem DDL conta
 * como coberto. Isso erra para o lado de nao acusar; o caso que este vigia existe para pegar
 * (objeto que ninguem menciona) continua sendo pego.
 *
 * Modos:
 *   node vigia-schema-producao.mjs                  -> consulta SUPABASE_DB_URL (psql)
 *   node vigia-schema-producao.mjs --objetos <arq>  -> sem rede; le linhas tipo|nome|tabela
 *   node vigia-schema-producao.mjs --sql            -> imprime a consulta de objetos (uso manual)
 *   node vigia-schema-producao.mjs --json <arq>     -> grava os orfaos encontrados em JSON
 *
 * Saida: 0 limpo, 1 orfao encontrado, 2 uso/ambiente invalido, 3 falha ao consultar o banco.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const DIR = 'supabase/migrations';

/** Objetos de producao que precisam de DDL no repositorio. Extensao fica de fora. */
const CONSULTA = `
select 'tabela' as tipo, c.relname as nome, '' as tabela
  from pg_class c
 where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
   and not exists (select 1 from pg_depend d where d.objid = c.oid and d.deptype = 'e')
union all
select 'funcao', n.nspname || '.' || p.proname, ''
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname in ('public', 'helpers')
   and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
union all
select 'policy', pol.polname, c.relname
  from pg_policy pol join pg_class c on c.oid = pol.polrelid
 where c.relnamespace = 'public'::regnamespace
union all
select 'trigger', t.tgname, c.relname
  from pg_trigger t join pg_class c on c.oid = t.tgrelid
 where c.relnamespace = 'public'::regnamespace and not t.tgisinternal
   and not exists (select 1 from pg_depend d where d.objid = t.oid and d.deptype = 'e')
union all
select 'check', con.conname, c.relname
  from pg_constraint con join pg_class c on c.oid = con.conrelid
 where con.contype = 'c' and c.relnamespace = 'public'::regnamespace
 order by 1, 2
`.trim();

/** Texto de todas as migrations, em minusculas, numa string so. */
export function lerMigrations(dir = DIR) {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((f) => readFileSync(`${dir}/${f}`, 'utf8'))
    .join('\n')
    .toLowerCase();
}

/** CREATE TABLE -> corpo completo entre parenteses (nivel de parenteses, nao regex). */
export function blocosDeTabela(texto) {
  const mapa = new Map();
  const re = /create\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\s*\.\s*)?"?([a-z0-9_]+)"?\s*\(/g;
  let m;
  while ((m = re.exec(texto)) !== null) {
    let i = m.index + m[0].length - 1;
    let nivel = 0;
    for (; i < texto.length; i += 1) {
      const c = texto[i];
      if (c === '(') nivel += 1;
      else if (c === ')') {
        nivel -= 1;
        if (nivel === 0) break;
      }
    }
    const tabela = m[1];
    mapa.set(tabela, `${mapa.get(tabela) ?? ''}\n${texto.slice(m.index, i + 1)}`);
  }
  return mapa;
}

/**
 * Objetos cujo nome nao aparece em nenhuma migration -- ou, no caso de CHECK, cuja tabela nao
 * declara CHECK nenhum no CREATE TABLE.
 */
export function encontrarOrfaos(objetos, texto) {
  texto = String(texto).toLowerCase();
  const nomes = new Set(texto.match(/[a-z0-9_]+/g) ?? []);
  const blocos = blocosDeTabela(texto);
  const orfaos = [];

  // Policy nomeada em portugues vem entre aspas -- "Admin le execucoes de retencao" nao e um
  // token, entao esses nomes so podem ser provados por busca textual.
  const citado = (nome) => (/^[a-z0-9_.]+$/.test(nome) ? nomes.has(nome) : texto.includes(nome));

  for (const objeto of objetos) {
    const nome = String(objeto.nome ?? '').toLowerCase();
    if (!nome) continue;
    const tabela = String(objeto.tabela ?? '').toLowerCase();

    if (objeto.tipo === 'check') {
      if (citado(nome)) continue;
      const bloco = blocos.get(tabela);
      // `check\s*\(` e nao a palavra solta: tabela com nome terminado em _check nao e guarda.
      if (bloco && /\bcheck\s*\(/.test(bloco)) continue;
      orfaos.push({
        ...objeto,
        motivo: bloco
          ? 'CREATE TABLE da tabela nao declara CHECK e a constraint nao aparece em nenhuma migration'
          : 'a tabela e a constraint nao aparecem em nenhuma migration',
      });
      continue;
    }

    const alvo = nome.includes('.') ? nome.split('.').pop() : nome;
    if (citado(alvo)) continue;
    orfaos.push({ ...objeto, motivo: 'o nome nao aparece em nenhuma migration' });
  }

  return orfaos;
}

function linhasParaObjetos(saida) {
  return saida
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [tipo, nome, tabela] = l.split('|');
      return { tipo, nome, tabela: tabela || null };
    });
}

function main() {
  const args = process.argv.slice(2);
  const arg = (nome) => {
    const i = args.indexOf(nome);
    return i >= 0 ? args[i + 1] : null;
  };

  if (args.includes('--sql')) {
    console.log(CONSULTA);
    return;
  }

  const texto = lerMigrations();

  let objetos;
  const arquivoObjetos = arg('--objetos');
  if (arquivoObjetos) {
    objetos = linhasParaObjetos(readFileSync(arquivoObjetos, 'utf8'));
  } else {
    const dsn = process.env.SUPABASE_DB_URL;
    if (!dsn) {
      console.error('SUPABASE_DB_URL ausente: defina a variavel ou use --objetos <arquivo>.');
      process.exit(2);
    }
    let saida;
    try {
      saida = execFileSync('psql', [dsn, '-tA', '-F', '|', '-v', 'ON_ERROR_STOP=1', '-c', CONSULTA], {
        encoding: 'utf8',
        maxBuffer: 32 * 1024 * 1024,
      });
    } catch (erro) {
      console.error(`falha ao consultar o banco: ${erro.stderr ?? erro.message}`);
      process.exit(3);
    }
    objetos = linhasParaObjetos(saida);
  }

  const orfaos = encontrarOrfaos(objetos, texto);
  console.log(`objetos em producao: ${objetos.length} | sem DDL no repositorio: ${orfaos.length}`);
  for (const o of orfaos) {
    console.log(`ORFAO ${o.tipo} ${o.tabela ? `${o.tabela}.` : ''}${o.nome} — ${o.motivo}`);
  }

  const json = arg('--json');
  if (json) {
    writeFileSync(
      json,
      `${JSON.stringify({ geradoEm: new Date().toISOString(), total: objetos.length, orfaos }, null, 2)}\n`,
    );
  }

  process.exit(orfaos.length ? 1 : 0);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}