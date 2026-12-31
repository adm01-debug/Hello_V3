# Onda 5: Base: banco, esteira, publicação e testes

Objetivo: erro é pego antes de chegar ao usuário e correção mergeada chega à produção. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E118 · Fechar os furos dos dois guards de conversão numérica

- **Rastreio:** FP-134, FP-162 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E115, E116, E117, E119, E120
- **Objetivo de negócio:** Número inválido vindo de fora não entra nas contas sem o CI perceber.
- **Tipo:** ci · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** codemod-safe-number.mjs --check dá sucesso com parseInt(x, 16) (:136-141) e para de ler após apóstrofo em texto JSX. guard-edge-numeric.mjs:45-58 só lê index.ts e pula _shared, mas 31 edges têm a lógica em handler.ts desde 27/12. Há Number() cru em routing-rules.ts:173, ip-range.ts:25, scorecard.ts:54 e sip-health.ts:59.
- **Escopo, fazer:**
  1. No codemod, base diferente de 10 e apóstrofo em JSX passam a reprovar no --check.
  2. No guard, varrer todo .ts de edge fora de testes, inclusive handler.ts e _shared, exceto _shared/promo-tarefas (cópia protegida).
  3. Em cada ocorrência nova, usar parseNumericSafely ou marcar safe-numeric-ok com o motivo.
  4. Cobrir os casos em guard-edge-numeric.test.ts e em um teste novo do codemod.
- **Escopo, NÃO fazer:** Não mudar o resultado das contas em _shared nem tocar em _shared/promo-tarefas.
- **Arquivos/objetos esperados:** `scripts/codemod-safe-number.mjs`; `scripts/guard-edge-numeric.mjs`; `src/lib/__tests__/guard-edge-numeric.test.ts`; `src/lib/__tests__/codemod-safe-number.test.ts` (novo); `supabase/functions/_shared/routing-rules.ts`; `supabase/functions/_shared/ip-range.ts`; `supabase/functions/_shared/scorecard.ts`; `supabase/functions/voip-trunks-healthcheck/sip-health.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Arquivo de prova com parseInt("ff", 16) → codemod --check sai com 1
  - [ ] node scripts/guard-edge-numeric.mjs --check → 0 violações e mais de 200 arquivos lidos (hoje 100)
  - [ ] deno test -A supabase/functions/_shared/ → 0 falhas
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Inventário atualizado: FP-134, FP-162 → resolvido (E118)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy.
- **Rollback:** git revert; se republicou edge, publicar de novo a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E119 · Ligar o guard de contrato das edges ao CI e cobrar limite de uso no auditor

- **Rastreio:** FP-019, ET-283 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E117, E118, E120, E121, E122
- **Objetivo de negócio:** Função nova sem validar o que recebe ou sem limite de uso não entra em produção.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** check-contratos-edge.mjs já exige schema Zod e teste nas 61 edges que leem corpo (0 pendência em 31/12), mas ci.yml não o chama: a PR #932 fazia isso e foi fechada sem merge em 31/12. O auditor lê só index.ts e não vê as 31 edges com handler.ts; não cobra limite de uso e acusa 5 avisos falsos R7, pois AI_CHAT_URL vem de _shared/ai-gateway.ts:6.
- **Escopo, fazer:**
  1. Em PR nova, aproveitar o passo da #932 (`git fetch origin pull/932/head`): ci.yml rodando node scripts/ci/check-contratos-edge.mjs --check.
  2. No auditor, ler index.ts + handler.ts de cada edge.
  3. Regra R12 (error): verify_jwt = false no config.toml sem limite de uso, token de rotina, sessão ou assinatura.
  4. Na R7, resolver constante importada de _shared quando for URL literal; o que já existir vai ao baseline com motivo.
- **Escopo, NÃO fazer:** Não descrever em texto público o que a R12 apontar: citar só a regra e tratar na etapa de segurança.
- **Arquivos/objetos esperados:** `.github/workflows/ci.yml`; `scripts/ci/check-contratos-edge.mjs`; `scripts/audit-edge-functions.ts`; `scripts/audit-edge-baseline.json`; `supabase/config.toml`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] grep -n "check-contratos-edge" .github/workflows/ci.yml → 1 linha
  - [ ] Edge de prova com await req.json() sem schema → node scripts/ci/check-contratos-edge.mjs --check sai com 1
  - [ ] bun scripts/audit-edge-functions.ts na main → 0 erro novo e 0 aviso R7-ssrf de AI_CHAT_URL
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Inventário atualizado: FP-019, ET-283 → resolvido (E119)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** git revert da PR; nada muda no banco.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E120 · Responder 400, e não 500, quando chatbot-respond recebe corpo quebrado

- **Rastreio:** OBS-P07-90 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E117, E118, E119, E121, E122
- **Objetivo de negócio:** Pedido malformado deixa de aparecer como falha do sistema nos alertas e nas telas.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A PR #934 (27/12) corrigiu 10 das 11 edges com invalidJsonResponse. Sobrou chatbot-respond/index.ts:29, que faz (await req.json()) e lê raw.conversation_id em seguida: corpo "{" ou null cai no catch geral e vira 500. O contrato.test.ts dela não cobre corpo que não é JSON.
- **Escopo, fazer:**
  1. Ler o corpo em try/catch e devolver invalidJsonResponse(cors), como em send-notification/index.ts:51.
  2. Tratar null e lista antes de ler os campos, mantendo o 400 próprio de campo ausente.
  3. Em contrato.test.ts, somar corpo ausente, "{", null e lista.
- **Escopo, NÃO fazer:** Não mudar o 400 BAD_REQUEST de conversation_id e user_message: o chat do site depende dele.
- **Arquivos/objetos esperados:** `supabase/functions/chatbot-respond/index.ts`; `supabase/functions/chatbot-respond/__tests__/contrato.test.ts`; `supabase/functions/_shared/contract.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] deno test -A supabase/functions/chatbot-respond/ → 0 falhas, com os 4 casos novos em 400
  - [ ] POST local com corpo "{" → 400 e code INVALID_JSON
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: POST em chatbot-respond com corpo "{" → 400 com code INVALID_JSON
  - [ ] Inventário atualizado: OBS-P07-90 → resolvido (E120)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert e republicar chatbot-respond.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E121 · Padronizar o erro das edges: mensagem genérica, código e rastreio

