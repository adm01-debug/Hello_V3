# Guard de contrato de corpo das edge functions

Medido em 27/12/2026 com `node scripts/ci/check-contratos-edge.mjs --check`:
**101 edges com `index.ts`, 62 leem corpo, 62 com schema Zod consumido (as 62 com
teste de contrato), 0 sem schema — as DUAS allowlists estao vazias.**

> Historico das medicoes desta pagina. Em 25/12/2026: **37 com schema Zod consumido
> (4 com teste), 24 sem schema (todas na allowlist)**. As 24 foram migradas para
> `_shared/contract.ts` (schema Zod consumido por `parseContract` + teste de
> contrato), o que levou a **61 com schema (32 com teste), 0 sem schema**. Em seguida,
> na mesma data, as 28 edges que ainda estavam na `ALLOWLIST_TESTE` com schema e sem
> teste ganharam `<edge>/__tests__/contrato.test.ts`: dai **32 -> 60 com teste** e
> **29 -> 1** na allowlist de teste (so `whatsapp-inbound`). Ainda em 26/12/2026,
> `whatsapp-inbound` ganhou o seu `__tests__/contrato.test.ts` (22 casos chamando o
> handler): **60 -> 61 com teste** e **1 -> 0** na allowlist de teste. Em 27/12/2026,
> a `main` trouxe `ouvir-gravacao`, que valida com schema Zod declarado no proprio
> `index.ts:20` (`const Corpo = z.object({ gravacao_id: z.string().uuid() })`): o
> guard so enxergava identificador `*Schema` importado e a acusava de ler corpo sem
> schema. Passou a aceitar tambem o schema declarado no modulo da propria edge, e ela
> ganhou `__tests__/contrato.test.ts` (8 casos chamando o handler): **61 -> 62 com
> schema e com teste**.

## O que o guard cobre

`scripts/ci/check-contratos-edge.mjs` varre `supabase/functions/*/` e, para cada
edge que **le o corpo da requisicao**, exige schema de contrato, consumo do schema
e teste de contrato.

Sao lidos todos os `.ts` da pasta da edge, **fora** `schema.ts` e os arquivos de
teste (`__tests__/`, `*_test.ts`, `*.test.ts`). Ler so o `index.ts` deixava
`webhook-handler` invisivel (ele le o corpo em `handler.ts`), e contar teste como
codigo da edge deixaria um `req.json()` de teste marcar a edge como leitora.

Conta como leitura de corpo:

- `req.json()` / `request.json()`
- `validateBody(...)` / `parseContract(...)` (leem ou recebem o corpo)
- `req.text()` / `request.text()` **quando o texto vira JSON** (`JSON.parse` no mesmo arquivo).
  Webhook que le os bytes crus so para conferir HMAC e nao olha o corpo nao entra.

Conta como schema de contrato — as tres exigencias juntas:

1. **Schema Zod de verdade.** O modulo do schema importa `zod` e o identificador
   exportado nasce de um construtor Zod (`z.object`, `z.string`, `z.record`,
   `z.union`, `z.enum`, ...). O guard segue alias (`export const A = B`) e
   derivacao (`B.extend({...})`), inclusive entre modulos — e assim que
   `webhook-handler/schema.ts:41` (`= WebhookEventSchema`) e aceito.
   `z.any()` / `z.unknown()` / `z.never()` / `z.void()` na raiz **nao** contam:
   aceitam qualquer corpo, logo nao sao contrato.
2. **Consumo pelo codigo da edge.** O schema importado precisa chegar a
   `validateBody`, `parseContract` ou `parseNumericSafely`, ou ser usado em
   `Schema.safeParse(...)` / `Schema.parse(...)`. O repasse por variavel local
   (`const s = v === 'v2' ? ASchema : BSchema; parseNumericSafely(s, ...)`, como em
   `webhook-handler/handler.ts:88`) e seguido ate o import de origem.
   `.safeParse()` conta porque `chat-widget-session/index.ts:30` e
   `chatbot-respond/index.ts:51` validam assim e montam o 422 com `campo()` de
   `_shared/contract.ts` — e consumo real, nao atalho.
