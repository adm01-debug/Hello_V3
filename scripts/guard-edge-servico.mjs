#!/usr/bin/env node
/**
 * Guard (E196): toda edge com service_role precisa dizer QUEM a chama.
 *
 * Contexto: 43 das 154 edges usam a `SUPABASE_SERVICE_ROLE_KEY`, que atravessa a
 * RLS. Dessas, 9 nao chamam `getUser()`/`requireUser()`/`requireRole()`/
 * `requireOwnerOrRole()`/`requireCronToken()` — e varias delas estao certas assim
 * (cron, webhook assinado, login). O problema nao e a excecao existir: e ela
 * nascer de esquecimento. Sem a marca, "nao checa nada" e "nao checa porque e
 * publica" ficam iguais no codigo, e a proxima edge copia a errada.
 *
 * Regra: `index.ts` que le `SERVICE_ROLE_KEY` e nao tem checagem de identidade
 * precisa de UMA das defesas, escrita no arquivo:
 *   - `edge-public-ok`                     rota publica por desenho (status, webhook, login)
 *   - `tokenCronValido(` / `requireCronToken(` / `x-cron-secret`  segredo de cron conferido
 *   - `verifyHmac(` / `verifySignature(`     assinatura de webhook conferida
 *   - `checkRateLimitDB(` com freio proprio E comentario dizendo por que publico
 * Sem nenhuma: achado. Dispensa pontual na propria linha ou nas duas acima.
 *
 * Uso:
 *   node scripts/guard-edge-servico.mjs          # relatorio
 *   node scripts/guard-edge-servico.mjs --check  # exit 1 se houver achado
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const RAIZ = "supabase/functions";
const CHECK = process.argv.includes("--check");

// E061: desde a #<chaves> a leitura passa por _shared/chaves.ts (`chaveServico()`),
// que cai na SUPABASE_SERVICE_ROLE_KEY. Sem esta forma, toda edge migrada sairia do
// escopo do guarda em silencio e a checagem de identidade deixaria de ser exigida.
const USA_SERVICO = /SERVICE_ROLE_KEY|chaveServico\s*\(/;
// Vale a chamada direta (`requireUser(req)`) e o simbolo importado/reescrito
// (`deps.autenticar = requireUser` em `ouvir-gravacao`): quem importa a checagem
// da fonte unica ja a aplicou, mesmo que a chamada fique atras de uma dependencia
// injetada para o teste trocar.
const CHECA_IDENTIDADE =
  /getUser\s*\(|(?:requireUser|requireRole|requireOwnerOrRole|requireCronToken)\b/;
// Defesa que mora fora do `index.ts` e nao cabe como marca no arquivo: a copia
// vendor de `promo-tarefas` nao se edita aqui (check-promo-tarefas.mjs recusa).
// Cada caso diz ONDE esta a checagem, para o achado continuar rastreavel.
const DISPENSAS = new Map([
  [
    "eventos-despachante",
    "segredo de cron conferido em _shared/promo-tarefas/eventos.ts: header x-cron-secret contra a env e contra public.eventos_cron_valido()",
  ],
]);
const DEFESAS = [
  ["edge-public-ok", /edge-public-ok/],
  ["segredo de cron", /tokenCronValido\s*\(|requireCronToken\s*\(|x-cron-secret/i],
  ["assinatura de webhook", /verifyHmac\s*\(|verifySignature\s*\(/],
  ["freio de pedidos", /checkRateLimitDB\s*\(/],
];

function funcoes(dir, out = []) {
  for (const nome of readdirSync(dir)) {
    if (nome === "_shared" || nome === "__tests__") continue;
    const completo = join(dir, nome);
    if (!statSync(completo).isDirectory()) continue;
    const alvo = join(completo, "index.ts");
    try {
      statSync(alvo);
      out.push({ nome, arquivo: alvo, codigo: readFileSync(alvo, "utf8") });
    } catch {
      // funcao sem index.ts: nao e edge servida
    }
  }
  return out;
}

const achados = [];
for (const { nome, arquivo, codigo } of funcoes(RAIZ)) {
  if (!USA_SERVICO.test(codigo)) continue;
  if (CHECA_IDENTIDADE.test(codigo)) continue;
  const defensa = DEFESAS.find(([, re]) => re.test(codigo));
  if (!defensa && !DISPENSAS.has(nome)) achados.push({ nome, arquivo });
}

if (achados.length === 0) {
  for (const [nome, motivo] of DISPENSAS) console.log(`dispensada "${nome}": ${motivo}`);
  console.log("OK - toda edge com service_role diz quem a chama");
  process.exit(0);
}

for (const { nome, arquivo } of achados) {
  console.error(`${arquivo}: edge "${nome}" usa service_role sem checagem de identidade e sem defesa declarada`);
}
console.error(
  `\n${achados.length} edge(s) sem dizer quem chama. Use getUser()/requireUser()/requireRole()/requireCronToken(),` +
    ` ou declare a defesa: "edge-public-ok", segredo de cron, assinatura de webhook ou freio de pedidos com motivo escrito.`,
);
process.exit(CHECK ? 1 : 0);
