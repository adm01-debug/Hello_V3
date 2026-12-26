#!/usr/bin/env node
/**
 * Guard de contrato de corpo das edge functions.
 *
 * Problema que ele fecha: o formato unico de erro de validacao
 * (422 `{ code: "VALIDATION_ERROR", message: "Validation failed", fields: [...] }`,
 * definido em `supabase/functions/_shared/contract.ts`) so vale para o front se
 * TODA edge que le corpo tiver um schema de contrato de verdade. Sem guard, a
 * proxima edge nasce com `await req.json()` cru e o front volta a receber um
 * formato de erro por endpoint.
 *
 * A primeira versao deste guard se contentava com a EXISTENCIA do arquivo
 * `schema.ts`. Isso passava verde com um `schema.ts` contendo
 * `export const nada = 1` ao lado de um `await req.json()` cru (reproduzido em
 * 25/12/2026). Agora, de uma edge que le o corpo ele exige as tres coisas:
 *
 *   1. um schema Zod de verdade: o modulo do schema importa `zod` e o
 *      identificador exportado nasce de um construtor Zod (`z.object`,
 *      `z.string`, `z.record`, `z.union`, `z.enum`, ...), direto ou por alias /
 *      `.extend()` de outro schema. `z.any()` / `z.unknown()` na raiz NAO conta:
 *      aceita tudo, logo nao e contrato;
 *   2. consumo desse schema pelo codigo da edge: argumento de `validateBody`,
 *      `parseContract` ou `parseNumericSafely`, ou `Schema.safeParse(...)` /
 *      `Schema.parse(...)` (duas edges validam assim e montam a resposta com
 *      `campo()` de `contract.ts` — e consumo real, nao atalho);
 *   3. teste de contrato em `<endpoint>/__tests__/contrato.test.ts`, que e quem
 *      prova o 422/400 no formato unico — o guard so ve estrutura.
 *
 * Sao lidos todos os `.ts` da pasta da edge (fora `schema.ts` e `__tests__/`):
 * `webhook-handler` le o corpo em `handler.ts`, nao em `index.ts`, e ficava
 * invisivel para a versao que olhava so `index.ts`.
 *
 * As duas allowlists abaixo sao divida registrada, nao atalho: `ALLOWLIST` guarda
 * quem le corpo sem schema de contrato; `ALLOWLIST_TESTE` guarda quem ja tem
 * schema mas ainda nao tem teste de contrato. O guard imprime o tamanho das duas,
 * falha se uma edge NOVA aparecer fora delas e falha tambem se uma entrada ficar
 * suja (ja resolvida, ou edge que nem le mais corpo / nem existe mais).
 *
 * Estado medido em 26/12/2026 com `node scripts/ci/check-contratos-edge.mjs --check`:
 * 100 edges com `index.ts`, 61 leem corpo, 61 com schema Zod consumido (32 com
 * teste de contrato, 29 na `ALLOWLIST_TESTE`), 0 sem schema. A `ALLOWLIST` esta
 * VAZIA: as 24 entradas que ela guardava foram migradas para `_shared/contract.ts`.
 *
 * Uso: node scripts/ci/check-contratos-edge.mjs [--check]
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';

const FUNCTIONS_DIR = 'supabase/functions';

/**
 * Divida de SCHEMA: ZERADA em 26/12/2026.
 *
 * As 24 entradas que este mapa guardava — as edges que validavam com o validador
 * declarativo legado (`validate(body, {...})`, de `_shared/validate-schema.ts`),
 * com o schema inline no `index.ts`, mais `auto-scorecard`, que nao tinha schema
 * algum — foram migradas para o contrato unico de `_shared/contract.ts`: cada uma
 * ganhou `<edge>/schema.ts` com schema Zod consumido por `parseContract` e
 * `<edge>/__tests__/contrato.test.ts` provando o 422 `VALIDATION_ERROR` e o 400
 * `INVALID_JSON`.
 *
 * Medido em 26/12/2026: `node scripts/ci/check-contratos-edge.mjs --check` imprime
 * `61 leem corpo | 61 com schema Zod consumido | 0 sem schema (0 na allowlist)` e
 * `deno test -A --no-check --no-lock supabase/functions/` fecha verde.
 *
 * O mapa fica aqui, vazio, de proposito: e onde uma divida nova se registra com o
 * motivo medido, e sem entrada o guard falha para qualquer edge que leia corpo sem
 * schema de contrato.
 */
