#!/usr/bin/env node
/**
 * "Esta migration esta aplicada?" respondido pelo objeto, nao pelo ledger (etapa 135, A-093).
 *
 * O ledger supabase_migrations.schema_migrations so registra o que passou pelo CLI do Supabase.
 * DDL aplicada pelo painel/Lovable nunca entra nele, entao o ledger pode estar incompleto sem
 * que nada pareca errado. Por isso este script confere cada migration do manifesto pelo objeto
 * que ela cria.
 *
 * Modos:
 *   node verificar-schema.mjs                      -> relatorio (sai 1 se houver objeto ausente ou
 *                                                     migration do repo fora do manifesto)
 *   node verificar-schema.mjs --gravar <arq>       -> idem, e grava o resultado em JSON
 *   node verificar-schema.mjs --banco <arq>        -> responde sem rede, a partir do JSON gravado
 *                                                     (usado pelo teste e pelo CI sem token)
 *
 * O banco e consultado pela RPC public.exec_sql (somente-leitura no uso normal). O token vem de
 * SUPABASE_URL + SUPABASE_SECRET_KEY no ambiente; sem eles, --banco e obrigatorio.
 *
 * Tipos de objeto aceitos no manifesto: funcao, tabela, coluna, trigger, constraint, cron, indice,
 * policy. Tipo fora dessa lista aborta a execucao — nao vira "presente" por omissao.
 */
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const MANIFESTO = 'supabase/migrations/manifest.json';
const DIR = 'supabase/migrations';
const RECENTES = 60;

/** As consultas saem do manifesto: tipo -> SQL que devolve 1 linha com `existe` boolean. */
const CONSULTAS = {
  funcao: ({ nome }) =>
    `select exists(select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.proname = ${lit(nome)}) as existe`,
  tabela: ({ nome }) =>
    `select exists(select 1 from information_schema.tables
      where table_schema = 'public' and table_name = ${lit(nome)}) as existe`,
  coluna: ({ tabela, nome }) =>
    `select exists(select 1 from information_schema.columns
      where table_schema = 'public' and table_name = ${lit(tabela)} and column_name = ${lit(nome)}) as existe`,
  trigger: ({ nome }) =>
    `select exists(select 1 from pg_trigger where tgname = ${lit(nome)} and not tgisinternal) as existe`,
  constraint: ({ tabela, nome }) =>
    `select coalesce(
       (select pg_get_constraintdef(oid) from pg_constraint
         where conrelid = ('public.' || ${lit(tabela)})::regclass and conname = ${lit(nome)}),
       '') as definicao`,
  cron: ({ nome }) =>
    `select exists(select 1 from cron.job where jobname = ${lit(nome)}) as existe`,
  indice: ({ nome }) =>
    `select exists(select 1 from pg_indexes
      where schemaname = 'public' and indexname = ${lit(nome)}) as existe`,
  policy: ({ nome, tabela }) =>
    `select exists(select 1 from pg_policies
      where schemaname = 'public' and policyname = ${lit(nome)}
        and (${lit(tabela ?? '')} = '' or tablename = ${lit(tabela ?? '')})) as existe`,
};

function lit(valor) {
  return `'${String(valor).replace(/'/g, "''")}'`;
}

/** Roda uma consulta do manifesto contra o resultado do banco. */
export function avaliar(objeto, resultado) {
  const linha = Array.isArray(resultado) ? resultado[0] : resultado;
  if (!linha) return false;

  if (objeto.tipo === 'constraint') {
    const def = String(linha.definicao ?? '');
    if (!def) return false;
    return (objeto.exigeTexto ?? []).every((trecho) => def.includes(trecho));
  }

  return linha.existe === true;
}

/** Lista as migrations do repositorio cujo timestamp nao esta no manifesto. */
export function migrationsForaDoManifesto(manifesto, arquivos) {
  const cobertos = new Set(
    manifesto.migrations.flatMap((m) => m.arquivo.match(/^(\d{14})/)?.[1] ?? []),
  );
  return arquivos
    .filter((f) => f.endsWith('.sql'))
    .map((f) => f.match(/^(\d{14})/)?.[1])
    .filter((ts) => ts && !cobertos.has(ts))
    .sort();
}

