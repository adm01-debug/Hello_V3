# Edge Functions (Supabase/Deno) — referência para agentes

Ler quando for criar ou alterar função em `supabase/functions/`, mexer em `_shared/`, validação de payload
ou autenticação de edge.

## Mapa

| O que | Valor (medido 2026-11-08) |
|---|---|
| Diretórios em `supabase/functions/` | **98** |
| Com `index.ts` (deployáveis) | **94** |
| Sem `index.ts` | `check-calling-hours` e `check-dnc` — **só têm `__tests__/`**; a lógica vive como RPC no banco (`score-call-attempt/index.ts` chama `rpc('check_calling_hours')` e `rpc('check_dnc')`) |
| Arquivos de teste Deno | **40** (`*.test.ts` / `*_test.ts`, em `__tests__/` ou ao lado) |
| `verify_jwt` versionado | **0** — nenhuma função declara `verify_jwt = false` no repo |
| Funções que chamam `auth.getUser()` | **57** de 94 |
| Funções que criam cliente com `SUPABASE_SERVICE_ROLE_KEY` | **64** de 94 |

**O `supabase/config.toml` está enxuto (1 linha).** Como nenhuma função declara `verify_jwt` no repo, **a configuração real das funções de produção não está no repositório** — depende de configuração de plataforma. Qualquer afirmação do tipo
"essa função é anônima" ou "essa função exige JWT" para as demais é **`NÃO VERIFICADO`** sem olhar o painel do
Supabase. Ao criar função nova, **versione o `verify_jwt` dela** em `supabase/config.toml`.

## `_shared/` — o que existe antes de você escrever de novo

| Arquivo | Para que serve |
|---|---|
| `cors.ts` | `buildCorsHeaders(req)` — **use esta**; `corsHeaders` é depreciado e sempre devolve `localhost:8086` (detalhe em `lovable-deploy.md`) |
| `contract.ts` | **formato único de erro** (422 `VALIDATION_ERROR` / 400 `INVALID_JSON`), resolução da versão do contrato (`resolveContractVersionDetalhada`) e o registro de descontinuação (`DESCONTINUACOES`, `descontinuacaoHeaders`) — ver a seção *Descontinuar uma versão de contrato* |
| `validator.ts` | **o único validador** (etapa 286). Tem `validateBody` (Zod, envelope `{ code, message, fields }`, 422) e, reexportados, os helpers declarativos `string`/`uuid`/`number`/`boolean`/`optional`/`array`/`oneOf`/`validate` (contrato `{ ok, data }` ou `{ ok, errors }`). Importe sempre daqui — `validate.ts` foi apagado e o `deno check` reprova quem tentar usá-lo |
| `numeric-schemas.ts` (12 exports) · `external-payload-schemas.ts` | schemas Zod numéricos e de payload externo, com testes Deno ao lado |
| `ai-chat.ts` | **chat de IA**: `conversarComIa('<nome da função>', corpo)`. Escolhe o provedor (DeepSeek, OpenRouter de reserva), pede vaga no teto do dia e lança `IaIndisponivelError` com o texto para a pessoa |
| `hmac.ts` | assinatura/validação HMAC de webhook |
| `rate-limit.ts` (3 exports) | limite de taxa |
| `resilience.ts` (12 exports) | retry / circuit breaker / timeout |
| `observability.ts` | log estruturado com request id |
| `voice-utils.ts` | utilidades de áudio/voz |

`_shared/` **é pulado inteiro** pelo guard `scripts/guard-edge-numeric.mjs:51`, então uma coerção crua aqui
não aparece em gate nenhum. A violação que existia (`Number(value)` aceitava `''` → 0 e `true` → 1) foi
corrigida na etapa 286 e tem teste em `_shared/__tests__/validate-schema_test.ts` — se você mexer em
`_shared`, rode `deno test -A supabase/functions/`.

### O que vai ao ar no merge (27/12/2026)

`deploy-edge.yml` publica a função quando muda qualquer arquivo que ela carrega: `index.ts`, vizinho (`handler.ts`,
`schema.ts`) ou `_shared` importado (`scripts/ci/edges-a-publicar.mjs`). Função que não está no ar só entra se mudou a pasta
dela: mexer em `_shared` não publica de carona. Mudar um `_shared` muito usado republica dezenas de funções.
A conta parte da última publicação que deu certo: o que falhou sobe na execução seguinte, sempre na versão atual da main.
Publicar e remover usam a mesma fila, uma de cada vez. Não repita execução criada antes de 27/12/2026: ela usa o fluxo
antigo e põe a versão velha no ar.

### Teto de IA por dia

`ia_reservar(funcao)` reserva uma chamada de IA antes de gastar e recusa ao atingir o teto do dia, com aviso no sino dos
administradores. Teto em `system_settings`, chave `ia_teto_diario`: `padrao` e exceções em `funcoes`; zero desliga. O uso
fica em `ia_uso_diario`. Função nova que gasta IA pede vaga ali. Teste automático não chama função que gasta IA.

