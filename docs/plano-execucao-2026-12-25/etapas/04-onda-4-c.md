# Onda 4: Ligar ou remover o que ficou solto

Objetivo: some o que não faz nada, sobram vagas de função e o que está pronto passa a ser usado. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E103 · Remover a fila de CRM que conclui itens sem fazer nada

- **Rastreio:** OBS-BTX-07, ET-083 (evidência na matriz)
- **Onda / ordem:** Onda 4 · depois de E019 · paralelizável com E097, E098, E100, E101, E102
- **Objetivo de negócio:** Some o painel que mostra "concluído" para item que nenhum sistema recebeu.
- **Tipo:** limpeza · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D09 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** Desde a #923, sync-crm-queue marca o item como completed sem chamar nada (index.ts:69-75). A única entrada é webhook-handler, que enfileira eventos por crmActionFor (handler.ts:116 e 168). FilaCrmStatus.tsx exibe essa fila, que estava com 0 linhas (retrato do banco de 25/12).
- **Escopo, fazer:**
  1. Remover FilaCrmStatus.tsx e o cartão 'Fila de sincronização' de IntegracoesCrm.tsx.
  2. Em webhook-handler/handler.ts, passar p_crm_action null e ajustar o handler.test.ts: o evento fica guardado em webhook_inbox como 'ignored'.
  3. Apagar a pasta sync-crm-queue e sua entrada em config.toml; regerar o catálogo com gerar-catalogo-edges.mjs.
  4. Tirar de _shared/cron-db-token.ts o segredo dessa fila como padrão de tokenCronValido e apontar IntegracoesCrm.tsx para o barramento.
- **Escopo, NÃO fazer:** Não apagar a tabela crm_sync_queue: o vigia queue_health_rows ainda a lê. Não remover eventos-despachante nem cron-db-token.ts, usados por outras rotinas.
- **Arquivos/objetos esperados:** `src/components/settings/FilaCrmStatus.tsx`; `src/components/settings/IntegracoesCrm.tsx`; `supabase/functions/webhook-handler/handler.ts`; `supabase/functions/webhook-handler/__tests__/handler.test.ts`; `supabase/functions/sync-crm-queue/index.ts`; `supabase/config.toml`; `docs/edge-functions/README.md`; `supabase/functions/_shared/cron-db-token.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] grep -rn 'FilaCrmStatus\|sync-crm-queue' src supabase/functions supabase/config.toml → 0 linhas de chamada (comentário histórico não conta)
  - [ ] node scripts/inventario/gerar-catalogo-edges.mjs --check → em dia
  - [ ] deno test -A supabase/functions/webhook-handler/ → 0 falhas
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: A tela do CRM em Configurações abre sem o painel da fila.
  - [ ] Inventário atualizado: OBS-BTX-07 → parcial, fecha na E106; ET-083 → parcial, fecha na E106
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit; o deploy publica a edge de novo.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E104 · Preparar a migration que tira do banco os restos do Bitrix24 e a fila antiga

- **Rastreio:** OBS-BTX-07, OBS-BTX-08, ET-083, ET-227 (evidência na matriz)
- **Onda / ordem:** Onda 4 · depois de E019, E103 · paralelizável com E100, E101, E102, E105, E107
- **Objetivo de negócio:** Deixa pronta a limpeza que encerra o Bitrix no banco, com volta garantida.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** D09 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** Sobram o job crm-sync-queue, de 5 em 5 min, e bitrix_departments, vazia e sem uso (retrato do banco de 25/12, cron e tables). Já bitrix_users, call_sessions.bitrix_call_id e o vínculo com o DP passaram a guardar as 43.268 ligações antigas e quem atendeu (20261227010000 e 20261227011000): eles ficam.
- **Escopo, fazer:**
  1. Escrever migration: pausar o job com cron.alter_job(active := false), no molde da 20261229120000; parar se bitrix_departments tiver linha e só então fazer o drop dela.
  2. Criar o arquivo de volta em supabase/voltas, com a tabela, a política, o índice, a FK e o job ativo.
  3. Tirar bitrix_departments de add_missing_fks_rls_test.sql e de types.ts; ajustar os 3 testes do job e scripts/ci/testes-em-producao.txt.
  4. Na mesma migration, tirar crm_sync_queue de queue_health_rows() e manter webhook_inbox vigiada; a tabela da fila fica, sem apagar dado.
- **Escopo, NÃO fazer:** Não tocar em bitrix_users, bitrix_call_id, crm_sync_queue nem na linha bitrix_config; não aplicar em produção.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_para_fila_crm_e_tira_bitrix_departments.sql` (novo); `supabase/voltas/<data>_para_fila_crm_e_tira_bitrix_departments.sql` (novo); `supabase/tests/add_missing_fks_rls_test.sql`; `supabase/tests/crm_sync_queue_cron_rls_test.sql`; `supabase/tests/probe_083_crm_queue_rls_test.sql`; `supabase/tests/probe_083b_cron_tick_rls_test.sql`; `scripts/ci/testes-em-producao.txt`; `src/integrations/supabase/types.ts`; `supabase/tests/etapa_226_webhook_inbox_rls_test.sql`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] bash scripts/ci/apply-migrations.sh em banco descartável → 0 falhas
  - [ ] bash scripts/ci/run-rls-tests.sh → todos verdes
  - [ ] grep -c bitrix_departments src/integrations/supabase/types.ts → 0 e grep -c bitrix_users → 1 ou mais
  - [ ] PR aberta com CI verde e SQL de volta; aprovação humana registrada (quem e quando) antes do merge
  - [ ] PR mergeada; nada aplicado em produção nesta etapa
  - [ ] Inventário atualizado: OBS-BTX-07 → parcial, fecha na E106; OBS-BTX-08 → parcial, fecha na E106; ET-083 → parcial, fecha na E106; ET-227 → parcial, fecha na E106
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** Fechar a PR sem merge; nada foi aplicado.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E105 · Despublicar as funções retiradas do código nesta onda e recontar as vagas