/** Monta o relatorio: por migration, cada objeto presente ou ausente. */
export function montarRelatorio(manifesto, resultados) {
  const migrations = manifesto.migrations.map((m) => {
    const objetos = m.objetos.map((o) => ({
      tipo: o.tipo,
      nome: o.tabela ? `${o.tabela}.${o.nome}` : o.nome,
      presente: avaliar(o, resultados[m.arquivo]?.[`${o.tipo}:${o.tabela ?? ''}:${o.nome}`]),
    }));
    const ausentes = objetos.filter((o) => !o.presente);
    const veredito = objetos.length === 0 ? 'sem-objeto' : ausentes.length ? 'ausente' : 'presente';
    return { arquivo: m.arquivo, veredito, objetos, observacao: m.observacao ?? null };
  });

  const conta = (v) => migrations.filter((m) => m.veredito === v).length;
  return {
    geradoEm: new Date().toISOString(),
    resumo: {
      migrations: migrations.length,
      presentes: conta('presente'),
      ausentes: conta('ausente'),
      semObjeto: conta('sem-objeto'),
    },
    migrations,
  };
}

async function consultarBanco(manifesto, url, chave) {
  const resultados = {};
  for (const m of manifesto.migrations) {
    resultados[m.arquivo] = {};
    for (const o of m.objetos) {
      if (!CONSULTAS[o.tipo]) {
        throw new Error(`tipo desconhecido no manifesto: "${o.tipo}" (${m.arquivo}). Tipos aceitos: ${Object.keys(CONSULTAS).join(', ')}.`);
      }
      const chaveObjeto = `${o.tipo}:${o.tabela ?? ''}:${o.nome}`;
      const resposta = await fetch(`${url}/rest/v1/rpc/exec_sql`, {
        method: 'POST',
        headers: {
          apikey: chave,
          Authorization: `Bearer ${chave}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query: CONSULTAS[o.tipo](o) }),
      });
      if (!resposta.ok) {
        throw new Error(`exec_sql falhou em ${m.arquivo} (${o.nome}): ${resposta.status} ${await resposta.text()}`);
      }
      resultados[m.arquivo][chaveObjeto] = await resposta.json();
    }
  }
  return resultados;
}

async function main() {
  const args = process.argv.slice(2);
  const arg = (nome) => {
    const i = args.indexOf(nome);
    return i >= 0 ? args[i + 1] : null;
  };

  const manifesto = JSON.parse(readFileSync(MANIFESTO, 'utf8'));

  // Só as 60 mais recentes precisam estar cobertas: migration antiga que suma do manifesto
  // nao volta a ser conferida, mas a mais nova sem entrada e buraco na confianca.
  const arquivos = readdirSync(DIR).filter((f) => f.endsWith('.sql')).sort();
  const ultimas60 = arquivos.slice(-RECENTES);
  const foraDoManifesto = migrationsForaDoManifesto(manifesto, ultimas60);

  let relatorio;
  const banco = arg('--banco');
  if (banco) {
    relatorio = JSON.parse(readFileSync(banco, 'utf8'));
  } else {
    const url = process.env.SUPABASE_URL;
    const chave = process.env.SUPABASE_SECRET_KEY;
    if (!url || !chave) {
      console.error('SUPABASE_URL e SUPABASE_SECRET_KEY ausentes: use --banco <arquivo> ou defina as variaveis.');
      process.exit(2);
    }
    relatorio = montarRelatorio(manifesto, await consultarBanco(manifesto, url, chave));
  }

  const gravar = arg('--gravar');
  if (gravar) {
    mkdirSync(dirname(gravar), { recursive: true });
    writeFileSync(gravar, `${JSON.stringify(relatorio, null, 2)}\n`);
  }

  for (const m of relatorio.migrations) {
    console.log(`${m.veredito.padEnd(10)} ${m.arquivo}`);
    if (m.veredito === 'ausente') {
      for (const o of m.objetos.filter((x) => !x.presente)) console.log(`             AUSENTE ${o.tipo} ${o.nome}`);
    }
  }
  console.log(
    `\n${relatorio.resumo.presentes} presente(s), ${relatorio.resumo.ausentes} ausente(s), ` +
      `${relatorio.resumo.semObjeto} sem objeto — de ${relatorio.resumo.migrations} no manifesto.`,
  );

  const falhou = relatorio.resumo.ausentes > 0 || foraDoManifesto.length > 0;
  if (foraDoManifesto.length) {
    console.log(
      `\nSem entrada no manifesto (${foraDoManifesto.length} das ${RECENTES} mais recentes): ` +
        `${foraDoManifesto.join(', ')}` +
        `\nPara cobrir, adicione a migration com o objeto que ela cria em ${MANIFESTO}.`,
    );
  }
  process.exit(falhou ? 1 : 0);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await main();
}
