#!/usr/bin/env node
/**
 * De que commit em diante as edge functions ainda nao foram ao ar.
 *
 * E o commit do ultimo envio a main que publicou com sucesso, e nao o anterior a este: o GitHub guarda uma execucao em
 * espera por grupo, entao com tres entregas em sequencia a do meio e cancelada, e as funcoes dela nunca subiam. Assim,
 * o que foi cancelado ou falhou entra na execucao seguinte.
 *
 * Uso: node base-da-publicacao.mjs <ultimo-commit-publicado|''> <commit-anterior-ao-envio|''>
 *   Escreve o commit de partida. Nao escreve nada quando um commit mais novo ja foi publicado: publicar este agora
 *   traria a versao velha de volta.
 */
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

/** @returns {{ base: string } | { base: null, motivo: string }} */
export function escolherBase({ publicado, anterior, contem }) {
  // `contem(a, b)`: o commit `b` ja inclui `a`.
  if (publicado && contem(publicado, 'HEAD')) return { base: publicado };
  if (publicado && contem('HEAD', publicado)) return { base: null, motivo: `o commit ${publicado.slice(0, 9)}, mais novo, ja foi publicado` };
  // Primeira publicacao, ou historico reescrito: vale o que este envio mudou.
  if (anterior && contem(anterior, 'HEAD')) return { base: anterior };
  return { base: 'HEAD~1' };
}

function contem(a, b) {
  try {
    execFileSync('git', ['merge-base', '--is-ancestor', a, b], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [publicado, anterior] = process.argv.slice(2);
  const r = escolherBase({ publicado, anterior, contem });
  if (r.base) console.log(r.base);
  else console.error(`nada a publicar: ${r.motivo}`);
}