## Padrão de uma função nova

1. **Autenticação explícita.** O padrão correto do repo é `verify-voice/index.ts:24-29`:
   `supabase.auth.getUser()` e `return 401` quando falha. Faça isso **antes** de qualquer acesso a dados.
2. **Só use `SUPABASE_SERVICE_ROLE_KEY` quando a função precisar escapar da RLS de propósito** — e então
   valide papel por RPC (`is_admin_or_supervisor()` e afins) na própria função. Cliente com service role
   recebendo `Authorization` do chamador **não** aplica RLS: é bypass, não delegação.
3. **CORS:** `buildCorsHeaders(req)`, com resposta a `OPTIONS`.
4. **Payload:** valide com Zod ou com os validadores de `_shared/`; para número, `.finite()` na cadeia —
   `z.number()` sem `.finite()` aceita `Infinity`/`NaN`.
5. **Nunca `?? "fallback-<algo>"` em segredo.** Falte o secret → falhe fechada (500 com log), nunca abra com
   valor previsível.
6. **Teste Deno ao lado** (`__tests__/index.test.ts` ou `<nome>_test.ts`) e rode
   `deno test -A supabase/functions/<nome>/`.
7. **Versione o `verify_jwt`** da função em `supabase/config.toml`.
8. Rode `node scripts/guard-edge-numeric.mjs --check` antes da PR (sabendo dos furos abaixo).

## Desvios conhecidos — não copiar, e não "consertar de passagem"

| Função | O que está errado | Evidência |
|---|---|---|
| `search-calls` | Corrigida: exigia cliente com `SERVICE_ROLE` sem `getUser()`. Hoje exige `Authorization`, valida com `getUser()` (401) e consulta com a chave **anônima + o JWT do chamador**, então a RLS restringe as transcrições por agente. | `search-calls/index.ts:8-31` e `__tests__/index.test.ts` (4 testes de 401/CORS) |
| `global-load-test` | Corrigida: inseria 200 linhas fictícias com service role sem checagem. Hoje tem `exigirAdmin` — 401 sem JWT, 403 se `is_admin_user` for falso — e `verify_jwt = true`. Quem chama é o botão de teste de carga em Observabilidade. | `global-load-test/index.ts:19,108-140`; `ObservabilityDashboard.tsx:44` |
| `sip-config` | Corrigida: usava `SUPABASE_SERVICE_ROLE_KEY ?? "fallback-key"`. Hoje monta o cliente com a chave anônima + JWT do chamador e só o `adminClient` (linha 51) usa service role, depois do `getUser()`. `grep -rn "fallback-key" supabase/` só acha um comentário na migration `20261204300000`. | `sip-config/index.ts:35-51` |
| `wavoip-call` | Respondia `connected: true` fabricado sem chamar ninguém; hoje devolve **501 `NOT_IMPLEMENTED`** e não usa secret nenhum. | ver `telefonia-voip.md` |
| `elevenlabs-stub.ts` | `status: 'disconnected'` / `isSpeaking: false` constantes e `startSession` nunca conecta (devolve `false` + `onError`), consumido em produção por `UnifiedSoftphone`. É um stub declarado: a mensagem diz para usar o softphone SIP. | `src/lib/elevenlabs-stub.ts:12-20` |
| `check-hold-alerts` | `.is('ended_at', null)` gera alerta que nunca cessa porque o fio de dados de hold está quebrado. | `check-hold-alerts/index.ts:52`; ver `telefonia-voip.md` |
| Sem chamador identificado | `fuzz-test-runner`, `rls-audit`, `sync-crm-queue`, `translate-summary` (todas com auth própria; nenhuma tela as invoca) | `ESTADO_ATUAL.md` §3 R10 |

**Regra:** corrija o que foi pedido. Achou outro item desta tabela no caminho → "Próximos passos", não
"aproveitei e também". As quatro primeiras linhas já foram corrigidas em PRs próprias e ficam aqui como
registro do que não se deve repetir.

## Segredos de edge usados no código e **não** documentados

`SUPABASE_URL` (101 usos), `SUPABASE_SERVICE_ROLE_KEY` (68), `SUPABASE_ANON_KEY` (64) são injetados pela
plataforma. Os demais precisam existir como secret e **não estão em `.env.example`**:

`LOVABLE_API_KEY`, `ELEVENLABS_API_KEY`, `ELEVENLABS_AGENT_ID`, `RESEND_API_KEY`, `FROM_EMAIL`,
`BITRIX_WEBHOOK_URL`, `ADMIN_EMAIL`, `SIP_SERVER`,
`SIP_USERNAME`, `SIP_PASSWORD`, `SUPABASE_DB_URL`. (O Teams usa `MS_TENANT_ID`, `MS_CLIENT_ID` e
`MS_CLIENT_SECRET`, que já estão em `.env.example:103-105`. `WAVOIP_TOKEN` saiu da lista: a edge não usa
mais secret nenhum.)

