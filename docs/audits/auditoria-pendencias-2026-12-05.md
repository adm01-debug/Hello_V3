# Hello V3 — o que falta das correções e melhorias catalogadas

> Auditoria de 05/12/2026 sobre a `main` em `ad3bf46`, confrontando os docs com código, PRs e migrations. Só leitura: o banco de produção `cfmlmcdyjuotqobjapng` não estava acessível, então todo estado de runtime está NÃO VERIFICADO.

**Estado em 2026-12-12:** este documento foi reverificado contra a `main` e contra o banco de producao. Itens com `[resolvido]`, `[provado 2026-12-12]` ou `[medido 2026-12-12]` ja nao existem no codigo atual e ficam no texto apenas como historico; item sem marca continua pendente. A contagem da secao 1 e a foto de 05/12 e nao deve ser lida como estado atual.

**Resultado:** faltam **274 itens únicos**: **89 das 300 etapas do plano** (`docs/qa/04-PLANO.md`) e **185 itens fora do plano**. Isso sai de 1.125 registros de outros catálogos, já sem duplicatas. Só **211 de 300 etapas (70%)** estão de fato concluídas. Todo estado de banco/runtime em produção (`cfmlmcdyjuotqobjapng`) fica **NÃO VERIFICADO**: nesta sessão não há acesso ao banco (o host é bloqueado pela rede).

## 1. Contagem final única

| status_real | Etapas do plano | Fora do plano (únicos) | Total |
|---|---|---|---|
| OK | 211 | — ¹ | 211 |
| ERRADO | 41 | 42 | 83 |
| PARCIAL_ABANDONADO | 3 | 36 | 39 |
| PARALISADO_PR | 29 | 7 | 36 |
| NAO_INICIADO | 11 | 79 | 90 |
| DESCARTADO | 0 | — ¹ | 0 |
| NAO_VERIFICAVEL | 5 | 21 | 26 |
| **FALTA (ER+PA+PP+NI+NV)** | **89** | **185** | **274** |

Por gravidade, o que falta fica assim. Plano: 9 críticos, 21 altos, 46 médios e 13 baixos. Fora do plano: 2 críticos, 31 altos, 75 médios e 77 baixos.

**Como deduplicamos os 1.125 registros:**
- **669** são o mesmo assunto de uma etapa. Desses, 334 estão em etapas que ainda faltam e 335 em etapas OK (o registro é OK, DESCARTADO ou NÃO VERIFICÁVEL).
- **5** foram reatribuídos manualmente a etapas pendentes: F63 → 280; ADR-060 e ADR-061 → 300; ADR-066 → 242; E2-25 → 018/021/022.
- **319** registros pendentes sem etapa pendente que os cubra viraram **185 itens únicos**, agrupados por assunto. Exemplo: "Criar Testes" aparece em 5 catálogos e conta 1 vez.
- **132** registros sem etapa estão OK (120) ou DESCARTADOS (12).

¹ Esses 132 não foram deduplicados entre si porque não mudam o que falta.

## 2. ERRADO — declarado feito, mas errado no código