3. **Teste de contrato** em `<endpoint>/__tests__/contrato.test.ts`.

Comentarios sao removidos antes da analise: `// const body = await req.json()` nao
marca a edge como leitora, e um `*Schema` citado em comentario nao a marca como validada.

### Por que as tres exigencias, e nao so o arquivo

A primeira versao do guard se contentava com a **existencia** de
`supabase/functions/<nome>/schema.ts`. Em 25/12/2026 isso foi quebrado em copia do
repositorio: uma `edge-fantasma` com `await req.json()` cru e um `schema.ts`
contendo `export const nada = 1` passou **verde**. Com as regras de hoje ela falha,
e falham tambem a variante com `z.any()` consumido por `parseContract` e a que
esconde o `req.json()` em `handler.ts`.

O que o guard **continua nao verificando**: se a resposta sai mesmo em 422
`{ code: "VALIDATION_ERROR", message: "Validation failed", fields: [...] }`. Isso e
papel do teste de contrato — por isso o teste virou exigencia, e nao recomendacao.

Tambem nao verifica **versao de contrato**: quem resolve versao (`?v=`,
`x-contract-version`) e quem anuncia descontinuacao de versao sao os dois webhooks
versionados, e isso esta documentado em `docs/agentes/edge-functions.md`, secao
*Descontinuar uma versao de contrato* (como marcar, o que o integrador da versao
velha recebe, e por que nada e recusado no sunset).

## Como rodar

```bash
node scripts/ci/check-contratos-edge.mjs --check   # --check e o padrao
```

Sai `0` em sucesso, `1` em falha. Sem dependencia externa (Node puro, `node:fs`).

Ainda **nao esta registrado no CI** (`grep -rn check-contratos-edge .github/` nao
devolve nada): a linha a adicionar esta no fim deste arquivo; mexer em
`.github/workflows/` exige aprovacao do dono.

## Quando ele falha

1. **Edge nova le corpo sem schema de contrato de verdade** — o caso que ele existe
   para impedir. Crie `supabase/functions/<nome>/schema.ts` exportando
   `<Nome>BodySchema` (ou `<Nome>V1Schema`/`<Nome>V2Schema` se for versionada) com
   um schema Zod que declare forma, e passe-o ao validador.
2. **Edge com schema mas sem teste de contrato** — crie
   `<endpoint>/__tests__/contrato.test.ts`.
3. **Allowlist suja** — uma entrada da `ALLOWLIST` ja tem schema, nao le mais o
   corpo, ou a edge nem existe mais. Remova a entrada.
4. **Allowlist de teste suja** — uma entrada da `ALLOWLIST_TESTE` ja tem
   `contrato.test.ts`, perdeu o schema, nao le mais o corpo, ou nem existe mais.

## As duas allowlists

Ambas sao **divida registrada**, nao atalho, e o guard imprime o tamanho das duas em
toda execucao.

### `ALLOWLIST` — vazia desde 26/12/2026

As 24 entradas que ela guardava foram migradas para o contrato unico. Eram as edges
que validavam com o validador declarativo legado (`validate(body, {...})`, de
`_shared/validate-schema.ts`), com o schema inline no `index.ts`, mais
`auto-scorecard`, que nao tinha schema algum. Hoje cada uma tem
`<edge>/schema.ts` (schema Zod consumido por `parseContract`) e
`<edge>/__tests__/contrato.test.ts` provando o 422 `VALIDATION_ERROR` e o 400
`INVALID_JSON`:

analyze-contact-profile, analyze-live-utterance, analyze-sentiment,
analyze-talk-ratio, auto-scorecard, compute-best-time, detect-key-moments,
embed-kb-article, enroll-voice, extract-crm-fields, notify-blocked-ip,
notify-new-device, realtime-analysis, record-consent, redact-sensitive-audio,
score-call-attempt, search-calls, send-notification, voip-anomaly-remediation,
voip-diagnostic-voice-qa, voip-executive-narrative, voip-recommendation-simulate,
webauthn-challenge, whatsapp-rewrite.