- **Rastreio:** OBS-LED-01, OBS-BTX-09, FP-065 (evidência na matriz)
- **Onda / ordem:** Onda 4 · depois de E036, E093, E099, E103 · paralelizável com E100, E101, E102, E104, E107
- **Objetivo de negócio:** Fecha portas sem dono e abre espaço para função nova sem pagar plano maior.
- **Tipo:** infra + edge · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** D03 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** O teto do plano é 100 funções publicadas. Em 28/12 a produção tinha 100, e nenhuma sem código no repositório: bitrix-api e email-inbound já tinham saído (inventario/estado/banco.json). O workflow remover-edge-function.yml só remove função cuja pasta já saiu da main. Saem nesta onda: cleanup-recordings, cleanup-lock-conflicts, export-data-lake, database-cleanup, voice-command e, conforme as decisões, elevenlabs-conversation-token e as do fax e da importação externa.
- **Escopo, fazer:**
  1. Para cada função da lista, confirmar 0 chamadas em src/, em supabase/ e em cron.job, e 7 dias sem requisição nos registros.
  2. Disparar remover-edge-function.yml com o nome nos dois campos, uma função por vez.
  3. Conferir só pelo nome se o segredo BITRIX_WEBHOOK_URL ainda existe no projeto; se existir, removê-lo, e tirá-lo de .env.example.
  4. Recontar as publicadas e registrar em docs/qa/05-PROGRESSO.md quantas vagas sobraram para as funções novas das ondas 6 e 7.
- **Escopo, NÃO fazer:** Não remover check-dnc nem check-calling-hours (barreira do discador), nem função que ainda tenha pasta na main.
- **Arquivos/objetos esperados:** `.github/workflows/remover-edge-function.yml`; `docs/qa/05-PROGRESSO.md`; `.env.example`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] POST em /functions/v1/ de cada função removida → 404 NOT_FOUND
  - [ ] Lista publicada no projeto comparada com `ls supabase/functions` → 0 diferença
  - [ ] Total publicado ≤ 95
  - [ ] Lista de nomes de segredos do projeto → sem BITRIX_WEBHOOK_URL
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Em produção: Configurações e Gravações abrem sem erro de rede no console
  - [ ] Inventário atualizado: OBS-LED-01, OBS-BTX-09, FP-065 → resolvido (E105)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Restaurar a pasta por PR e publicar com deploy-edge-functions.yml.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E106 · Aplicar em produção a remoção dos restos do Bitrix24 e da fila antiga

