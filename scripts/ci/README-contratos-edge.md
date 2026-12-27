# Guard de contrato de corpo das edge functions

Medido em 25/12/2026 com `node scripts/ci/check-contratos-edge.mjs --check`:
**100 edges com `index.ts`, 61 leem corpo, 37 com schema Zod consumido (4 delas com
teste de contrato, 33 na allowlist de teste), 24 sem schema (todas na allowlist).**

> A versao anterior deste arquivo dizia "61 leem corpo, 37 com schema de contrato,
> 24 na allowlist" medindo um guard que so olhava `index.ts`: ali eram **60** e
> **36**. A conta fecha em 61/37 agora porque o guard passou a ler tambem os `.ts`
> irmaos, e `webhook-handler` (que le o corpo em `handler.ts`) entrou na conta.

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
   `webhook-handler/handler.ts:84`) e seguido ate o import de origem.
   `.safeParse()` conta porque `chat-widget-session/index.ts:31` e
   `chatbot-respond/index.ts:49` validam assim e montam o 422 com `campo()` de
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

### `ALLOWLIST` — 24 edges que leem corpo sem schema de contrato

Cada entrada traz onde a validacao de hoje mora **e qual corpo de erro ela devolve
de fato**, medido entrada por entrada com
`grep -n 'validate(\|BAD_REQUEST\|VALIDATION_ERROR\|createErrorResponse(\|status: 400' supabase/functions/<edge>/index.ts`.

A versao anterior desta pagina dizia "23 delas respondem `400 { code: "BAD_REQUEST", error, details }`".
**Era falso para tres.** A reparticao real, medida em 25/12/2026:

| Corpo de erro de validacao | Quantas | Quais |
|---|---|---|
| 400 `{ code: "BAD_REQUEST", error, details }` | 17 | analyze-contact-profile, analyze-live-utterance, analyze-sentiment, analyze-talk-ratio, detect-key-moments, enroll-voice, extract-crm-fields, realtime-analysis, record-consent, redact-sensitive-audio, search-calls, send-notification, voip-anomaly-remediation, voip-diagnostic-voice-qa, voip-executive-narrative, voip-recommendation-simulate, whatsapp-rewrite |
| 400 **sem `code`** | 4 | compute-best-time (`index.ts:32`), score-call-attempt (`index.ts:31`), webauthn-challenge (`index.ts:38`, `{ success: false }`), auto-scorecard (`index.ts:57`, `{ error: "call_session_id required" }`) |
| **nenhum 400**: ja respondem 422 `VALIDATION_ERROR` | 2 | notify-blocked-ip (`index.ts:77`), notify-new-device (`index.ts:103`) |
| mista: 422 em dois pontos + um 400 sem `code` | 1 | embed-kb-article (422 em `index.ts:54` e `index.ts:73`; 400 `{ error: "Missing input" }` em `index.ts:69`) |

Detalhes das tres que estavam descritas errado:

- **notify-blocked-ip** e **notify-new-device** nao tem **nenhum** 400
  (`grep -c 400 supabase/functions/notify-blocked-ip/index.ts` = `0`, idem para
  notify-new-device). A unica falha de corpo ja sai em 422 `VALIDATION_ERROR`, e
  nesta branch os `fields` passaram a usar `campo()` de `_shared/contract.ts`
  (`notify-blocked-ip/index.ts:80`, `notify-new-device/index.ts:106`). O que ainda
  foge do formato unico e so a `message`: `"Dados inválidos"` em vez de
  `"Validation failed"`. Elas ficam na allowlist porque o schema (`bodySchema`)
  continua local, fora da convencao `<endpoint>/schema.ts`.
- **embed-kb-article** responde 422 `"Validation failed"` em dois pontos
  (`index.ts:54` e `index.ts:73`, ja com `campo()`) e um 400
  `{ error: "Missing input" }` **sem `code`** em `index.ts:69`, quando nem `text`
  nem `record` vem no corpo.

Na mesma branch, `chat-widget-session/index.ts` e `chatbot-respond/index.ts`
tambem passaram a montar os `fields` com `campo()` — essas duas ja tem
`schema.ts`, entao nunca estiveram na `ALLOWLIST`; estao na `ALLOWLIST_TESTE`.

### `ALLOWLIST_TESTE` — 33 edges com schema, sem teste de contrato

Edges que ja tem schema Zod consumido pelo codigo, mas ainda nao tem
`__tests__/contrato.test.ts`. Elas **nao** voltam para a `ALLOWLIST`: o schema
existe e vale. Cada entrada diz qual schema, de qual modulo, por qual chamada e em
que linha, e de onde sai o 422 (quase sempre `_shared/validator.ts:88`, o
`validateBody`). Afrouxar a regra do teste reabriria o buraco para edge nova; a
lista mantem a conta a vista.

Quem ja tem teste de contrato (4): `login-attempt`, `request-password-reset`,
`teams-fetch-recordings`, `webhook-handler`.

`whatsapp-inbound` fica na lista mesmo tendo `contract.test.ts` e `schema_test.ts`
na pasta: os dois so exercitam o schema (zero assercao de status 422), entao nao
provam o contrato da resposta.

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