Oito dessas pastas passaram a ter `handler.ts` (o `index.ts` ficou so com
`serve(handler)`, como `webhook-handler` ja fazia), porque `serve(...)` do std nao
da para testar com o `capturarHandler` de `_shared/__tests__/capture-handler.ts`.
Dois testes que varriam o repositorio liam **so** `index.ts` e deixaram de enxergar
a chamada de IA dessas edges; os dois passaram a ler `index.ts` + `handler.ts`
(`_shared/__tests__/rate-limit-fecha_test.ts`, `_shared/ai-gateway_test.ts`), o que
devolve as mesmas 11 edges de IA e 20 de chat que a `main` enxerga.

O mapa continua no codigo, vazio: e o lugar onde uma divida nova se registra com o
motivo medido, e sem entrada o guard falha para qualquer edge que leia corpo sem
schema de contrato.

### `ALLOWLIST_TESTE` — vazia desde 26/12/2026

Edges que ja tem schema Zod consumido pelo codigo, mas ainda nao tem
`__tests__/contrato.test.ts`. Elas **nao** voltam para a `ALLOWLIST`: o schema
existe e vale. Cada entrada diz qual schema, de qual modulo, por qual chamada e em
que linha, e de onde sai o 422 — que e sempre o mesmo ponto:
`_shared/validator.ts:110-118`, o `createErrorResponse(VALIDATION_ERROR_MESSAGE,
VALIDATION_ERROR_CODE, fields, 422, ...)` dentro do `validateBody` (declarado em
`_shared/validator.ts:88`). Afrouxar a regra do teste reabriria o buraco para edge
nova; a lista mantem a conta a vista.

Quem ja tem teste de contrato: **62 edges** — `ls -d supabase/functions/*/__tests__/contrato.test.ts | wc -l`
devolve `62` em 27/12/2026, e o guard imprime o mesmo numero. Sao os 24 da migracao
listados acima, mais `login-attempt`, `request-password-reset`,
`teams-fetch-recordings`, `webhook-handler`, mais `chat-widget-session`,
`chatbot-respond`, `check-alerts` e `transcribe-recording`, mais as 28 que sairam da
`ALLOWLIST_TESTE` em 26/12/2026: `analyze-call`, `approve-password-reset`,
`check-calling-hours`, `check-dnc`, `compute-account-health`, `compute-adherence`,
`compute-deal-health`, `data-lake-flush`, `detect-churn-risk`,
`elevenlabs-conversation-token`, `export-data-lake`, `forecast-deals`,
`generate-coaching`, `generate-coaching-plan`, `generate-meeting-summary`,
`generate-summary`, `ldap-sync`, `ocr-virtual-fax`, `score-call`, `send-survey`,
`sip-config`, `translate-summary`, `translate-utterance`, `verify-voice`,
`voice-command`, `voip-failover-notifier`, `voip-trunks-manage`,
`webauthn-authenticate`; mais `whatsapp-inbound`, a ultima a sair da
`ALLOWLIST_TESTE`.

Onze dessas 28 pastas tambem passaram a ter `handler.ts` (o `index.ts` ficou so com
`serve(handler)`), pelo mesmo motivo das oito da migracao — `serve(...)` do std nao
da para testar com o `capturarHandler`: `analyze-call`,
`elevenlabs-conversation-token`, `export-data-lake`, `generate-coaching`,
`generate-summary`, `ldap-sync`, `ocr-virtual-fax`, `sip-config`, `verify-voice`,
`voip-failover-notifier` e `voip-trunks-manage`. O catalogo
`docs/edge-functions/README.md` ja le `index.ts` + `handler.ts` + `schema.ts`
(`scripts/inventario/gerar-catalogo-edges.mjs:106`), entao nenhuma delas passou a
aparecer com menos auth, menos `service_role`, menos Zod ou menos rate limit. A
coluna `Linhas` cresceu — e uma outra coluna mudou: a linha de `generate-coaching`
passou de `edge 0` para `edge 1` em Chamadores
(`docs/edge-functions/README.md:72`, era `edge 0` na mesma linha 72 antes desta
etapa). E chamador fantasma, nao chamada nova: a regex `functions/v1/<slug>\b` de
`scripts/inventario/gerar-catalogo-edges.mjs:124` casa dentro de
`functions/v1/generate-coaching-plan`, que e a URL do teste novo
`supabase/functions/generate-coaching-plan/__tests__/contrato.test.ts:37`.