- **Rastreio:** ET-050, ET-213 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E118, E119, E120, E123, E124
- **Objetivo de negócio:** O usuário recebe erro útil, e o detalhe interno fica só no registro.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - internalErrorResponse (_shared/errors.ts) existe, mas repassam texto cru: compute-adherence, compute-best-time, compute-deal-health, forecast-deals, score-call, teams-fetch-recordings, voip-diagnostic-voice-qa, ocr-virtual-fax, notify-blocked-ip, notify-new-device e webauthn-authenticate. login-attempt:111 passa req no lugar do erro e sem CORS.
  - Os erros de validação já saem no formato único { code, message, fields } (_shared/contract.ts, #931 e #934). Em 23 edges, outros erros (sem login, sem permissão, não achado, falha do terceiro) ainda mandam só { error }: check-dnc, check-calling-hours, compute-best-time, forecast-deals, ldap-sync, score-call, webauthn-challenge e as demais em arquivos.
- **Escopo, fazer:**
  1. Usar internalErrorResponse(err, id, cors) nos 500 dessas edges; detalhe do terceiro vai só para o log.
  2. Em login-attempt, passar o erro real e buildCorsHeaders(req).
  3. Em webauthn-authenticate, manter 400 com frases próprias para erro previsto e 500 genérico para o resto.
  4. Conferir as telas que liam a mensagem antiga com grep em src.
  5. Listar com grep, em index.ts e handler.ts, os json({ error: ... }) e JSON.stringify com error e sem code nas 23 edges.
  6. Somar code (UNAUTHORIZED, FORBIDDEN, BAD_REQUEST, NOT_FOUND, UPSTREAM_UNAVAILABLE), mantendo error com o mesmo texto.
  7. Cobrir o caso em edgeError com um teste por código.
- **Escopo, NÃO fazer:** Não mudar status 401, 403 e 404 nem as mensagens de validação que orientam o usuário. Não remover a chave error nem mudar status: telas e testes atuais dependem deles.
- **Arquivos/objetos esperados:** `supabase/functions/compute-adherence/index.ts`; `supabase/functions/compute-best-time/index.ts`; `supabase/functions/compute-deal-health/handler.ts`; `supabase/functions/forecast-deals/index.ts`; `supabase/functions/score-call/index.ts`; `supabase/functions/teams-fetch-recordings/index.ts`; `supabase/functions/voip-diagnostic-voice-qa/index.ts`; `supabase/functions/ocr-virtual-fax/handler.ts`; `supabase/functions/notify-blocked-ip/index.ts`; `supabase/functions/notify-new-device/index.ts`; `supabase/functions/webauthn-authenticate/index.ts`; `supabase/functions/login-attempt/index.ts`; `supabase/functions/auto-scorecard/index.ts`; `supabase/functions/check-calling-hours/index.ts`; `supabase/functions/check-dnc/index.ts`; `supabase/functions/data-lake-flush/index.ts`; `supabase/functions/embed-kb-article/index.ts`; `supabase/functions/fuzz-test-runner/index.ts`; `supabase/functions/generate-coaching-plan/index.ts`; `supabase/functions/generate-coaching-track/index.ts`; `supabase/functions/ldap-sync/handler.ts`; `supabase/functions/score-call-attempt/index.ts`; `supabase/functions/transcribe-recording/index.ts`; `supabase/functions/voip-trunks-manage/handler.ts`; `supabase/functions/wavoip-call/index.ts`; `supabase/functions/webauthn-challenge/index.ts`; `supabase/functions/webhook-handler/handler.ts`; `src/lib/edgeError.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] grep -nE "error: (String\(|\w*[eE]rr\w*\.message)|details?: (err|txt|errText|text)" nas 12 edges → 0 linhas em resposta HTTP
  - [ ] deno test -A supabase/functions/ → 0 falhas
  - [ ] deno check das 12 edges → 0 erros
  - [ ] grep -rnE "json\(.*\{ ?error:" supabase/functions/*/{index,handler}.ts → 0 linhas sem code
  - [ ] npx vitest run src/lib/__tests__ → 0 falhas
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: POST em forecast-deals com falha simulada em teste → corpo com code internal_error e correlation_id
  - [ ] Em produção: POST em check-dnc sem Authorization → 401 com code UNAUTHORIZED e a chave error de hoje
  - [ ] Inventário atualizado: ET-050, ET-213 → resolvido (E121)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert e republicar as 12 edges. git revert e republicar as edges alteradas.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E122 · Ler o erro das 7 gravações que as edges ainda ignoram

- **Rastreio:** ET-188 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E119, E120, E123, E124, E125
- **Objetivo de negócio:** Sugestão de CRM, senha de tronco e status de resumo não são dados como gravados quando falharam.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** extract-crm-fields/handler.ts:171 grava as sugestões, ignora o erro e responde inserted com o total. voip-trunks-manage/handler.ts:79 ignora a falha ao ligar a senha ao tronco. generate-coaching-track:129, generate-meeting-summary:228,241,254 e _shared/validator.ts:70 também descartam o resultado.
- **Escopo, fazer:**
  1. extract-crm-fields e voip-trunks-manage: falha na gravação vira 500 com internalErrorResponse.
  2. As outras 5: console.error com nome da edge e da ação, sem mudar a resposta.
  3. Teste com backend-falso para extract-crm-fields: insert com erro → 500 e nunca inserted > 0.
- **Escopo, NÃO fazer:** Não transformar aviso de melhor esforço em erro para o usuário.
- **Arquivos/objetos esperados:** `supabase/functions/extract-crm-fields/handler.ts`; `supabase/functions/voip-trunks-manage/handler.ts`; `supabase/functions/generate-coaching-track/index.ts`; `supabase/functions/generate-meeting-summary/index.ts`; `supabase/functions/_shared/validator.ts`; `supabase/functions/extract-crm-fields/__tests__/contrato.test.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] deno test -A supabase/functions/extract-crm-fields/ → 0 falhas, com o caso de insert recusado
  - [ ] grep -nE "^\s*await \w+\.from\(" nas 4 edges e em validator.ts → 0 linhas
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: Log do deploy-edge lista as 4 edges e as que carregam _shared/validator.ts, sem falha
  - [ ] Inventário atualizado: ET-188 → resolvido (E122)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert e republicar as edges.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E123 · Fazer rodar no CI os testes de edge que hoje saem calados ou ignorados