const ALLOWLIST = new Map([
  // vazio desde 26/12/2026 — nenhuma edge le corpo sem schema de contrato.
]);

/**
 * Divida de TESTE, 29 entradas (33 reconferidas em 26/12/2026 — `chat-widget-session`,
 * `chatbot-respond`, `check-alerts` e `transcribe-recording` sairam na mesma data, ja com
 * `__tests__/contrato.test.ts`): edges que JA tem schema Zod de contrato
 * consumido pelo codigo, mas ainda nao tem `__tests__/contrato.test.ts`. Elas nao
 * voltam para a `ALLOWLIST` (o schema existe e vale), so ficam marcadas aqui ate
 * alguem escrever a matriz de casos. Afrouxar a regra do teste deixaria o buraco
 * aberto para edge nova; a lista mantem a conta a vista.
 */
const ALLOWLIST_TESTE = new Map([
  ['analyze-call', 'AnalyzeCallSchema (./schema.ts) consumido por validateBody() em index.ts:67; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['approve-password-reset', 'ApprovePasswordResetBodySchema (../_shared/numeric-body-schemas.ts) consumido por validateBody() em index.ts:58; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['check-calling-hours', 'CheckCallingHoursBodySchema (../_shared/numeric-body-schemas.ts) consumido por validateBody() em index.ts:34; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['check-dnc', 'CheckDncBodySchema (../_shared/numeric-body-schemas.ts) consumido por validateBody() em index.ts:35; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['compute-account-health', 'AccountIdBodySchema (../_shared/numeric-body-schemas.ts) consumido por validateBody() em index.ts:23; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['compute-adherence', 'ComputeAdherenceBodySchema (../_shared/numeric-body-schemas.ts) consumido por validateBody() em index.ts:35; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['compute-deal-health', 'ComputeDealHealthBodySchema (../_shared/numeric-body-schemas.ts) consumido por validateBody() em index.ts:35; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['data-lake-flush', 'DataLakeFlushBodySchema (../_shared/numeric-body-schemas.ts) consumido por validateBody() em index.ts:63; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['detect-churn-risk', 'AccountIdBodySchema (../_shared/numeric-body-schemas.ts) consumido por validateBody() em index.ts:23; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['elevenlabs-conversation-token', 'ElevenLabsTokenBodySchema (../_shared/numeric-body-schemas.ts) consumido por validateBody() em index.ts:48; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['export-data-lake', 'ExportDataLakeBodySchema (../_shared/numeric-body-schemas.ts) consumido por validateBody() em index.ts:33; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['forecast-deals', 'ForecastDealsBodySchema (../_shared/numeric-body-schemas.ts) consumido por validateBody() em index.ts:34; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['generate-coaching', 'GenerateCoachingBodySchema (../_shared/ai-body-schemas.ts) consumido por validateBody() em index.ts:53; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['generate-coaching-plan', 'GenerateCoachingPlanBodySchema (../_shared/ai-body-schemas.ts) consumido por validateBody() em index.ts:42; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['generate-meeting-summary', 'GenerateMeetingSummaryBodySchema (../_shared/ai-body-schemas.ts) consumido por validateBody() em index.ts:126; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['generate-summary', 'GenerateSummaryBodySchema (../_shared/ai-body-schemas.ts) consumido por validateBody() em index.ts:36; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['ldap-sync', 'LdapSyncBodySchema (../_shared/numeric-body-schemas.ts) consumido por validateBody() em index.ts:189; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['ocr-virtual-fax', 'OcrVirtualFaxBodySchema (../_shared/ai-body-schemas.ts) consumido por validateBody() em index.ts:32; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['score-call', 'ScoreCallBodySchema (../_shared/ai-body-schemas.ts) consumido por validateBody() em index.ts:34; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['send-survey', 'SendSurveyBodySchema (../_shared/ai-body-schemas.ts) consumido por validateBody() em index.ts:15; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['sip-config', 'SipConfigBodySchema (../_shared/numeric-body-schemas.ts) consumido por validateBody() em index.ts:48; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['translate-summary', 'TranslateSummaryBodySchema (../_shared/ai-body-schemas.ts) consumido por validateBody() em index.ts:31; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['translate-utterance', 'TranslateUtteranceBodySchema (../_shared/ai-body-schemas.ts) consumido por validateBody() em index.ts:32; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['verify-voice', 'VerifyVoiceBodySchema (../_shared/ai-body-schemas.ts) consumido por validateBody() em index.ts:41; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['voice-command', 'VoiceCommandBodySchema (../_shared/ai-body-schemas.ts) consumido por validateBody() em index.ts:40; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['voip-failover-notifier', 'VoipFailoverNotifierBodySchema (../_shared/numeric-body-schemas.ts) consumido por validateBody() em index.ts:35; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['voip-trunks-manage', 'VoipTrunksManageBodySchema (../_shared/numeric-body-schemas.ts) consumido por validateBody() em index.ts:50; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['webauthn-authenticate', 'WebauthnAuthBodySchema (../_shared/numeric-body-schemas.ts) consumido por validateBody() em index.ts:34; 422 do formato unico ja vem de _shared/validator.ts:88 — falta a matriz de casos'],
  ['whatsapp-inbound', 'WhatsAppInboundV2Schema consumido por validateBody() em index.ts:37 e WhatsAppInboundV1Schema em index.ts:39 (os dois de ./schema.ts); 422 do formato unico ja vem de _shared/validator.ts:88. Tem contract.test.ts e schema_test.ts na pasta, mas os dois so exercitam o schema (zero assercao de status 422) — falta o teste do handler'],
]);

const args = process.argv.slice(2).filter((a) => a !== '--check');
if (args.length) {
  console.error(`check-contratos-edge: argumento desconhecido: ${args.join(' ')} (use --check)`);
  process.exit(1);
}

// Comentario nao e codigo: `// const body = await req.json()` nao pode marcar a
// edge como leitora de corpo, nem um `*Schema` citado em comentario pode marcar
// como validada.
const semComentarios = (src) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

const PADROES_JSON = /\b(req|request)\s*\.\s*json\s*\(\s*\)/;
const PADROES_TEXT = /\b(req|request)\s*\.\s*text\s*\(\s*\)/;
const PADROES_VALIDADOR = /\b(validateBody|parseContract)\s*\(/;
const VALIDADORES = /\b(validateBody|parseContract|parseNumericSafely)\s*\(([^;]*?)\)/gs;

const leCorpo = (codigo) => {
  if (PADROES_JSON.test(codigo)) return 'req.json()';
  if (PADROES_VALIDADOR.test(codigo)) return 'validateBody/parseContract';
  // `await req.text()` so conta como leitura de corpo quando o texto vira JSON
  // (JSON.parse) ou e repassado a um validador. Webhook que le os bytes crus so
  // para HMAC e depois nao olha o corpo nao entra aqui.
  if (PADROES_TEXT.test(codigo) && /JSON\.parse\s*\(/.test(codigo)) return 'req.text() + JSON.parse';
  return null;
};

/**
 * Arquivos `.ts` da pasta da edge que sao codigo da edge (nao schema, nao teste).
 * Teste solto na pasta (`analyze-call/analyze-call_test.ts`,
 * `score-call/index.test.ts` e mais 12) fica de fora: um `req.json()` dentro de
 * teste nao pode marcar a edge como leitora, nem um `.safeParse()` de teste
 * valer como consumo de schema pelo handler.
 */
const ARQUIVO_DE_TESTE = /(^|[._-])tests?\.ts$|(_test|\.test)\.ts$/;
function fontesDaEdge(dir) {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.ts') && f !== 'schema.ts' && !ARQUIVO_DE_TESTE.test(f))
    .filter((f) => statSync(join(dir, f)).isFile())
    .sort()
    .map((f) => ({ caminho: join(dir, f), codigo: semComentarios(readFileSync(join(dir, f), 'utf8')) }));
}

/** `{ A, B as C }` de cada import -> nome local => especificador do modulo. */
function importacoes(codigo) {
  const mapa = new Map();
  for (const m of codigo.matchAll(/import\s*(?:type\s*)?\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g)) {
    for (const parte of m[1].split(',')) {
      const nome = parte.trim().split(/\s+as\s+/).pop()?.trim();
      if (nome) mapa.set(nome, m[2]);
    }
  }
  return mapa;
}

const relativo = (spec) => spec.startsWith('./') || spec.startsWith('../');
const resolver = (arquivoQueImporta, spec) => join(dirname(arquivoQueImporta), spec);

// Construtores que de fato declaram forma. `any`/`unknown`/`never`/`void` ficam
// de fora de proposito: aceitam qualquer corpo, entao nao sao contrato.
const CONSTRUTORES = new Set([
  'object', 'string', 'number', 'boolean', 'bigint', 'date', 'array', 'tuple',
  'record', 'map', 'set', 'union', 'discriminatedUnion', 'intersection',
  'enum', 'nativeEnum', 'literal', 'coerce', 'lazy', 'preprocess', 'effect', 'custom',
]);
const PERMISSIVOS = new Set(['any', 'unknown', 'never', 'void']);

const cacheModulo = new Map();
function lerModulo(caminho) {
  if (!cacheModulo.has(caminho)) {
    const existe = statSync(caminho, { throwIfNoEntry: false })?.isFile();
    cacheModulo.set(caminho, existe ? semComentarios(readFileSync(caminho, 'utf8')) : null);
  }
  return cacheModulo.get(caminho);
}

/**
 * O identificador exportado por `caminho` nasce de um construtor Zod?
 * Segue alias (`export const A = B`) e derivacao (`B.extend({...})`), inclusive
 * atravessando modulos, com limite de profundidade contra ciclo.
 */
function schemaZodDeVerdade(caminho, ident, profundidade = 0) {
  if (profundidade > 6) return { ok: false, motivo: `cadeia de alias longa demais a partir de ${ident}` };
  const codigo = lerModulo(caminho);
  if (codigo === null) return { ok: false, motivo: `modulo do schema nao encontrado: ${caminho}` };
  if (!/from\s*['"][^'"]*\bzod\b[^'"]*['"]/.test(codigo)) {
    return { ok: false, motivo: `${caminho} nao importa zod` };
  }
  const decl = codigo.match(new RegExp(`export\\s+const\\s+${ident}\\b[^=]*=\\s*([\\s\\S]{0,200})`));
  if (!decl) return { ok: false, motivo: `${caminho} nao exporta const ${ident}` };
  const expr = decl[1].trimStart();

  const zodCtor = expr.match(/^z\s*\.\s*([A-Za-z_$][\w$]*)/);
  if (zodCtor) {
    const ctor = zodCtor[1];
    if (PERMISSIVOS.has(ctor)) {
      return { ok: false, motivo: `${ident} e z.${ctor}() na raiz — aceita qualquer corpo, nao e contrato` };
    }
    if (CONSTRUTORES.has(ctor)) return { ok: true, como: `z.${ctor}() em ${caminho}` };
    return { ok: false, motivo: `${ident} nao nasce de construtor Zod conhecido (z.${ctor})` };
  }

  const base = expr.match(/^([A-Za-z_$][\w$]*)/);
  if (base) {
    const nome = base[1];
    if (nome === ident) return { ok: false, motivo: `${ident} se referencia a si mesmo em ${caminho}` };
    const spec = importacoes(codigo).get(nome);
    if (spec === undefined) return schemaZodDeVerdade(caminho, nome, profundidade + 1);
    if (!relativo(spec)) return { ok: false, motivo: `${ident} deriva de ${nome}, importado de fora do repo (${spec})` };
    return schemaZodDeVerdade(resolver(caminho, spec), nome, profundidade + 1);
  }
  return { ok: false, motivo: `${ident} nao e schema Zod (expressao: ${expr.slice(0, 40)})` };
}

/**
 * Identificadores `*Schema` importados que o codigo da edge realmente usa para
 * validar o corpo. Cobre o repasse por variavel local
 * (`const s = cond ? ASchema : BSchema; parseNumericSafely(s, ...)`), que e como
 * `webhook-handler` escolhe a versao do contrato.
 */
function schemasConsumidos(fontes) {
  const achados = [];
  for (const { caminho, codigo } of fontes) {
    const imports = importacoes(codigo);
    const importadosSchema = [...imports.keys()].filter((n) => /Schema$/.test(n));
    if (importadosSchema.length === 0) continue;

    // `origens`: nome que carrega schema => schemas IMPORTADOS de onde ele veio.
    // Uma variavel local que recebe um schema importado passa a valer, mas quem
    // precisa ser verificado no modulo e sempre o importado de origem.
    const origens = new Map(importadosSchema.map((n) => [n, new Set([n])]));
    for (let passada = 0; passada < 3; passada++) {
      for (const m of codigo.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*([^;]*)/g)) {
        if (origens.has(m[1])) continue;
        const herdadas = new Set();
        for (const [nome, raizes] of origens) {
          if (new RegExp(`\\b${nome}\\b`).test(m[2])) for (const r of raizes) herdadas.add(r);
        }
        if (herdadas.size) origens.set(m[1], herdadas);
      }
    }

    const raizesUsadas = new Set();
    const marcar = (nome) => {
      for (const r of origens.get(nome) ?? []) raizesUsadas.add(r);
    };
    for (const chamada of codigo.matchAll(VALIDADORES)) {
      for (const nome of origens.keys()) if (new RegExp(`\\b${nome}\\b`).test(chamada[2])) marcar(nome);
    }
    for (const nome of origens.keys()) {
      if (new RegExp(`\\b${nome}\\s*\\.\\s*(safeParse|parse)\\s*\\(`).test(codigo)) marcar(nome);
    }

    for (const nome of raizesUsadas) {
      const spec = imports.get(nome);
      if (spec === undefined || !relativo(spec)) continue;
      achados.push({ ident: nome, modulo: resolver(caminho, spec) });
    }
  }
  return achados;
}

const edges = readdirSync(FUNCTIONS_DIR)
  .filter((d) => !d.startsWith('_') && d !== '__tests__')
  .filter((d) => statSync(join(FUNCTIONS_DIR, d)).isDirectory())
  .filter((d) => statSync(join(FUNCTIONS_DIR, d, 'index.ts'), { throwIfNoEntry: false }))
  .sort();

const leitoras = [];
const comSchema = [];   // { nome, como, temTeste }
const semSchema = [];   // { nome, motivo, detalhes }
for (const nome of edges) {
  const dir = join(FUNCTIONS_DIR, nome);
  const fontes = fontesDaEdge(dir);
  const motivo = leCorpo(fontes.map((f) => f.codigo).join('\n'));
  if (!motivo) continue;
  leitoras.push(nome);

  const candidatos = schemasConsumidos(fontes);
  const recusas = [];
  let valido = null;
  for (const { ident, modulo } of candidatos) {
    const veredito = schemaZodDeVerdade(modulo, ident);
    if (veredito.ok) { valido = `${ident} (${veredito.como})`; break; }
    recusas.push(veredito.motivo);
  }

  const temTeste = Boolean(
    statSync(join(dir, '__tests__', 'contrato.test.ts'), { throwIfNoEntry: false }),
  );
  if (valido) comSchema.push({ nome, como: valido, temTeste });
  else {
    const detalhes = candidatos.length === 0
      ? 'nenhum *Schema importado chega a validateBody/parseContract/parseNumericSafely nem a safeParse/parse'
      : recusas.join('; ');
    semSchema.push({ nome, motivo, detalhes });
  }
}

const problemas = [];

// 1. Edge que le corpo sem schema de contrato de verdade.
for (const { nome, motivo, detalhes } of semSchema) {
  if (ALLOWLIST.has(nome)) continue;
  problemas.push(
    `edge le corpo (${motivo}) sem schema de contrato: ${nome}\n` +
      `    ${detalhes}\n` +
      `    crie supabase/functions/${nome}/schema.ts com um schema Zod de verdade e passe-o a parseContract/validateBody/parseNumericSafely (ou .safeParse).\n` +
      `    divida consciente? adicione ${nome} na ALLOWLIST de scripts/ci/check-contratos-edge.mjs com o motivo.`
  );
}

// 2. Edge com schema mas sem teste de contrato.
for (const { nome, como } of comSchema.filter((e) => !e.temTeste)) {
  if (ALLOWLIST_TESTE.has(nome)) continue;
  problemas.push(
    `edge com schema de contrato (${como}) sem teste de contrato: ${nome}\n` +
      `    crie supabase/functions/${nome}/__tests__/contrato.test.ts (modelo: supabase/functions/request-password-reset/__tests__/contrato.test.ts).\n` +
      `    divida consciente? adicione ${nome} na ALLOWLIST_TESTE de scripts/ci/check-contratos-edge.mjs com o motivo.`
  );
}

// 3. Allowlist de schema suja.
const semSchemaNomes = new Set(semSchema.map((e) => e.nome));
for (const [nome, motivo] of ALLOWLIST) {
  if (semSchemaNomes.has(nome)) continue;
  if (!edges.includes(nome)) {
    problemas.push(`allowlist suja: ${nome} nao existe mais em ${FUNCTIONS_DIR}/ — remova a entrada (motivo registrado: ${motivo})`);
    continue;
  }
  if (!leitoras.includes(nome)) {
    problemas.push(`allowlist suja: ${nome} nao le mais o corpo — remova a entrada`);
    continue;
  }
  const como = comSchema.find((e) => e.nome === nome)?.como;
  problemas.push(`allowlist suja: ${nome} ja tem schema de contrato (${como}) — remova a entrada`);
}

// 4. Allowlist de teste suja.
for (const [nome, motivo] of ALLOWLIST_TESTE) {
  if (!edges.includes(nome)) {
    problemas.push(`allowlist de teste suja: ${nome} nao existe mais em ${FUNCTIONS_DIR}/ — remova a entrada (motivo registrado: ${motivo})`);
    continue;
  }
  if (!leitoras.includes(nome)) {
    problemas.push(`allowlist de teste suja: ${nome} nao le mais o corpo — remova a entrada`);
    continue;
  }
  const entrada = comSchema.find((e) => e.nome === nome);
  if (!entrada) {
    problemas.push(`allowlist de teste suja: ${nome} nao tem mais schema de contrato — a entrada pertence a ALLOWLIST, nao a ALLOWLIST_TESTE`);
    continue;
  }
  if (entrada.temTeste) {
    problemas.push(`allowlist de teste suja: ${nome} ja tem __tests__/contrato.test.ts — remova a entrada`);
  }
}

const comTeste = comSchema.filter((e) => e.temTeste).length;
console.log(
  `check-contratos-edge: ${edges.length} edges com index.ts | ${leitoras.length} leem corpo | ` +
    `${comSchema.length} com schema Zod consumido (${comTeste} com teste de contrato, ${ALLOWLIST_TESTE.size} na allowlist de teste) | ` +
    `${semSchema.length} sem schema (${ALLOWLIST.size} na allowlist).`
);

if (problemas.length) {
  console.error(`\n${problemas.length} problema(s):\n${problemas.join('\n')}`);
  process.exit(1);
}
console.log(
  `ok: nenhuma edge nova le corpo sem schema de contrato nem fica sem teste de contrato. ` +
    `Divida pendente: ${semSchema.length} sem schema, ${ALLOWLIST_TESTE.size} sem teste.`
);
