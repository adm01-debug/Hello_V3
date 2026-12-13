#!/usr/bin/env node
/**
 * Guard da CSP bloqueante de vercel.json (etapa 026).
 *
 * A cadeia de suprimentos do front tem uma origem so: o proprio dominio. O
 * bundle publicado nao carrega script de terceiro (medido com
 * `grep -oh "https://[a-z0-9.-]*" dist/assets/*.js` depois do build: nenhum CDN,
 * nenhuma fonte remota). Por isso `script-src 'self'` e sem `unsafe-inline`.
 *
 * O que este guard impede: alguem reintroduzir `unsafe-inline`/`unsafe-eval` no
 * script-src, tirar a CSP bloqueante, rebaixar para Report-Only ou apagar o
 * report-only que existe junto (ele e o que avisa quando algo quebra em campo,
 * sem derrubar a tela do cliente).
 *
 * Excecoes conscientes, documentadas aqui:
 *  - `style-src 'unsafe-inline'`: o Tailwind e componentes injetam style inline.
 *  - `img-src https:`: logo de cliente vem por URL externa.
 */
import { readFileSync } from 'node:fs';

const erros = [];
let cfg;
try {
  cfg = JSON.parse(readFileSync('vercel.json', 'utf8'));
} catch (e) {
  console.error(`check-csp: vercel.json ilegivel (${e.message})`);
  process.exit(1);
}

const cabecalhos = new Map();
for (const bloco of cfg.headers ?? []) {
  for (const h of bloco.headers ?? []) cabecalhos.set(h.key, h.value);
}

const bloqueante = cabecalhos.get('Content-Security-Policy');
const reportOnly = cabecalhos.get('Content-Security-Policy-Report-Only');

// A CSP bloqueante e a que vale em producao (etapa 026): apagar esse bloco
// devolveria a tela do cliente ao estado sem politica, entao ele e exigido. A
// Report-Only continua ao lado como sensor do que ainda quebraria em campo.
const politica = bloqueante;

if (!bloqueante) {
  erros.push('Content-Security-Policy bloqueante ausente (a producao voltaria sem CSP)');
}
if (!reportOnly) {
  erros.push('Content-Security-Policy-Report-Only ausente (e o sensor de quebra em campo)');
}

function diretiva(politica, nome) {
  const achada = politica
    .split(';')
    .map((d) => d.trim())
    .find((d) => d === nome || d.startsWith(`${nome} `));
  return achada ? achada.slice(nome.length).trim() : null;
}

if (politica) {
  const script = diretiva(politica, 'script-src');
  if (script === null) erros.push("CSP sem script-src (cairia em default-src)");
  else {
    // Em bloqueante, 'unsafe-inline'/'unsafe-eval' no script-src deixaria passar
    // script injetado: e erro. Remoto tambem, porque a cadeia e de origem unica.
    if (/unsafe-inline|unsafe-eval/.test(script))
      erros.push(`script-src com unsafe-inline/unsafe-eval: ${script}`);
    if (!/(^|\s)'self'(\s|$)/.test(script)) erros.push("script-src sem 'self'");
    if (/https?:/.test(script)) erros.push(`script-src aponta para origem remota: ${script}`);
  }
  if (diretiva(politica, 'object-src') !== "'none'") erros.push("object-src diferente de 'none'");
  if (diretiva(politica, 'base-uri') !== "'self'") erros.push("base-uri diferente de 'self'");
  if (diretiva(politica, 'frame-ancestors') !== "'none'") erros.push("frame-ancestors diferente de 'none'");
  if (diretiva(politica, 'default-src') === null) erros.push('CSP sem default-src');
}

for (const chave of [
  'Strict-Transport-Security',
  'X-Content-Type-Options',
  'X-Frame-Options',
  'Referrer-Policy',
  'Permissions-Policy',
]) {
  if (!cabecalhos.has(chave)) erros.push(`cabecalho de seguranca ausente: ${chave}`);
}

if (erros.length) {
  console.error('check-csp: vercel.json reprovado');
  for (const e of erros) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(
  'check-csp OK: CSP bloqueante de origem unica, sem script remoto, com report-only ao lado',
);