Sem eles o deploy degrada em silêncio (`voice-command:46` responde 500/503 e
`voip-trunks-manage:7` cai no `"fallback-key"`). **Ao usar um secret novo, registre o nome em `.env.example`
sem valor.**

**Padrão de teste legado:** 8 arquivos `__tests__/index.test.ts` leem `VITE_SUPABASE_URL` e 5 leem
`VITE_SUPABASE_PUBLISHABLE_KEY` com `Deno.env.get` — isso ocorre **somente em arquivos de teste**, não em
código de produção (`index.ts`). Em função nova **e em seus testes**, use `SUPABASE_URL`/`SUPABASE_ANON_KEY`.

## Descontinuar uma versão de contrato

Os dois webhooks versionados resolvem a versão do contrato, mas **não do mesmo jeito**:

- `webhook-handler/handler.ts:68` usa o `resolveContractVersionDetalhada` de `_shared/contract.ts` (`?v=` na
  URL, depois o header `x-contract-version`);
- `whatsapp-inbound/index.ts:24-25` lê **só** a query (`?v=`) e **ignora** o header. Unificar mudaria de 200
  para 422 um payload v1 que hoje é aceito com `x-contract-version: v2`, e 4xx em webhook descarta o evento
  — o porquê está em `whatsapp-inbound/index.ts:26-29`.

Os cabeçalhos da versão **resolvida** saem só nas respostas que vêm **depois** dessa resolução: sucesso,
422 `VALIDATION_ERROR` e 400 `INVALID_JSON`. **Não** saem no `OPTIONS`
(`handler.ts:26`, `whatsapp-inbound/index.ts:17`), no 401 de assinatura inválida (`handler.ts:53-55`,
`whatsapp-inbound/index.ts:40`), no 405 de método (`whatsapp-inbound/index.ts:21`; `webhook-handler` não
checa método) nem no 500 (`handler.ts:152`, `whatsapp-inbound/index.ts:260`), que respondem com o `cors`
cru.

**Como marcar uma versão como descontinuada** — uma linha no registro de `_shared/contract.ts:233`, nada mais:

```ts
DESCONTINUACOES.set("v1", {
  desde: "2027-01-15T00:00:00Z",   // quando o aviso começa a sair na resposta
  sunset: "2027-07-01T00:00:00Z",  // quando a versão *deveria* parar de ser servida
  sucessora: "v2",                 // para onde o integrador migra
});
```

O registro nasce **vazio** de propósito: hoje nenhuma versão está descontinuada em produção. Ele é um `Map`
mutável para o teste marcar uma versão e exercitar o caminho real
(`_shared/__tests__/descontinuacao-contrato.test.ts`, e os dois
`<edge>/__tests__/descontinuacao.test.ts`) sem que o código de produção declare `v1` como descontinuada.

**O que acontece com quem ainda manda a versão velha:** continua sendo atendido, com o **mesmo status e o
mesmo corpo**. A resposta só ganha três cabeçalhos:

| Cabeçalho | Valor | Fonte |
|---|---|---|
| `Deprecation` | `@<epoch em segundos>` de `desde` (structured field *Date*) | RFC 9745 |
| `Sunset` | data HTTP de `sunset` | RFC 8594 |
| `Link` | `<?v=v2>; rel="successor-version"` | RFC 8288 |

Em `?v=` desconhecido o aviso também sai, porque esse tráfego cai no `v1`. A versão sucessora **não**
recebe cabeçalho nenhum.

**O que NÃO acontece:** nada é recusado, nem depois do sunset. `versaoEncerrada(version, agora)` só
*informa* que a data passou (`>=` conta o próprio instante do sunset); nenhuma edge devolve 403/410 por
causa disso, e quem decidir cortar a versão de verdade tem de escrever esse `if` na edge — com a conta de
que 4xx numa URL já cadastrada no provedor **descarta** o evento, porque provedor não reentrega 4xx.
Cortar uma versão é decisão do dono.

Uma ressalva medida em 26/12/2026:

- `Access-Control-Expose-Headers` de `_shared/cors.ts:42` lista apenas `x-correlation-id, x-request-id`,
  então **front em navegador não consegue ler** os três cabeçalhos. Para webhook (servidor → servidor) isso
  não importa; se um dia um cliente de browser precisar do aviso, a lista do CORS tem de crescer — e ela
  vale para todas as edges.

## Testes Deno — limite

Não há `deno.json` nem import map no repositório: os imports resolvem por URL remota (`deno.land`, `esm.sh`)
a cada execução, sem lockfile. O gate `deno test -A supabase/functions/` do CI tem substância, mas **não é
hermético** — falha de rede ou mudança de versão upstream vira vermelho sem mudança de código. Criar
`deno.json` com import map muda o build de todas as 94 funções: decisão do dono.