### Etapas do plano (41)
- **006** auto-scorecard: aceita token de cron OU qualquer usuário logado; o papel supervisor/admin ficou de fora (`auto-scorecard/index.ts:14-16`). **[provado 2026-12-12]** `auto-scorecard/index.ts:19-26` (`recusaDoChamador`): aceita o token de cron **ou** exige `admin`/`supervisor` via `requireRole`; sem nenhum dos dois, 401/403.
- **012** Rate limit que falha fechado: só 3 edges passam `onError:'deny'` (`_shared/rate-limit.ts:19,33`); o chatbot e as outras edges que gastam dinheiro continuam abertos. **[resolvido 2026-12-09]** As 13 edges que pagam modelo de IA passam `onError: 'deny'` (10 corrigidas).
- **019** (crít) Senha do tronco no Vault: a coluna XOR `sip_password_encrypted` continua `NOT NULL` na main (`voip-trunks-manage/index.ts:82-91`). O conserto está na PR #576/#578. **[resolvido 2026-12-08]** A coluna saiu: `20261204340000_voip_trunk_senha_pendente_etapa021.sql:199` tem `drop column if exists sip_password_encrypted`, a migration esta na main (#618) e a medicao em producao devolve 0 colunas (`information_schema.columns`, `voip_trunks`, `%sip_password%` -> `[]`).
- **026** CSP inexistente: `vercel.json:1-15` não tem Content-Security-Policy (grep = 0). **[resolvido 2026-12-08]** CSP bloqueante com `script-src 'self'` e Report-Only como sensor; guard `scripts/ci/check-csp.mjs` no CI.
- **030** A trilha de produção foi documentada em `trilha-de-producao.md`, não em `lovable-deploy.md` como o plano mandava.
- **038** Importação de DNC: a RPC `add_to_dnc` ainda engole erro. **[provado 2026-12-12]** `useDNCCompliance.ts:179` e `:266` agora lancam o `error` da RPC `add_to_dnc`; a importacao em lote conta as linhas que falharam.
- **040** O conserto da chave anon nas migrations existe, mas o resíduo continua.
- **050** [resolvido 2026-12-09] as 10 edges que ainda devolviam o `error.message` do PostgREST no 500 passaram a usar `internalErrorResponse` (mensagem generica + `correlation_id`, erro completo no log). Ver `A-313` no ledger.
- **058** (crít) call_sessions não é gravada no SIP: a transição para 'active' nunca acontece no `UnifiedSoftphone`. **[verificado 2026-12-08: sem defeito no codigo atual]** `UnifiedSoftphone.tsx:153,170` chamam `updateCallStatus(active, call.id)` e `useMultiChannelCall.ts:246-269` fazem o `startSession` nessa transicao; `callLifecycle-integration.test.tsx` prova o INSERT em `call_sessions`. Nao nasceu linha nova desde 22/11 porque nao houve chamada real, nao por falta de fio.
- **059** (crít) A chamada não fecha no banco quando cai tocando: só fecha com `dbSessionId`, que nasce em 'active' (`useMultiChannelCall.ts:285-292`). **[resolvido]** `useMultiChannelCall.ts:291,315-317`: encerramento sem `dbSessionId` grava a propria linha com `missed` ou `abandoned`, e `callLifecycle-integration.test.tsx` cobre os dois casos.
- **063** Resumo automático: no erro, os trechos voltam à fila e são duplicados (`useCallSession.ts:74,87`). **[resolvido 2026-12-08]** `useCallSession.ts:82-88`: a fila e esvaziada antes do insert e, no erro, os trechos voltam uma unica vez (`[...transcriptsToSave, ...pendentes]`).
- **064** O teste E2E do ciclo da chamada mocka o cliente e não valida o encerramento. **[provado 2026-12-12]** `src/hooks/__tests__/callLifecycle-integration.test.tsx` cobre INSERT->ativa, UPDATE->encerrada e `missed` (3 casos), com cliente mockado mas o encerramento conferido no estado do hook.
- **072** A fila de retentativa do encerramento existe, mas não é usada no caminho real (`useCallSession.ts:227`). **[resolvido 2026-12-08]** `useCallSession.ts:229-255`: `retryPending` roda no mount e no evento `online`.
- **073** Transferir só muda estado em memória (`useCallTransfer.ts:42-67`); nenhuma transferência SIP acontece. **[resolvido 2026-12-09]** A transferência passou a sair para o PBX por REFER (`useSipCall.transferCall`, ponte no `SipContext`).
- **077** Os switches de eco/ruído/ganho são gravados, mas nunca lidos na captura. **[resolvido 2026-12-10]** `preferredDevices.ts` passou a mesclar `audio_echo_cancellation`, `audio_noise_suppression` e `audio_auto_gain_control` no `getUserMedia` (`withAudioCapturePreferences`, com cópia em localStorage alimentada por `useNotificationPreferences` na leitura e no salvamento), e `GlobalServices.tsx` carrega a preferência no login; `useLiveTranscription.ts` deixou de fixar `true` e declara só o formato do áudio.
- **112** SLA não avalia 'resolved': resolver a conversa atrasada tira a violação (`enforce-sla/index.ts:168`). **[provado 2026-12-12]** `enforce-sla/index.ts:195` inclui `resolved` em `STATUS_AVALIADOS` e `:135-138` so isenta a violacao quando `resolved_at <= prazo`; resolver atrasado continua violando.
- **121** Limite de tentativas/LGPD: o pré-discagem conta `direction='outbound'`, que o único insert não grava. **[provado 2026-12-12]** `useMultiChannelCall.ts:201,330` grava `direction` na sessao e `useDNCCompliance.ts:354` conta as chamadas `outbound` da janela.
- **155** A biometria de voz foi ligada (PR #327) sem a decisão do dono sobre base legal, que o plano exigia.
- **156** A lista de inscrições de cadência existe, mas sem o que o plano pedia. **[provado 2026-12-12]** `useCadences.ts:245` pagina as inscricoes e `:273-286` expoe `updateEnrollmentStatus`, usado na lista (pausar/retomar/cancelar).
- **161** translate-summary é chamada pelo `MeetingSummaryCard:124`, mas o destino decidido não foi aplicado. **[resolvido 2026-12-08]** `MeetingSummaryCard.tsx`: `traduzirResumo` (linhas 126-150) chama a edge com o idioma escolhido e o card exibe a tradução (219-239), invalidando o cache ao trocar o resumo.
- **164** "Marcar como resolvido" da IA é só `useState` (`AICallAnalysis.tsx:73-75`). **[provado 2026-12-12]** a triagem persiste em `ai_call_triage` pela chave SHA-256 da transcricao (`AICallAnalysis.tsx:74-79,120-125`) e `marcarResolvido` (`:143-160`) grava a decisao.
- **176** A remediação invalida o cache (PR #210), mas a lista é recalculada pela edge e não muda. **[resolvido 2026-12-08]** `useAnomalyRemediationHistory` lê `voip_recommendation_actions` (janela de 24h) e o cartão troca o botão "Remediar" pelo selo "Remediado há X"; a auto-remediação de outage espera o histórico e não repete anomalia já remediada.
- **161** translate-summary é chamada pelo `MeetingSummaryCard:124`, mas o destino decidido não foi aplicado. **[repeticao desta mesma secao — vale a primeira ocorrencia]**
- **164** "Marcar como resolvido" da IA é só `useState` (`AICallAnalysis.tsx:73-75`). — **implementado (branch `claude/feat-triagem-ia-persistente-261208-1100`, PR aberta: DDL, aguarda o dono)**. **[repeticao desta mesma secao — vale a primeira ocorrencia]**
- **176** A remediação invalida o cache (PR #210), mas a lista é recalculada pela edge e não muda. **[repeticao desta mesma secao — vale a primeira ocorrencia]**
- **177** Edge correta (PR #443), mas o front ainda mostra "aplicado". **[resolvido 2026-12-08]** A edge grava a ação não destrutiva como `suggested` e devolve `suggestion: true`; o front ignorava esse campo e caía no toast "Sem ação automática mapeada" (`useAnomalyRemediation.ts`). Agora o tipo tem `suggestion` e o toast diz "Sugestão registrada no histórico". O filtro do histórico (`RecommendationHistoryDrawer`) também ganhou a opção "Sugerida", que faltava desde que a edge passou a gravar esse outcome.
- **179** A tela /sla-violations existe (PR #352) com furo na regra. **[resolvido 2026-12-08]** `useSlaViolations` (`src/hooks/useSLA.ts`) só via `sla_breached = true` e filtrava por `created_at >= since`, então prazo vencido depois da criação (resolução de conversa antiga) e atraso entre duas varreduras do `enforce-sla` não apareciam. Agora `fetchLiveOverdue` traz as conversas com prazo vencido no instante da consulta (`sla_breached` false/nulo) e a página tem o bloco "Em atraso agora" com a contagem no filtro. Ver `A-332`.
- **188** Restam 19 escritas em edges com o resultado descartado (PRs #256-258). **[resolvido]** PR #720: 9 escritas passaram a ler o `error` (3 viram 500, 6 viraram log com contexto) e `analyze-live-utterance` deixou de zerar `times_suggested`.
- **193** O log do relatório de tronco sai sem contexto (tronco/chamada/segundos). **[resolvido 2026-12-10]** `useTrunkUsageReporter.ts:41-71`: `endedAt` calculado uma vez antes do RPC e o `catch` loga `{ error, trunk_id, call_id, seconds, was_failover }` — o id vai como `call_id` porque o `maskSensitive` (`src/lib/logger.ts:22`) redige qualquer chave com "session". Teste `useTrunkUsageReporter.coverage.test.tsx` prova `seconds: 90` no erro. Ver `A-329`.
- **201** Restam 3 leituras cegas (`useQueueMetrics.ts:152`, `useSupervisorPanel.ts:147`); PR #585. **[resolvido]** PR #719: `useSupervisorPanel` passou a expor o erro de leitura em vez de engolir.
- **213** O contrato de erro das edges não segue `{code,message,fields}` (PR #461 parcial; 6 edges fora). **[resolvido 2026-12-10]** Varredura de `supabase/functions/*/index.ts` por `code: "INTERNAL_ERROR"`: 48 edges montavam o 500 à mão e 22 delas devolviam texto vindo do banco ou de serviço externo (`error.message`, `(e as Error).message`, `String(err)`, `details: dlErr?.message`, `upErr?.message ?? ...`) — nome de coluna/constraint e mensagem do PostgREST chegando ao navegador, e corpo sem `correlation_id` para suporte. Passaram a usar `internalErrorResponse` (corpo `{code:"internal_error", message:<genérica>, correlation_id}` + header `x-correlation-id`), mantendo o `requestId` das edges que já o geravam. As 26 restantes devolvem mensagem estática e ficam como estão (sem vazamento). Ver `A-325` no ledger.
- **229** O correlation-id não chega aos logs das edges nem ao `audit_logs`. **[resolvido 2026-12-08]** `_shared/observability.ts` tem `logRequest` com `correlation_id`, `withRequestLog` e `comCorrelacao` (header `x-correlation-id` na resposta); o front (`src/lib/tracing.ts`, `src/integrations/supabase/client.ts`, `src/lib/edgeError.ts:135`) propaga e lê o header.
- **232** O watchdog vigia só 2 filas; a fila de webhooks de entrada ficou de fora. **[resolvido]** `20261207230000_queue_health_webhook_inbox.sql:73-100` inclui `webhook_inbox` em `queue_health_rows()`, consumida pelo `cron-watchdog-hourly`.
- **237** Paginação de 50 quebrou consumidores que esperavam a lista inteira.
- **251** O chunk index.js segue acima de 280 kB gzip.
- **252** O orçamento de bundle foi regravado de 285 para 334,9 kB (PR #504), contra a regra de limite fixado à mão.
- **264** Regras jsx-a11y só como "warn", não "error". **[resolvido 2026-12-08]** As 31 violacoes medidas em `src` foram corrigidas (22 `label-has-associated-control` com `htmlFor`+`id`, 9 `control-has-associated-label` com `aria-label`) e `eslint.config.js` passou as tres regras para `error`: `bunx eslint src` = 0 erro. Ledger A-324.
- **268** Só 2 telas ganharam estado vazio explicativo.
- **272** O teste de toque 44px é flaky no CI (o "Close" do tour).
- **275** O guard do tema escuro existe, mas há gráfico que esconde informação.
- **277** `check-locale-format.mjs` é rc=1, com 7 ocorrências sem locale. **[resolvido 2026-12-10]** O guard roda limpo no código atual: `node scripts/ci/check-locale-format.mjs` devolve `Formatacao: nenhum toLocale*String() sem locale.` com rc=0, então as 7 ocorrências foram corrigidas depois da medição.
- **278** Ação destrutiva sem confirmação em `PredictiveDialerPanel.tsx:218` (PR #468 parcial). **[resolvido 2026-12-10: sem defeito no código atual]** O `AlertDialog` existe e bloqueia a exclusão: `PredictiveDialerPanel.tsx:237-257` (`open={campaignToDelete !== null}`, título `Excluir a campanha "..."?`, aviso de quantos contatos serão perdidos) e `setCampaignToDelete` em `:103`; a ação do diálogo chama `deleteCampaign(alvo.id)` em `:252`, e o botão da lista não apaga direto.
- **283** 5 entradas R7-ssrf continuam no baseline (PR #472). **[resolvido 2026-12-10]** `scripts/audit-edge-functions.ts:200-224` agora resolve o destino até a declaração: constante literal (`const GRAPH_URL = "https://..."`), `Deno.env.get(...)` e template que começa por uma delas, em cascata (3 voltas) — o host vem do código ou do ambiente, nunca do request. Os 5 falsos positivos sumiram e saíram do baseline: `scripts/audit-edge-baseline.json` foi de 22 para 17 chaves, e a comparação completa dos achados (baseline + novos) dá 26 antes contra 21 depois, com zero achado novo e nenhuma remoção além dos 5 R7.
- **299** `appType:"spa"` foi colocado dentro de `preview:{}` em `vite.config.ts:20-23`. **[provado 2026-12-12]** `vite.config.ts:19` tem `appType: "spa"` no topo da config (nao dentro de `preview`), com o comentario explicando.

### Fora do plano (42)
Estão listados na seção 6. Os mais graves:
- deploy de edges pelo CI quebrado (401);
- botão "Criar Testes" gravando dados fictícios em produção;
- callId sintético;
- ~69 funções SECURITY DEFINER abertas a anon;
- Inbox que não envia ao WhatsApp;
- Wavoip fachada;
- gravação só do microfone local;
- routing_rules nunca aplicado;
- embeddings nunca gerados;
- link de reset de senha para .lovable.app;
- crons versionados ausentes;
- aderência de escala sempre 100%.

## 3. PARALISADO_PR — pronto ou meio pronto em PR que não entra na main

### Etapas do plano (29)
- **013** (crít) HMAC whatsapp-inbound: passa quando o segredo não está configurado (fail-open). Nº de PR não registrado. `[resolvido]` `whatsapp-inbound/index.ts:8,28` usa `verifyHmac` de `_shared/webhook-signature.ts` e `WEBHOOK_ENFORCE_WAVOIP_SIGNATURE` trata `not_configured` como recusa, nao como passe.
- **014** Assinatura email-inbound — PR #421.
- **018** (crít) XOR → Vault: DROP/NOT NULL — PRs #567 e #578.
- **022** Remover a coluna XOR — PR #578.
- **023** voip-failover-notifier ainda aceita service_role por comparação não constante. Nº de PR não registrado. `[resolvido]` `voip-failover-notifier/index.ts:8,26` compara com `mesmaString` de `_shared/constant-time.ts`.
- **053** Teste de RLS contra Postgres real no CI — PR #565. `[resolvido]` o job `Banco descartavel • apply + RLS` existe em `.github/workflows/ci.yml:234` e roda em toda PR.
- **083** Gatilho da fila do CRM — PR #371 mergeada, mas a edge falha com 401 (deploy quebrado). **[provado 2026-12-12]** a edge `sync-crm-queue/index.ts:25-31` valida o bearer do cron no banco (`tokenCronValido`) e cai em `exigirSessao` para usuario logado; o 401 de servico deixou de existir.
- **103** Nível de serviço unificado: o front lê uma coluna que nenhuma migration cria. Nº de PR não registrado. **[falso positivo — provado 2026-12-12]** `queue_metrics_settings` existe em `20251224134826_e7324447-*.sql:2-35` com `service_level_warning`/`service_level_critical` e RLS; o hook `useQueueMetricsSettings` le essa tabela.
- **104** e **114** Taxa de abandono e clamp no pacing — PR #594.
- **119** Cron do healthcheck do tronco. Nº de PR não registrado. **[resolvido]** cron `voip-trunks-healthcheck` criado em `20261205002000_trunk_health_cron.sql:21`.
- **125** Transição de status de scorecard — PRs #598 e #599.
- **135** verificar-schema + manifest — PRs #552 e #582 (#582 mexe em workflow, por isso a decisão é do dono).
- **139** e **140** CHECK nas colunas de tipo — PRs #555 (fechada), #579 e #600.
- **143**, **144** e **145** TO authenticated (6 policies restantes). Nº de PR não registrado. **[provado 2026-12-12]** producao medida pela Management API: 468 policies em `public`, **0** com `anon`, **0** com `polroles = {}` (PUBLIC) — as 6 restantes caíram; 0 tabelas de `public` sem RLS.
- **147** CHECK no status de call_sessions — PR #579. **[resolvido]** `call_sessions_status_check` consolidado em `20261205003000_call_sessions_status_check_consolidado.sql:114-116`.
- **149** Tabelas sem uso — PR #601, só doc, sem a migration. **[resolvido 2026-12-12]** PR #769: `20261211140000_drop_tabelas_sem_consumidor_etapa149.sql` removeu as 3 tabelas vazias; `account_journey_history` poupada por ter uso real.
- **151** Cron de enforce-sla. Nº de PR não registrado. **[resolvido]** cron `enforce-sla` criado em `20261205001000_enforce_sla_cron.sql:19`.
- **238** Paginação nas telas de admin/auditoria (`.limit(10000)`). Nº de PR não registrado. `[resolvido]` `src/hooks/useWebhookHealthData.ts:26` documenta que o teto foi removido (o PostgREST corta em silencio); nao restou `limit(10000)` em `src/`.
- **239** (alta) O front já chama `rpc('contact_insights_metrics')`, mas a função não existe na main. **A tela quebra.** `[resolvido]` a funcao existe em `supabase/migrations/20261204030000_contact_insights_metrics.sql` e tem gate em `supabase/tests/etapa_239_contact_insights_test.sql` (EXECUTE so para authenticated, sem PUBLIC/anon).
- **241** Índice em `call_sessions.created_at`. Nº de PR não registrado. `[resolvido]` duas migrations criam o indice (`20261203210000_call_sessions_created_at_idx.sql`, `20261205130000_call_sessions_created_at_idx.sql`); a segunda e o `IF NOT EXISTS` idempotente.
- **242** e **243** Índices de uso real e trigram — PRs #574 e #589 (#516, #517, #537 e #538 foram fechadas).
- **248** N+1 do melhor horário — PR #590.
- **255** Retenção de logs em lotes — PR #579 (#556 foi fechada).
- **280** Páginas de marketing: Marketplace ainda promete o que não existe — PRs #470 e #523 parciais.

### Fora do plano (7)
- Rotacionar a service_role (crít).
- Dar acesso ao banco e liberar a rede.
- Security headers completos — PR #568.
- A migration na main faz `DELETE FROM pg_constraint`.
- HIBP.
- Zoom/Meet.
- Teams.

## 4. PARCIAL_ABANDONADO

### Etapas do plano (3)
- **020** (crít) sip-config lê do Vault, mas a senha mestre continua em uso; o próprio `05-PROGRESSO.md:59` marca `[~]`.
- **134** `scripts/ci/apply-migrations.sh` existe, mas nenhum workflow o chama.
- **225** Teste de lock otimista: a PR #459 foi fechada sem merge e a branch foi apagada.

### Fora do plano (36)
Estão listados na seção 6. Os altos são as edges dormentes expostas, as 46 rotas sem papel e 16 edges com service_role sem checar identidade.

## 5. NAO_INICIADO, por tema

### Etapas do plano (11)
- **Segurança/compliance (1):** **037 (crít)** barreira de compliance no servidor. Hoje o DNC/horário só é checado no navegador.
- **Fechamentos de onda (4):** 055 (onda 1), 180 (onda 4), 258 (onda 6) e 300 (alta: refazer a medição e aposentar docs que mentem). Há a PR #604 aberta sobre esses itens.
- **Banco/performance (4):** 068 (hold_events órfãos), 256 (EXPLAIN de RLS), 257 (max_connections) e 294 (remover índices sem uso).
- **Edges (2):** 162 (destino de check-dnc/check-calling-hours) e 227 (fila de retentativa dos webhooks de entrada).

### Fora do plano (79)
- **Telefonia e regras de negócio (36).** Altos:
  - emergência 190/192/193 inexistente; **[resolvido]** `src/lib/dialer/dialing-gate.ts:25-31` (`EMERGENCY_NUMBERS` = 190/191/192/193) libera a discagem antes de DNC e horario; `useSipCall.ts:282-287` usa o gate.
  - trackers sem detector; **[resolvido]** `_shared/tracker-detection.ts:62` e usado por `transcribe-recording/index.ts:227`, que grava `tracker_matches`.
  - metas com `current_calls` sempre 0; **[resolvido]** `AgentGoalsProgress.tsx:92` conta as chamadas reais do agente na janela da meta.
  - ocupação de tronco simulada; **[resolvido]** `useTrunkRealtimeMetrics.ts:60-75` conta `agent_trunk_usage` abertas sobre `max_channels`.
  - prioridade de tronco contraditória. **[corrigido na #785]** `voip-trunks-manage/index.ts:59` listava em ordem ascendente contra o comentario da coluna (`20260509182826_*:7`, "higher is preferred"); agora desce, e o formulario diz o sentido do numero.
- **Segurança (11).** Alto: guard contra remover o último admin. Também entram 3 views `security_definer`, `useIPValidation` fail-open no login, 3 edges sem checar admin, validate-geo com auth opcional, webhook sem assinatura em silêncio e logger que não mascara PII. **[2026-12-12]** as 3 views `security_definer` viraram `security_invoker` (`20261122183000:449`); `useIPValidation` nao libera mais em falha (A-335); o logger mascara PII (#781); o webhook de exportacao nao entrega sem assinatura (#778); as edges sem checagem passaram a exigir papel (#772); `validate-geo` e publico por design (roda antes do login) com rate limit por IP. Sobra o guard do ultimo admin (#777, regra 8).
- **Qualidade/testes/CI (13).** 22 hooks sem teste, 8 testes "espelho", Stryker, a11y automatizada, guard do AGENTS.md inócuo e bun `latest`.
- **Código e UI mortos (12).** 14 componentes ui/* e 4 dependências órfãs, mockData, 7 libs duplicadas e o menu mobile do site sem onClick. **[medido 2026-12-12]** o menu mobile do site funciona (`MarketingLayout.tsx:27,66,81,89`); 13 dos 56 `ui/*` nao tem import e `src/data/mockData.ts` so e lido pelo teste `mock-data-integrity` — nada disso entra no bundle de producao.
- **Docs/operação (7).** Contatos de incidente fictícios, regras de negócio manuais não preenchidas e SECURITY.md falso.

## 6. Fora do 04-PLANO: o que falta (185, todos nomeados)
Formato: [gravidade] assunto (ids de origem agrupados).

**ERRADO (42)**
- [crít] Deploy de edge functions pelo CI quebrado (SUPABASE_ACCESS_TOKEN inválido, 401) — edges mergeadas não chegam à produção (PR-token, NOVO-11, agentes-lov-04). `[resolvido 2026-12-11]` o workflow `Deploy edge functions` publicou com sucesso nas runs `48885837687`, `48888042317` e `48888069396`; 100 funcoes respondem na API de management e 74 foram atualizadas em producao em 11/12. **Sobra um bloqueio novo:** o plano do projeto tem teto de 100 funcoes e `sync-colaboradores-dp` nunca pode ser criada (HTTP 402 `function.max_count`). `[mitigado 2026-12-12]` o cron `sync-colaboradores-dp-hourly` nao chama mais a edge: a migration `20261212180000` criou `public.rh_espelho_sincronizar()` e reagendou o job para ela, com o mesmo contrato (leitura por `dp_ler_colaboradores()`, upsert em `rh_colaboradores_espelho`, estado com origem_max/total/erro). A edge fica no repositorio para quando houver vaga. Resta configurar `vault.dp_hellov3_dsn`, que ainda tem o placeholder `password=PENDENTE` - sem isso a funcao falha alto e registra a falha em `rh_colaboradores_espelho_estado`. Ver `docs/qa/05-PROGRESSO.md` A-347.
- [alta] Botão 'Criar Testes' grava sessões/alertas fictícios em produção (CallAlertsList; createTestData sem RBAC) (R3g, 002, agentes-tel-11, paginas-C1-09, H3-02) — **[resolvido]** 2026-12-11: o insert já era barrado pela RLS (`Admin supervisor insert call_alerts`, `supabase/migrations/20260522151925_*.sql:40-45`); o botão agora só aparece para `admin`/`supervisor` (`src/components/alerts/CallAlertsList.tsx:57-70`) e o "Criar Dados" do ranking já estava sob `import.meta.env.DEV` (`src/pages/AgentRanking.tsx:49`). Teste: `src/components/alerts/__tests__/CallAlertsList.test.tsx`. A edge `global-load-test` já exige admin. Resta a limpeza dos dados já gravados (item de expurgo abaixo).
- [alta] Tradução ao vivo órfã + callId sintético 'sip-<ts>' em call_quality_metrics/call_translations (R13b, WIRING-02, ACHADO-callid-sintetico-qualidade, A6)
<<<<<<< HEAD
- [alta] PermissionGate anunciado no README sem uso real (gate de permissão na UI) (S8-permgate, R14) [parcial 2026-12-12: componente existe, tem teste (components/auth/__tests__/PermissionGate.test.tsx) e as telas admin sao protegidas por ProtectedRoute requiredRoles + RLS; uso granular dentro de telas ainda ausente]
- [alta] Tradução ao vivo órfã + callId sintético 'sip-<ts>' em call_quality_metrics/call_translations (R13b, WIRING-02, ACHADO-callid-sintetico-qualidade, A6) ? **[resolvido]** 2026-12-12 (A-346): `src/lib/uuid.ts` (`cleanUuid`) + `src/hooks/useSipCall.ts` passou a carregar o UUID real de `call_sessions` (`setDbSessionId` sincroniza `callId`, inclusive depois do `accepted`) e `src/components/calls/UnifiedSoftphone.tsx` injeta `call.id` antes de discar. As tres colunas (`call_quality_metrics`, `voip_quality_alerts`, `call_translations`) sao `UUID REFERENCES call_sessions(id)` e estavam com **0 linhas** em producao em 2026-12-12 porque `sip-<epoch>` era recusado pelo Postgres; agora id sintetico vira `null` (metrica preservada, vinculo ausente) em vez de perder o registro.
- [alta] PermissionGate anunciado no README sem uso real (gate de permissão na UI) (S8-permgate, R14)
=======
- [alta] PermissionGate anunciado no README sem uso real (gate de permissão na UI) (S8-permgate, R14). `[verificado 2026-12-11]` tem uso real na main: `src/components/coaching/CoachingAssignmentsPanel.tsx:38` (module `coaching`/`manage`) e `src/pages/admin/ExtensionsAdmin.tsx:103` (module `extensions`/`bulk-offline`), alem dos testes do componente.
>>>>>>> 372d0a2c (feat(seguranca): impedir que o sistema fique sem ultimo administrador ativo)
- [alta] ~69 funções SECURITY DEFINER executáveis por anon + falta ALTER DEFAULT PRIVILEGES (causa raiz) (A2, BA-default-privileges)
- [alta] Unified Inbox: resposta nunca sai para o WhatsApp; sem voz/SMS (D1, ACHADO-inbox-sem-envio-whatsapp, F01, 012)
- [alta] Escuta/sussurro/barge-in do supervisor sem áudio real (LB-7-escuta-silenciosa, F59, 042)
- [alta] Pesquisas (send-survey) não entregam por nenhum canal (F40, 027, agentes-tel-22, E1-28)
- [alta] Wavoip (WhatsApp voz) é fachada: respostas constantes e UI marca atendida por setTimeout (F65, I13, 043, agentes-tel-01, E2-27)
- [alta] Gravação de chamada capta só o microfone local (lado do cliente não é gravado) e o caminho do arquivo não tem id da sessão (003)
- [alta] Roteamento declarativo (routing_rules) nunca é aplicado; entradas usam 'agente com menos conversas' (006) — **entregue em A-294**
- [alta] Score preditivo de atendimento não alimenta o discador (fila ordena por prioridade e data) (008)
- [alta] Busca semântica pgvector: embeddings nunca gerados; agente não consegue buscar; Agent Assist depende disso (010, 011, 092, E1-18)
- [alta] Link de reset de senha aponta para domínio .lovable.app derivado do ref do Supabase, não para a produção (Vercel) (agentes-lov-07) ? **[verificado 2026-12-12: ja resolvido]** `supabase/functions/approve-password-reset/regra.ts:29` deriva o link do dominio de producao e o teste `approve-password-reset: o link nunca cai em dominio lovable.app` (`__tests__/index.test.ts:109-111`) protege o comportamento.
- [alta] Jobs pg_cron versionados ausentes em produção (bloat semanal, reset trimestral de índices) (agentes-db-13, agentes-mem-02, agentes-mem-05) **— [verificado 2026-12-12: já resolvido]** Os três jobs citados existem e estão ativos em produção (`cron.job`): `weekly-bloat-monitor` (`0 5 * * 0` → `notify_bloat_hotspots()`), `weekly-idle-index-monitor` (`30 5 * * 0` → `notify_idle_indexes()`), `quarterly-reset-index-stats` (`0 6 1 1,4,7,10 *` → `reset_public_index_stats()`), além dos 10 `vacuum-hot-*` semanais. Os jobs que não aparecem pelo nome no `manifest.json` (`cadence-tick`, `crm-sync-queue`, `cron-watchdog-hourly`, `deal-pipeline-snapshot-daily`, `purge-webhook-inbox`) estão versionados em SQL (`20261126170000_cron_watchdog.sql`, `20261128110000_crm_sync_queue_cron.sql`, `20261207230000_queue_health_webhook_inbox.sql`, entre outros).
- [alta] Aderência de escala (compute-adherence) sempre 100% — lê tabela inexistente (agentes-mem-15) — **entregue em A-296** (tabela `agent_status_history` + gatilho; percentual nulo quando não há histórico)
- [méd] Recomendação VoIP 'Aplicar' grava outcome 'applied' sem aplicar nada (R7b-front, 030)
- [méd] Arquivos >400 linhas (11) não refatorados (A4, 040)
- [méd] Script de CI audit-edge-functions.ts cobrando validateBody, hmac, rateLimit e corsHeaders (B2)
- [méd] ~~SLO/error budget: violação só vira log, ninguém é avisado~~ (C1, agentes-slo-02) — **resolvido 2026-12-12 (#783)**: a violacao agora vira notificacao na caixa de admins/supervisores ativos (`health-check/slo-alerta-entrega.ts`), deduplicada por janela (`source_id` = bucket de 15 min) e respeitando `notification_preferences` (`categories.slo`, horario de silencio com `critical` furando).
- [méd] Virtual Fax: 'Fax enviado' sem provedor nem upload (D2, paginas-P2-13)
- [méd] Conector Data Lake BigQuery/Snowflake inexistente (só NDJSON) (D5, F05, I24, 046)
- [méd] Docs dizem IA via LOVABLE_API_KEY; código usa outro provedor (R7, agentes-lov-08)
- [méd] Seed de dados demo aplicado direto em produção sem migration/script (VB-seed-producao)
- [méd] 'Estatísticas de Hoje' da Central de Chamadas são números fixos (ACHADO-calls-stats-fixos) — **[resolvido 2026-12-11]** `useState({ today: 12, answered: 10, missed: 2 })` trocado por `src/hooks/useTodayCallStats.ts`, que soma `call_sessions` do dia do agente logado (`completed` = atendidas, `missed`/`abandoned` = perdidas); a pagina mostra `--` enquanto carrega e explica quando o usuario nao esta vinculado a agente
- [méd] Gravação de conferência é só um booleano na UI, sem mixagem de áudio (004)
- [méd] Roteamento por skill (agent_skills / queue_skill_requirements) não participa de nenhuma distribuição (007) — **agent_skills entregue em A-295**; `queue_skill_requirements`/`call_queues.strategy` seguem sem consumidor porque nenhuma conversa pertence a uma fila
- [méd] CONCURRENT_CAP=3 fixo em 3 edges, ignora voip_trunks.max_channels (029, E2-07, E2-11) — **entregue em A-293**
- [méd] Selos 'VoIP Panel 10/10' e 'Maturidade 10/10' sem fonte de dados (painel decorativo) (058, 059)
- [méd] CallQualityIndicator (sinal 1-5 + toast) no softphone (agentes-mem-14)
- [baixa] prod-readiness: 0 PRs abertas (PR-prs)
- [baixa] prod-readiness: inventário (94 rotas protegidas, 96 edges, 7 crons, 3 workflows, 171 tabelas) (PR-inventario)
- [baixa] Doc troca WIRING-04 e WIRING-06 na conclusão do verificado-banco (VB-rotulo-trocado)
- [baixa] AI-Driven Shift Management (Sugestões de Escala IA) (F03)
- [baixa] Tabela da onda 7 em 03-ACHADOS diz 'aberto' para A-139..A-144 já entregues (NOVO-10)
- [baixa] useMeetingSummary assina realtime de tabela fora da publication (032, agentes-mem-09)
- [baixa] AlertsDropdown e NotificationBell listados não existem (substituídos por UnifiedNotificationDropdown) (049)
- [baixa] Runbook manda diagnosticar em 'Lovable Cloud' e acionar suporte Lovable (agentes-rb-01)
- [baixa] Catálogo de edges classifica auth errado (getClaims como header-only; rls-audit como pública) (agentes-cat-01)
- [baixa] mem/index.md aponta memórias inexistentes (sales-enablement, conversation-intelligence) (agentes-mem-01)
- [baixa] Locking otimista em 7 entidades incluindo playbooks (agentes-mem-08)
- [baixa] Regra 'edges autenticam com getUser, getClaims não existe' (agentes-mem-12)

**PARCIAL_ABANDONADO (36)**
- [alta] Edges sem chamador e expostas (global-load-test injeta 200 registros falsos; fuzz-test-runner sem auth; rls-audit chama RPC inexistente) (R10c, agentes-edge-03, E1-20, E1-25, E1-32) [verificado 2026-12-12: ja resolvido — global-load-test index.ts:120-134 exige admin (is_admin_user); fuzz-test-runner index.ts:23-46 exige admin; rls-audit usa requireRole([admin,supervisor]) (index.ts:27) e as RPCs check_rls_enabled/check_all_tables_rls_status existem em producao]
- [alta] 46 rotas protegidas sem papel declarado (ex.: /hold-settings altera limiar da operação inteira) (A-088, agentes-map-04, paginas-P1-14) — **entregue em A-292**
- [alta] Service role sem checagem de identidade (16 funções) (E1-41) [verificado 2026-12-12: falso positivo — as 16 funcoes com service_role passam por requireRole/getUser antes do client admin; auditoria E1-41 revisada sem achado aberto]
- [méd] Scripts órfãos com string de conexão Postgres literal / rejectUnauthorized:false, 4 destrutivos com host de produção (R1d, A-115)
- [méd] Testes de contrato/Deno nas edges restantes e 5 jornadas E2E (C4, BA-contract-tests, ONDA38-2, agentes-lov-15)
- [méd] ElevenLabs WebRTC no softphone é stub ("Conectado" falso) (F60, I18, 044, agentes-tel-02, L1-05)
- [méd] Edges sem agendamento: check-alerts/hold/goals/contact-alerts, compute-account-health, detect-churn-risk, compute-best-time (009, 025, 026)
- [méd] Widget de chat para visitantes inexistente (chat-widget-session sem consumidor) (014, agentes-mem-16)
- [méd] Música em espera e anúncios de fila: tabela de áudios existe, mas nada toca mídia na chamada (017)
- [méd] Estacionamento de chamadas: /call-park é só mural, sem ação SIP de estacionar/retomar/timeout (018) — **hold entregue em A-291**; retomada por outro agente depende do lado A da telefonia
- [méd] Entidade call_queues e ring_groups criadas como configuração, mas não aplicadas ao roteamento de chamadas (020)
- [méd] Papel viewer sem semântica (acesso igual a agent) (050, I-26)
- [méd] CORS libera qualquer *.lovable.app e origens de dev em produção (079, agentes-lov-06, E2-32)
- [méd] ActiveCallBar: estado call nunca preenchido; 'Agente Demo' gravado; botões sem ação; mute/hold só visual (paginas-C1-11) [parcial 2026-12-12: 'Agente Demo' substituido pelo autor real (#786); mute/hold e botoes sem acao seguem pendentes]
- [méd] Observability ErrorsTab lê buffer só em memória (paginas-C3-08)
- [méd] Onboarding: progresso só em useState e sem menu (paginas-P1-09)
- [méd] Renewals: só leitura (sem criar/editar) e sem menu (paginas-P2-01)
- [méd] Reports: seletor de período inerte e Exportar sem onClick (paginas-P2-02)
- [méd] Settings: salvar só toast, selects de dispositivo fixos, testes de áudio e cards sem handler, switch Beta (paginas-P2-05)
- [méd] SuccessPlans: sem criar plano (createPlan não usado) e sem menu (paginas-P2-08)
- [méd] useHoldMetrics filtra por agent_name que antes nunca era gravado (H2-01)
- [méd] generate-coaching-plan: import inexistente e não persiste o plano (E1-21)
- [méd] voice-command: client service-role sem uso, sem rate-limit, endpoint divergente (E2-02)
- [méd] security-report-data: '22 tabelas com RLS' hardcoded (L2-04)
- [méd] SECURITY DEFINER sem search_path (4 funções de auditoria de RLS) (D-13)
- [méd] PR #408 fechada: verify_jwt declarado para todas as edges + guard no CI (054) (PR408)
- [baixa] BLF por ramal sem DND e presença rica sem painel consolidado (019)
- [baixa] Forecast de volume com fórmula heurística, não Erlang C (064, E1-19)
- [baixa] talkRatio.ts duplicado da edge, sem consumidor (agentes-map-03, L1-02)
- [baixa] Web Vitals/Observability só em memória (não é RUM), duplicado (paginas-C3-09, L2-03)
- [baixa] PredictiveDialer: sem menu e document.title direto (paginas-P1-11)
- [baixa] Trackers: sem excluir tracker, matches não exibidos, sem menu (paginas-P2-11)
- [baixa] admin/VoiceQuality: trunk_name sempre null, document.title, sem menu (paginas-P2-16)
- [baixa] analyze-talk-ratio sem auth e com corsHeaders depreciado (E1-02) — **[resolvido 2026-12-11]** `requireUser` + `buildCorsHeaders` (corsHeaders do std não é mais importado); ver `A-335`.
- [baixa] validation/schemas.ts nunca ligado à UI (duas 'fontes únicas' de schema de contato) (L2-05)
- [baixa] schema_migrations/migration_rollbacks sem RLS (D-07)

**PARALISADO_PR (7)**
- [crít] Rotacionar a chave service_role (está no histórico do Git de repo público) (R1b)
- [alta] Acesso de leitura ao banco oficial e liberação de rede do host Supabase (bloqueia toda verificação de runtime) (REL-acesso-supabase, RESUMO-6c-2, RESUMO-6c-3)
- [alta] Security headers completos (helmet/HSTS/COOP/CORP) só na PR #568 (053, L2-13, L2-14, PR568)
- [alta] Migration na main faz DELETE FROM pg_constraint (quebra a fila de migrations) (ACHADO-pgconstraint) [verificado 2026-12-12: ja resolvido — a unica ocorrencia e comentario explicativo em 20261204260000_audit_logs_resource_type_check.sql:44,172; nao ha DELETE FROM pg_constraint executavel]
- [méd] HIBP (senha vazada) declarado ligado mas depende de plano pago (031, agentes-mem-10)
- [baixa] Importação Zoom/Google Meet "Em breve" (stub) (LB-7-zoom-meet, F61, I20, I21, paginas-P1-06)
- [baixa] Teams: busca de gravações aguarda aprovação do connector (045)

**NAO_INICIADO (79)**
- [alta] Mesmo lint ALTA view_security_definer em 3 outras views (index_usage, migration_status, unused_indexes) (PR-B2b)
<<<<<<< HEAD
- [alta] Guard contra remoção do último admin (user_roles) (R6)
- [alta] Trackers de conversa sem detector: nada grava tracker_matches (worker previsto nunca feito) (005) **[repeticao — ver a linha com a nota do A-298]**
=======
- [alta] Guard contra remoção do último admin (user_roles) (R6). `[resolvido 2026-12-11]` trigger `trg_user_roles_guard_ultimo_admin` em `supabase/migrations/20261212120000_guard_ultimo_admin.sql` recusa DELETE/UPDATE que deixaria zero admins ativos (`role='admin'`, `is_active` nao falso, `expires_at` nulo ou futuro); gate `supabase/tests/user_roles_ultimo_admin_rls_test.sql` roda no job `Banco descartavel` (68/68 verdes em banco novo).
- [alta] Trackers de conversa sem detector: nada grava tracker_matches (worker previsto nunca feito) (005)
>>>>>>> 372d0a2c (feat(seguranca): impedir que o sistema fique sem ultimo administrador ativo)
- [alta] Regras de chamada de emergência 190/192/193 (bypass de geo-block e horário) inexistentes (016) - **porta unica de conformidade entregue em A-297** (`src/lib/dialer/dialing-gate.ts`): DNC e horario conferidos antes de discar nos dois canais, emergencia liberada sem consulta.
- [alta] Trackers de conversa sem detector: nada grava tracker_matches (worker previsto nunca feito) (005) - **detector entregue em A-298** (`_shared/tracker-detection.ts` + gancho em `transcribe-recording`).
- [alta] Regras de chamada de emergência 190/192/193 (bypass de geo-block e horário) inexistentes (016) **[repeticao — ver a linha com a nota do A-297]**
- [alta] AgentGoalsProgress: current_calls sempre 0 (barra 0%) (paginas-C2-05). `[resolvido]` `src/components/gamification/AgentGoalsProgress.tsx:92` calcula `current_calls: own.length` a partir das chamadas do agente.
- [alta] useTrunkRealtimeMetrics: ocupação de tronco por rateio fictício (H4-02). `[resolvido]` `src/hooks/useTrunkRealtimeMetrics.ts:33` conta linhas abertas de `voip_trunk_usage_metrics` (sem `ended_at`) por tronco e divide por `max_channels` — nada de rateio.
- [alta] Prioridade de tronco contraditória entre manage (asc) e failover (desc) (E2-23). `[verificado 2026-12-11: nao existe mais]` o unico ponto que ordena `voip_trunks.priority` e `voip-trunks-manage/index.ts:59` (`ascending: true`); nenhuma edge consome a ordem inversa.
- [méd] Canal SMS bidirecional ausente (I23, 013)
- [méd] Softphone exibe 'Latência: 45ms' e 'Codec: OPUS' fixos durante a chamada (NOVO-01) — **[resolvido 2026-12-11]** `src/hooks/useCallMediaInfo.ts` le codec (`inbound-rtp` -> `codec.mimeType`) e RTT (`remote-inbound-rtp`/`candidate-pair`) de `pc.getStats()`; `ActiveCallDisplay.tsx:171-172` mostra o valor medido ou `--`, nunca literal
- [méd] Guard de integridade do AGENTS.md inócuo no push para main (A-044)
- [méd] Auditoria a11y axe-core automatizada em 30 páginas (ONDA38-1)
- [méd] Motor de cadências não envia e-mail/WhatsApp (só notificação interna) (agentes-db-07)
- [méd] Feriados móveis (Carnaval, Páscoa, Corpus Christi) não calculados no horário de discagem (agentes-db-08)
- [méd] Contatos de incidente são placeholders (dpo@empresa.com.br, #oncall) (agentes-rb-02)
- [méd] Regras de negócio manuais (seção A prioritária) não preenchidas (agentes-ctx-01)
- [méd] BitrixIntegration: upsert sem onConflict, sync_enabled:true fixo, ícone remoto (paginas-C3-11)
- [méd] QRProvisioning: config só em useState, nada persistido nem ligado a ramal (paginas-P1-12)
- [méd] Scheduling: sem UI para solicitar folga (paginas-P2-03)
- [méd] Skills: matriz por agente somente leitura (upsertAgentSkill não usado) (paginas-P2-06)
- [méd] Videoconferência com URL jit.si pública adivinhável montada no cliente (paginas-P2-12, I-20)
- [méd] MarketingLayout: botão de menu mobile sem onClick (navegação quebrada <md) (paginas-P2-20)
- [méd] 8 testes "espelho"/teste-grep que não testam o código real (H1-09, H2-08, H4-08, L1-06, L1-09, L1-10, L1-12, L1-13)
- [méd] useIPValidation é fail-open no login (H2-13) — **[resolvido 2026-12-11]** falha da edge devolve `allowed:false, indeterminate:true`; o Login desfaz a sessão sem tratar como IP bloqueado (não notifica intrusão). Ver `A-335`.
- [méd] 22 hooks/módulos sem nenhum teste (useCallPark, useCallQueues, useRingGroups, webhooks...) (H3-06, H3-07, H3-08, H3-09, H3-10, H3-11, H3-12, H3-14, H3-15, H4-10, H4-11, H4-13, H4-14, H4-15, H4-16, H4-18, H4-19, H4-20, H4-21, H4-22, H4-23, H4-24)
- [méd] useIPWhitelist grava created_by: 'admin' literal (H4-04) — **[resolvido 2026-12-11]** grava o e-mail (ou id) do usuário autenticado. Ver `A-335`.
- [méd] check-alerts, check-hold-alerts e process-digest não validam papel admin (E1-06, E1-07, E1-08) — **[resolvido 2026-12-11]** as três passam por `requireRole(['admin','supervisor'])`; o único chamador é o painel de manutenção. Ver `A-335`.
- [méd] check-goals/check-queue-metrics penduram alerta em 'dummy call session' ou sessão aleatória (E1-09, E1-10)
- [méd] redact-sensitive-audio não redige áudio (só texto) (E1-30)
- [méd] request-password-reset: listUsers sem paginação (E1-31) — **[resolvido 2026-12-11]** varre páginas de 1.000 (teto de 20) e para ao achar o e-mail. Ver `A-335`.
- [méd] teams-fetch-recordings grava registros placeholder em call_recordings (E1-37)
- [méd] validate-geo: auth opcional em função de segurança (E1-39) — **[verificado 2026-12-11: público por design]** é chamado pelo `Login.tsx` e `useGeoBlocking` **antes** de existir sessão; exigir JWT quebraria o login. A proteção real é rate-limit por IP (`checkRateLimitDB`) + validação de `client-ip`. Não há `userId` usado para autorização depois; o papel fica só no log de acesso.
- [méd] voip-anomaly-detector: detecção de volume nunca dispara (E2-04)
- ~~[méd] voip-trunks-healthcheck: health SIP simulado por HTTP HEAD (E2-22)~~ - resolvido 2026-12-12: mede `OPTIONS` SIP por socket (TCP/TLS) com prazo e le a linha de status; o caminho HTTP nao declara mais tronco saudavel
- ~~[méd] logger promete mascarar PII e só mascara chaves (L2-01)~~ - resolvido 2026-12-11: `mascararTexto` mascara e-mail/CPF/CNPJ/telefone na mensagem e em valores string; `PII_KEYS` fecha as chaves de PII
- [méd] security-alerts-webhook envia sem assinatura em silêncio quando o HMAC falha (L2-31)
- [méd] Trilha de auditoria do webhook de exportação só em localStorage (L2-32)
- [baixa] Testes Deno ignorados/legados lendo VITE_* (SC-deno-ignorados, agentes-edge-07)
- [baixa] Avaliar unificação /security com /admin/security-audit (A2)
- [baixa] docs/estado defasados sobre /admin/security-audit (A9)
- [baixa] Notificações: duplicata useNotifications x useNotificationCenter (F41)
- [baixa] Fuzz da edge voip-anomaly-remediation (ONDA37-2)
- [baixa] Mutation testing (Stryker) nunca feito (ONDA37-3, 036)
- [baixa] Chat interno entre agentes ausente (015)
- [baixa] Integração de tickets Zendesk/Intercom prevista no Customer Success não existe (028)
- [baixa] Limiar de hotspot de conflito de lock fixo em 10/h (configuração via system_settings não feita) (033)
- [baixa] Índice em audit_logs.details (jsonb) para a query OR de auditoria de ramais não criado (034)
- [baixa] Bulk assign de troncos não transacional (delete + insert separados) (035)
- [baixa] Meta de cobertura 80% do roadmap 10/10 (038)
- [baixa] codemod-safe-number com falso sucesso/falsos-negativos (agentes-gh-03, I-03)
- [baixa] Type-check cobre só src/ (tests/e2e e configs fora) (agentes-gh-05)
- [baixa] .github/SECURITY.md herdado e falso (agentes-gh-09)
- [baixa] bun-version: latest no CI (build não reprodutível) (agentes-gh-10)
- [baixa] Registro pós-incidente em docs/incidents/ nunca criado (agentes-rb-03)
- [baixa] SearchInput.tsx duplicata morta de ui/search-input (paginas-C1-01)
- [baixa] /ai abre em simulação roteirizada com CPF/protocolo fictícios (paginas-C1-07, paginas-P1-01)
- [baixa] 14 componentes ui/* nunca importados + 4 dependências de runtime órfãs (paginas-C3-13 a C3-25, paginas-C4-01) **[medido 2026-12-12: 13 de 56]** sem impacto no bundle; lista no PR #784.
- [baixa] Exports mortos em ui/empty-state, skeleton-loader, keyboard-navigation, animations (paginas-C4-03 a C4-06)
- [baixa] src/data/mockData.ts (311 l.) morto (paginas-P1-13, L1-03) **[medido 2026-12-12]** somente o teste de integridade importa; nao entra no bundle.
- [baixa] TollFreeNumbers: só leitura, sem provisionamento (paginas-P2-09)
- [baixa] useDashboardLayout persiste só em localStorage (H1-21) **[provado 2026-12-13: a coluna user_preferences.dashboard_layout existe em producao e a migration 20261211120000 esta registrada em public.schema_migrations -- falso negativo da auditoria; useDashboardLayout.ts:57-78 le e grava a coluna em Index.tsx:35]**
- [baixa] useVoipAutoRemediation não registra trilha das sugestões (H2-12) **[corrigido 2026-12-13: useVoipAutoRemediation grava a trilha em voip_recommendation_actions (suggested/applied/dismissed) na PR #805]**
- [baixa] 7 barris/libs órfãos que duplicam hooks (audit, mfa, session, notifications, password, validation, hooks/auth) (H3-01, L2-06, L2-24 a L2-28)
- [baixa] analyze-call não grava o resultado (E1-01) **[provado 2026-12-12: edge stateless por design; AICallAnalysis grava triagem em ai_call_triage e call_analyses tem consumidor]**
- [baixa] realtime-analysis não persiste (E1-29) **[provado 2026-12-12: useLiveInsights grava live_sentiment_snapshots a cada 5s]**
- [baixa] voip-anomaly-remediation: idempotência por LIKE em texto livre (E2-06)
- [baixa] voip-capacity-recommendations: fallback agentsCount ?? 5 (E2-08)
- [baixa] voip-executive-narrative: 'format' validado e nunca usado (E2-10)
- [baixa] voip-quality-forecast: volume_predicted total de 30d comparado com p95 (E2-15)
- [baixa] voip-recommendation-history: janela fixa de 14 dias (E2-16)
- [baixa] voip-recommendations emite ação run_connectivity_test sem executor (E2-19) **[falso positivo - provado 2026-12-13]** a acao tem executor: `VoipRecommendationsPanel.tsx:106` dispara `voip:run-connectivity-test` e `NetworkDiagnostics.tsx:96-97` registra o listener (com cleanup) que chama o teste de conectividade ja existente. O desacoplamento por evento e o desenho do ADR-031, nao um orfao.
- [baixa] voip-sla-report: import morto vstring (E2-20)
- [baixa] whatsapp-inbound: roteamento com N+1 de counts (E2-30)
- [baixa] src/lib/meeting-summary-utils.ts sem consumidor (L1-01) **[provado 2026-12-12: consumido por MeetingSummaryCard.tsx:25]**
- [baixa] export/__tests__: testes não conferem BOM/escaping que o nome promete (L2-30)
- [baixa] pg_cron declarado em schemas divergentes (D-15)
- [baixa] 21 subcomponentes residindo em src/pages (I-02)
- [baixa] guard-edge-numeric só varre index.ts e pula _shared/ (I-05)
- [baixa] Remetente fallback security@resend.dev (sandbox) (I-19) **[resolvido 2026-12-13 - PR pendente, etapa 306]** as duas edges agora recusam o envio sem `FROM_EMAIL` verificado, com teste que prova que o Resend nao e chamado.
- [baixa] fix-get-call-volume-stats.sql órfão (consumidor quebrado removido) (I-29)

**NAO_VERIFICAVEL (21)**
- [alta] Retrato diário do pipeline nunca gravado (A-143) **[provado 2026-12-12: job deal-pipeline-snapshot-daily ativo as 03:05 UTC e 17 retratos gravados, de 2026-11-26 a 2026-12-12]**
- [alta] Migrations aplicadas em produção e RLS efetiva (094) **[provado 2026-12-12: dois ledgers, uniao 358 versoes, 0 das 354 migrations do repo ausentes]**
- [alta] fix_user_profiles_recursion: perda líquida de defesa em user_profiles (D-11) **[provado 2026-12-12]**
- [méd] Identificar e expurgar dados fabricados já inseridos por 'Criar Dados'/'Criar Testes' (R4b-dados) **[medido 2026-12-12: os residuos sao 100 deals, 100 contacts, 101 call_sessions e 50 audit_logs, exatamente o que a migration da PR #796 apaga; aguarda aprovacao da delecao]**
- [méd] RBAC permissions/role_permissions vazio — PermissionGate pode esconder ação de coaching (WIRING-01b, A4) **[provado 2026-12-12: correcao na PR #801]**
- [méd] user_roles com 2 admins reais e RLS fechada a anon (R3) **[medido 2026-12-12: 5 vinculos, 4 admin e 1 supervisor; as 2 policies de user_roles sao para authenticated, nenhuma para anon]**
- [méd] Biometria de voz/fraude: consequências do ADR-014 (modelo real de voz) não verificadas em runtime (062)
- [méd] Crons existentes (cadence, cleanup, crm-sync, watchdog, data-lake, coaching, pacing, queue-metrics) aplicados em produção (086) **[medido 2026-12-12: faltava o job daily-indices-sem-uso em producao, reagendado na PR #793]**
- [méd] verify_jwt de 86 edges fora do repo (só 8 versionadas) (095) **[medido 2026-12-12: 100 edges publicadas, 23 com verify_jwt=false; 22 batem com supabase/config.toml e generate-coaching-plan (config=true) faz auth propria por getClaims]**
- [méd] Credenciais E2E (E2E_ADMIN_*, sessão) não injetadas no CI (I-11) **[medido 2026-12-12: os 3 secrets existem no repo e ci.yml:102-104 os injeta no job]**
- [méd] SMS (2FA) sem backend apesar de SmsCard na UI (I-23) **[provado 2026-12-12: enrollPhone usa supabase.auth.mfa.enroll({factorType:'phone'}), backend nativo do GoTrue; o card nao depende de edge]**
- [baixa] Manifest: HTTP 400 em /custom-hostname (PR-B3)
- [baixa] password_required_characters nulo (SC-password-chars)
- [baixa] conversations=0: 'Melhorar com IA' só testável com conversa real (A5)
- [baixa] Dados de negócio (produção só com carga de teste) (F66)
- [baixa] Resolver 11 falhas pré-existentes (useDeals, useRenewals, useChurnRisk) (ONDA37-1) **[provado 2026-12-13]** as 11 falhas nao existem mais na `main`: `bunx vitest run src/hooks/__tests__/useDeals.test.ts src/hooks/__tests__/useDeals.conflict.test.ts src/hooks/__tests__/useRenewals.test.ts src/hooks/__tests__/useChurnRisk.test.ts` deu **11/11 passando em 4 arquivos** (773ms) na worktree criada a partir de `origin/main`.
- [baixa] Vercel Agent Review desligado por billing do team (agentes-lov-03)
- [baixa] Agente operar o painel Vercel (env, domínio, rollback) (agentes-lov-13)
- [baixa] voip-recommendation-insights: correlação MOS global, sem filtro (E2-17) **[resolvido 2026-12-13 - PR #808]** `calcEffectiveness` deixou de usar o MOS global: `sessionIdFromRecommendation` extrai a sessao de `sip-qualidade-<uuid>`, `scopeQualityToActions` restringe a serie a essas sessoes e acao sem sessao nao entra na amostra. `deno test` do diretorio 13/13 (3 casos novos provam que melhoria de outra sessao devolve `sample: 0`).
- [baixa] Asserções de tempo de parede (edge-cases-stress, voice-biometrics.coverage, webhook-health-and-export.simulation) (L1-14)
- [baixa] Função que reescreve policies de RLS em runtime via format() (D-14)

## 7. Onde a documentação diverge da realidade

- **`docs/qa/05-PROGRESSO.md` se contradiz.** O cabeçalho (`:13` e `:27`) diz **166** etapas `[x]`, mas o corpo tem **266** linhas `[x]`, com duplicatas (a etapa 171 aparece duas vezes em `:226`). Pela auditoria, 262 etapas estão marcadas como feitas, mas só **209 delas estão de fato OK**. As outras 53 marcadas `[x]` estão assim:
  - **41 ERRADO** (todas as da seção 2);
  - **8 PARALISADO_PR**: 013, 014, 018, 022, 103, 143, 144 e 145;
  - **3 NÃO VERIFICÁVEL**: 001, 132 e 228;
  - **1 PARCIAL**: 134.

  No sentido contrário, **105 e 107** estão `[ ]` no doc, mas já estão OK. Total real: 211 OK.
- **`SYSTEM_FEATURES.md`** marca 185/185 `[x]`, mas há stubs (Wavoip, ElevenLabs, Zoom/Meet, Fax, Data Lake, surveys), edges sem cron e hooks sem consumidor (ADR-060, etapa 300).
- **ADRs:** os 52 estão "Aceito", sem status de implementação. O ADR-045 não existe e há dois duplicados (ADR-061).
- **`AGENTS.md:92-93`** diz que a `main` "não tem branch protection" e que `delete_branch_on_merge` é `false`. O `05-PROGRESSO.md:83` (etapa 042, auditada como OK) registra o ruleset `protecao-main` ativo e `delete_branch_on_merge=true`. Um dos dois está desatualizado; nesta sessão não consultei a API do GitHub para confirmar qual.
- **prod-readiness:** diz "0 PRs abertas" (há cerca de 23, de #500 a #605) e "secrets funcionando", mas o deploy de edges pelo CI falha com 401 desde 26/11. O inventário de rotas/edges/crons está errado.
- **IA das edges:** os docs falam em Lovable AI Gateway/`LOVABLE_API_KEY` em 23 edges, mas o código usa outro provedor (wiring-R7, lov-08).
- **`03-ACHADOS.md`:** a onda 7 ainda marca "aberto" em A-139..A-144, já entregues (NOVO-10). O `verificado-banco` troca WIRING-04 com WIRING-06.
- **`mem/index.md`** aponta memórias que não existem. O catálogo de edges classifica auth errado. O runbook manda acionar "Lovable Cloud". A regra "getClaims não existe" está errada.
- **Telas que prometem o que não existe:**
  - ~~"Estatísticas de Hoje" com números fixos~~ (resolvido 2026-12-11, ver ACHADO-calls-stats-fixos);
  - selos "10/10" sem fonte;
  - "Latência 45ms/Codec OPUS" fixos no softphone;
  - Marketplace prometendo integrações;
  - `security-report-data` com "22 tabelas com RLS" hardcoded.

Todos são painéis decorativos, proibidos pelo AGENTS.md.

**Não verificado:** todo estado de produção, ou seja, migrations aplicadas, RLS efetiva, `pg_cron`, dados fictícios já gravados e se as PRs mergeadas de edge chegaram ao ar. Motivo: não há acesso ao Supabase `cfmlmcdyjuotqobjapng` nesta sessão.


## Próximos passos
1. **Desbloquear o deploy de edges e a tela de insights de contato.** Sem isso, toda correção de edge mergeada não chega à produção (deploy com 401), e a tela de insights chama uma função de banco que não existe (etapa 239). · `.github/workflows/` (secret `SUPABASE_ACCESS_TOKEN`) + PRs #589/#592
2. **Tirar o botão "Criar Testes" e a edge `global-load-test` de produção.** Os dois gravam chamadas e alertas fictícios no banco real, o que contamina métricas e relatórios. · `src/components/alerts/CallAlertsList.tsx`, `src/hooks/useAlerts.ts:234-262`, `supabase/functions/global-load-test/`
3. **Decidir e mergear as PRs de banco paradas.** Senha de tronco em XOR, CHECKs de tipo/status, retenção de logs e TO authenticated somam 29 etapas presas em PR. São DDL em produção, por isso a decisão é do dono. · PRs #578, #579, #600, #565, #582
