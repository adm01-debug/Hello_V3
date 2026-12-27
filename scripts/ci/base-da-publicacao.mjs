#!/usr/bin/env node
/**
 * Quais arquivos de edge function mudaram na main desde a ultima publicacao que deu certo.
 *
 * Parte do commit do ultimo envio que publicou com sucesso, e nao do anterior a este: o que falhou ou foi cancelado
 * entra na execucao seguinte.
 *
 * Conta todo arquivo tocado no caminho, e nao a diferenca entre as duas pontas. Se B publicou f1 e falhou em f2, e C
 * desfez f1, as pontas dizem que f1 nao mudou, mas no ar esta a f1 de B: ela precisa subir de novo.
 *
 * Uso: node base-da-publicacao.mjs <ultimo-commit-publicado|''> <commit-anterior-ao-envio|''>
 *   Escreve os arquivos, um por linha. Nao escreve nada quando um commit mais novo ja foi publicado. Sem ponto de
 *   partida confiavel, falha: melhor parar do que deixar funcao para tras em silencio.
 */
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const RAIZ = 'supabase/functions';

/** @returns {{ base: string } | { base: null, motivo: string, falha: boolean }} */
export function escolherBase({ publicado, anterior, contem }) {
  // `contem(a, b)`: o commit `b` ja inclui `a`.
  if (publicado && contem(publicado, 'HEAD')) return { base: publicado };
  if (publicado && contem('HEAD', publicado)) {
    return { base: null, falha: false, motivo: `o commit ${publicado.slice(0, 9)}, mais novo, ja foi publicado` };
  }
  // Primeira publicacao, ou historico reescrito: vale o que este envio mudou.
  if (anterior && contem(anterior, 'HEAD')) return { base: anterior };
  return { base: null, falha: true, motivo: 'nao ha de onde comecar a conta; publique pelo disparo manual, com o nome das funcoes' };
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

function contem(a, b) {
  try {
    execFileSync('git', ['merge-base', '--is-ancestor', a, b], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

/** So o caminho da main: o que nasceu e morreu dentro de um ramo nunca foi publicado. Renomear conta os dois nomes. */
export function arquivosDesde(base) {
  const saida = git('-c', 'core.quotePath=false', 'log', '--first-parent', '--diff-merges=first-parent', '--no-renames', '--format=', '--name-only', `${base}..HEAD`, '--', RAIZ);
  return [...new Set(saida.split('\n').filter(Boolean))].sort();
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [publicado, anterior] = process.argv.slice(2);
  const r = escolherBase({ publicado, anterior, contem });
  if (r.base) {
    console.error(`comparando desde ${r.base}`);
    for (const a of arquivosDesde(r.base)) console.log(a);
  } else {
    console.error(r.falha ? `::error::${r.motivo}` : `nada a publicar: ${r.motivo}`);
    if (r.falha) process.exitCode = 1;
  }
}