- **Rastreio:** OBS-BTX-07, OBS-BTX-08, ET-083, ET-227 (evidência na matriz)
- **Onda / ordem:** Onda 4 · depois de E104 · paralelizável com E100, E101, E102, E107, E108
- **Objetivo de negócio:** O banco deixa de ter tabela, coluna e rotina de um sistema já desligado.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** D09 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** A migration está mergeada, pausa o job crm-sync-queue e só tira bitrix_departments se ela estiver vazia (0 linhas no retrato do banco de 25/12; refazer a contagem). O deploy não despublica sync-crm-queue, que já saiu do código: com o job parado, ela pode sair do ar e liberar uma vaga de função.
- **Escopo, fazer:**
  1. Contar crm_sync_queue e webhook_inbox por status; se houver linha pendente, mostrar ao dono antes de seguir.
  2. Contar bitrix_departments e guardar as contagens de bitrix_users e das ligações com bitrix_call_id para comparar depois.
  3. Rodar dry-run e depois aplicar pelo workflow 'Aplicar migration (manual)'.
  4. Com o job parado, despublicar sync-crm-queue pelo workflow remover-edge-function.yml.
  5. Conferir na hora seguinte se o vigia de rotinas não abriu alerta para o job pausado.
- **Escopo, NÃO fazer:** Não aplicar se bitrix_departments tiver linha; nenhum registro do histórico pode mudar. Não aplicar com item pendente na fila sem dizer ao dono o que ele é.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_para_fila_crm_e_tira_bitrix_departments.sql` ⚠ criado na etapa E104; `.github/workflows/remover-edge-function.yml`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] select to_regclass('public.bitrix_departments') → null
  - [ ] select active from cron.job where jobname='crm-sync-queue' → false
  - [ ] select count(*) from call_sessions where origem_sistema='bitrix' e count(*) de bitrix_users → iguais aos de antes
  - [ ] curl -s -o /dev/null -w '%{http_code}' -X POST https://cfmlmcdyjuotqobjapng.supabase.co/functions/v1/sync-crm-queue → 404
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Em produção: Em /recordings, as ligações antigas continuam com o nome de quem atendeu.
  - [ ] Inventário atualizado: OBS-BTX-07, OBS-BTX-08, ET-083, ET-227 → resolvido (E106)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Rodar o arquivo de supabase/voltas e republicar a função a partir de um PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E107 · Tirar o Fax Virtual do menu, da rota e das funções

- **Rastreio:** FP-021 (evidência na matriz)
- **Onda / ordem:** Onda 4 · depois de E018 · paralelizável com E101, E102, E104, E105, E106
- **Objetivo de negócio:** Sai da tela um recurso sem provedor e sem uso, e sobra uma vaga de função.
- **Tipo:** limpeza · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D15 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** virtual_fax estava com 0 linhas (retrato do banco de 25/12). O módulo é /virtual-fax (protectedRoutes.tsx:141), um item no menu e um na paleta, useVirtualFaxOcr e a edge ocr-virtual-fax. Não existe upload: o botão de OCR depende de file_path, que nenhuma tela preenche. A PR #957, que mexia nas regras do fax, foi fechada sem merge em 31/12.
- **Escopo, fazer:**
  1. Remover página, rota, itens de menu e da paleta, hook e seu teste.
  2. Apagar a edge ocr-virtual-fax, seu schema em ai-body-schemas.ts, as citações nos testes de _shared, em check-contratos-edge.mjs e config.toml, e regerar o catálogo.
  3. Pedir a despublicação de ocr-virtual-fax pelo workflow manual, com aprovação do dono.
- **Escopo, NÃO fazer:** Não apagar a tabela virtual_fax nem o bucket: ficam vazios, sem custo relevante.
- **Arquivos/objetos esperados:** `src/pages/VirtualFax.tsx`; `src/hooks/useVirtualFaxOcr.ts`; `src/hooks/__tests__/useVirtualFaxOcr.test.tsx`; `src/routes/protectedRoutes.tsx`; `src/components/layout/AppSidebar.tsx`; `src/components/layout/CommandPalette.tsx`; `supabase/functions/ocr-virtual-fax/handler.ts`; `supabase/functions/_shared/ai-body-schemas.ts`; `supabase/functions/_shared/ai-gateway_test.ts`; `scripts/ci/check-contratos-edge.mjs`; `supabase/config.toml`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] grep -rn 'virtual-fax\|VirtualFax' src supabase/functions supabase/config.toml | grep -v types.ts → 0 linhas
  - [ ] bun run type-check → sem erro novo
  - [ ] node scripts/inventario/gerar-catalogo-edges.mjs --check → em dia
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: O menu não mostra Fax Virtual e /virtual-fax cai na página não encontrada.
  - [ ] Inventário atualizado: FP-021 → resolvido (E107)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit e publicar a edge de novo.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E108 · Remover a tela de importar gravações do Teams, Zoom e Meet

- **Rastreio:** FP-084, FP-085 (evidência na matriz)
- **Onda / ordem:** Onda 4 · sem dependência direta · paralelizável com E100, E101, E102, E104, E106
- **Objetivo de negócio:** O supervisor não gasta tempo numa tela que sempre importa zero gravações.
- **Tipo:** limpeza · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D16 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** ExternalRecordingsImport.tsx consulta o Teams e a edge teams-fetch-recordings responde sempre gravacoes_importadas: 0 (index.ts:148), porque falta a permissão do Microsoft Graph. O cartão Zoom/Google Meet (linha 84) está desabilitado como 'Não disponível'.
- **Escopo, fazer:**
  1. Remover página, teste, rota, itens de menu e da paleta e o rótulo em labels.ts.
  2. Apagar a edge teams-fetch-recordings, a entrada em config.toml, as MS_* do .env.example e regerar o catálogo.
  3. Pedir a despublicação da edge pelo workflow manual, com aprovação do dono.
- **Escopo, NÃO fazer:** Não mexer em call_recordings nem nas gravações da telefonia.
- **Arquivos/objetos esperados:** `src/pages/ExternalRecordingsImport.tsx`; `src/pages/__tests__/ExternalRecordingsImport.test.tsx`; `src/routes/protectedRoutes.tsx`; `src/components/layout/AppSidebar.tsx`; `src/components/layout/CommandPalette.tsx`; `src/lib/labels.ts`; `supabase/functions/teams-fetch-recordings/index.ts`; `supabase/config.toml`; `.env.example`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] grep -rn 'teams-fetch-recordings\|external-recordings-import' src supabase/functions supabase/config.toml → 0 linhas
  - [ ] node scripts/ci/check-env-example.mjs → sem erro
  - [ ] bun run type-check → sem erro novo
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: O menu não mostra 'Importar Gravações' e a rota antiga cai na página não encontrada.
  - [ ] Inventário atualizado: FP-084, FP-085 → resolvido (E108)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit e publicar a edge de novo.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E109 · Verificar a onda 4 em produção: funções publicadas, telas removidas e base de conhecimento

- **Rastreio:** IDs fechados na onda 4 (21, ver matriz)
- **Onda / ordem:** Onda 4 · depois de E088 a E108 · fecha a onda, não corre em paralelo
- **Objetivo de negócio:** provar que some o que não faz nada, sobram vagas de função e o que está pronto passa a ser usado.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A onda 4 vai da E088 à E108. "Mergeado" não prova que está no ar: a medição de 30/12 achou migrations mergeadas e ausentes em produção.
- **Escopo, fazer:**
  1. Conferir no CSV se todas as etapas da onda estão concluídas ou bloqueadas com motivo.
  2. Executar, só com leitura e contas de teste, cada item do checklist abaixo e colar a saída.
  3. Se um falhar, reabrir a etapa que o entregou, com a saída; não corrigir aqui.
- **Escopo, NÃO fazer:** não corrigir código nem banco nesta etapa.
- **Arquivos/objetos esperados:** `plano_200_etapas.csv`; `docs/qa/05-PROGRESSO.md`
- **Checklist de conclusão:**
  - [ ] Lista publicada no projeto comparada com `ls supabase/functions` → 0 diferença nos dois sentidos
  - [ ] `select to_regclass('public.bitrix_departments')` → null, e as 43.268 ligações antigas continuam em `call_sessions`
  - [ ] /virtual-fax e a tela de importação externa → página não encontrada, se D15 e D16 foram aprovadas
  - [ ] Busca semântica como agente → 200; indexação como agente → 403
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
- **Evidência a anexar no fechamento:** saída de cada comando, consulta ou requisição.
- **Rollback:** nada muda em produção.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