`whatsapp-inbound` foi a ultima a sair, em 26/12/2026. Ela ja tinha `contract.test.ts`
e `schema_test.ts` na pasta, mas os dois so exercitam o schema (`grep -c status`
devolve `0` nos dois e nenhum deles cita `422`), entao nao provavam o contrato da
resposta; o `__tests__/contrato.test.ts` novo chama o handler em 22 casos (medido em
26/12/2026: `grep -c 'res.status'` = 13, 35 citacoes de `422`). O mapa continua no
codigo, vazio, pelo mesmo motivo da `ALLOWLIST`: sem entrada, o guard falha para
qualquer edge que ganhe schema e fique sem teste.

### Como tirar uma edge das allowlists

1. Crie `supabase/functions/<nome>/schema.ts` com o schema Zod do corpo, seguindo a
   convencao de nomes (`<Nome>BodySchema`, ou `<Nome>V1Schema`/`<Nome>V2Schema`).
2. No `index.ts`, troque o `validate(body, {...})` inline por `parseContract(Schema, payload, cors)`
   de `_shared/contract.ts` — e o que devolve o 422 no formato unico e o 400 `INVALID_JSON`.
   O comportamento de **sucesso** nao muda.
3. Escreva `supabase/functions/<nome>/__tests__/contrato.test.ts` cobrindo a matriz de
   casos (payload valido, campo ausente, tipo errado, valor vazio, corpo nao-objeto
   com `fields[0].field === "_body"`, JSON invalido). Modelo que exercita o handler
   de verdade: `supabase/functions/request-password-reset/__tests__/contrato.test.ts`.
4. Apague a entrada das allowlists. O guard falha se voce esquecer o passo 4 depois
   do 1 ou do 3 — allowlist suja e erro, nao aviso.

## Divida conhecida fora do guard

As tres exigencias acima nao alcancam ponto de falha de corpo que roda **depois** do
`validateBody`/`parseContract`: o guard ve o schema e o teste, nao o `if` seguinte.
Reconferido em 26/12/2026, um a um, com `sed -n '<N>p' supabase/functions/<edge>/index.ts`,
resta **um**:

- **`generate-coaching/handler.ts:61`** (era `index.ts:57` antes de a edge ganhar
  `handler.ts` em 26/12/2026; hoje `index.ts` tem 4 linhas, so `serve(handler)`) —
  ramo morto. O `if (!agentId || typeof agentId
  !== 'string')` responde 400 `{ code: "BAD_REQUEST", error: "Dados inválidos" }`
  (`handler.ts:62`), mas nenhum payload o alcanca: `agentId` e `requiredId` =
  `z.string().min(1).max(ID_MAX)` (`_shared/ai-body-schemas.ts:12,39`), entao corpo
  sem o campo, com texto vazio ou com tipo errado ja sai em 422 `VALIDATION_ERROR`
  pelo `validateBody` (`_shared/validator.ts:110-118`), e corpo nao-JSON em 400
  `INVALID_JSON`. Codigo morto, nao divergencia alcancavel — por isso nao entra na
  `ALLOWLIST`, que e para edge que le corpo **sem** schema de contrato.

## Linha para o dono registrar no CI

Em `.github/workflows/ci.yml`, **depois da linha 75** (`run: bun scripts/audit-edge-functions.ts`;
inserir depois da 74 partiria aquele passo em dois e o workflow ficaria invalido)
(`        run: bun scripts/audit-edge-functions.ts`), inserir:

```yaml

      - name: Guard • Edge que lê corpo sem schema de contrato
        run: node scripts/ci/check-contratos-edge.mjs --check
```

(6 espacos antes do `- name:`, 8 antes do `run:`, separador `•`, igual aos outros
guards do job.) Nenhum arquivo de `.github/` foi alterado por este trabalho.