- **Rastreio:** FP-122 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E119, E120, E121, E122, E127
- **Objetivo de negócio:** O CI volta a acusar defeito em bloqueio, horário, fila, espera e senha.
- **Tipo:** teste · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - No CI não existe VITE_SUPABASE_URL no passo do Deno, e os casos de acesso destes 7 arquivos começam com return quando não há endereço real (guarda ajustada na #992): voip-quality-heatmap, voip-sla-report, voip-quality-alerts-summary, voip-recommendation-insights, voip-recommendation-simulate, voip-diagnostic-voice-qa e voip-executive-narrative.
  - approve-password-reset (3), request-password-reset (4), check-dnc (4), check-calling-hours (3), check-queue-metrics (3) e check-hold-alerts (3) usam ignore: SEM_LOCAL: só rodam se houver Supabase local na porta 54321, o que o CI não tem.
- **Escopo, fazer:**
  1. Trocar o fetch em produção pelo handler local, com capturarHandler e comBackendFalso (_shared).
  2. Manter os casos: sem login 401, período inválido 400, OPTIONS com CORS e x-request-id.
  3. Apagar loadSync, a leitura de VITE_* e a guarda ehEnderecoDeTeste dos 7 arquivos.
  4. Reescrever os 20 casos chamando o handler com capturarHandler e comBackendFalso.
  5. Em check-dnc e check-calling-hours, cobrir liberado, bloqueado e falha da RPC (não pode liberar).
  6. Apagar local-supabase.ts quando não restar uso.
- **Escopo, NÃO fazer:** Não apontar teste para produção nem criar segredo novo no CI. Não mudar o comportamento das 6 edges; defeito achado vira próxima etapa.
- **Arquivos/objetos esperados:** `supabase/functions/voip-quality-heatmap/__tests__/index.test.ts`; `supabase/functions/voip-sla-report/__tests__/index.test.ts`; `supabase/functions/voip-quality-alerts-summary/__tests__/index.test.ts`; `supabase/functions/voip-recommendation-insights/__tests__/index.test.ts`; `supabase/functions/voip-recommendation-simulate/__tests__/index.test.ts`; `supabase/functions/voip-diagnostic-voice-qa/__tests__/index.test.ts`; `supabase/functions/voip-executive-narrative/__tests__/index.test.ts`; `supabase/functions/_shared/__tests__/capture-handler.ts`; `supabase/functions/_shared/testing/backend-falso.ts`; `supabase/functions/approve-password-reset/__tests__/index.test.ts`; `supabase/functions/request-password-reset/__tests__/index.test.ts`; `supabase/functions/check-dnc/__tests__/index.test.ts`; `supabase/functions/check-calling-hours/__tests__/index.test.ts`; `supabase/functions/check-queue-metrics/__tests__/index.test.ts`; `supabase/functions/check-hold-alerts/__tests__/index.test.ts`; `supabase/functions/_shared/__tests__/local-supabase.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] grep -rln "VITE_SUPABASE" supabase/functions --include=*test.ts → 0 arquivos
  - [ ] deno test -A nas 7 pastas, sem variável de ambiente → 0 falhas
  - [ ] grep -rn "SEM_LOCAL" supabase/functions → 0 linhas
  - [ ] deno test -A nas 6 pastas → 0 ignored e 0 falhas
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Inventário atualizado: FP-122 → resolvido (E123)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** git revert da PR; nada muda no banco.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E124 · Criar testes para as 4 edges de rotina que ainda não têm nenhum

- **Rastreio:** FP-047 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E120, E121, E122, E127, E128
- **Objetivo de negócio:** Alerta de contato, resumo de avisos, ritmo do discador e fila do CRM não param sem ninguém notar.
- **Tipo:** teste · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Sem nenhum teste em 31/12: check-contact-alerts, process-digest, dialer-pacing-tick e sync-crm-queue. As duas últimas rodam por rotina do banco, a cada 1 e 5 minutos (retrato de 25/12, jobs 95 e 67), com tokenCronValido. Não leem corpo, por isso ficaram fora da PR #935. eventos-despachante é cópia protegida do kit promo-tarefas: teste só no kit.
- **Escopo, fazer:**
  1. Um __tests__/index.test.ts por edge, com comBackendFalso (modelo: login-attempt/__tests__/login.test.ts).
  2. Nas que usam serve da std, mover o corpo para handler.ts sem mudar linha, como na PR #935. Vale para check-contact-alerts e sync-crm-queue.
  3. Cada uma: chamada sem permissão recusada sem gravar, e caminho feliz com o que foi gravado.
  4. dialer-pacing-tick: token certo chama apply_predictive_pacing; sync-crm-queue: falha marca a linha com last_error.
- **Escopo, NÃO fazer:** Não criar arquivo em eventos-despachante nem em _shared/promo-tarefas: o guard do CI reprova.
- **Arquivos/objetos esperados:** `supabase/functions/check-contact-alerts/index.ts`; `supabase/functions/process-digest/index.ts`; `supabase/functions/dialer-pacing-tick/index.ts`; `supabase/functions/sync-crm-queue/index.ts`; `supabase/functions/check-contact-alerts/__tests__/index.test.ts` (novo); `supabase/functions/_shared/testing/backend-falso.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] find supabase/functions/{check-contact-alerts,process-digest,dialer-pacing-tick,sync-crm-queue} -name "*test.ts" | wc -l → 4 ou mais
  - [ ] deno test -A nas 4 pastas → 0 falhas, 0 ignored
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Em produção: Depois do deploy, cron-runs mostra os jobs 95 e 67 sem erro e sync-crm-queue sem token → 401
  - [ ] Inventário atualizado: FP-047 → parcial, fecha na E132
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** git revert e republicar check-contact-alerts e sync-crm-queue.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
