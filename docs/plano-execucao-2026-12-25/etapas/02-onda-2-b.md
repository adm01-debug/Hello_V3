# Onda 2: Acesso, chaves e proteção de dados

Objetivo: só entra quem deve, a chave mestra é trocada sem parada e o discador respeita bloqueio e horário. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E054 · Aplicar em produção as migrations da trilha de permissões e da view da fila

- **Rastreio:** ET-139, FP-086 (evidência na matriz)
- **Onda / ordem:** Onda 2 · depois de E053 · paralelizável com E051, E052, E055, E056, E057
- **Objetivo de negócio:** Fazer valer em produção a trilha de permissões e a correção da view.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** As duas migrations ficam prontas nas etapas E053 e view-fila-invoker. Migration não roda sozinha: depende do workflow Aplicar migration (manual), migrations.yml, em modo arquivo e com confirmar=APLICAR. Desde a #1001 ele recusa aplicar fora da main.
- **Escopo, fazer:**
  1. Rodar cada arquivo em dry-run e ler o log
  2. Aplicar primeiro a da trilha de permissões e depois a da view, uma por vez
  3. Rodar modo verificar e conferir os dois objetos no catálogo do banco
- **Escopo, NÃO fazer:** Não usar modo=pendentes: ele compara nome de arquivo e já listou migration antiga como pendente.
- **Arquivos/objetos esperados:** `.github/workflows/migrations.yml`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] pg_get_constraintdef de audit_logs_resource_type_check → contém role_permissions
  - [ ] reloptions de evento_fila_saude → security_invoker=true
  - [ ] Views de public sem security_invoker em pg_class.reloptions → 0
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Em produção: Mudar e desfazer uma permissão em /permissions gera 2 linhas no histórico da tela /roles
  - [ ] Inventário atualizado: ET-139, FP-086 → resolvido (E054)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Arquivos de volta em supabase/voltas/, pelo mesmo workflow.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E055 · Retirar o webhook de alertas que só envia teste e corrigir os atalhos da Central de Segurança

- **Rastreio:** FP-121, FP-123 (evidência na matriz)
- **Onda / ordem:** Onda 2 · sem dependência direta · paralelizável com E052, E053, E054, E056, E057
- **Objetivo de negócio:** A tela não oferece envio para fora que não existe mais, e cada atalho leva à tela certa.
- **Tipo:** limpeza + código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - A regra do dono E163 (dado não sai do sistema) retirou a exportação e o envio dela por webhook (#989). Sobraram o botão Configurar webhook (AlertsHeader.tsx:37), o teste (useTestWebhook.ts:71), a fila e o histórico no localStorage, com o segredo junto. O site ainda bloqueia o envio pela CSP. main.tsx:17-25 grava métrica só dessa fila.
  - /security é a visão da conta de cada usuário e /admin/security-audit é painel de administrador; manter as duas. Em SecurityDashboard.tsx as linhas 102, 119 e 176 navegam para /security, a própria página. As linhas de Acessos Bloqueados e Logs de Auditoria levam a /audit-logs, que só admin abre (protectedRoutes.tsx:185).
- **Escopo, fazer:**
  1. Remover o botão, o diálogo, os 4 hooks e os 4 arquivos de src/lib do webhook de alertas, com seus testes
  2. Ao abrir /admin/security-alerts, apagar do navegador as chaves security-alerts:webhook-*
  3. Tirar a escuta de main.tsx e, do menu, Saúde de Webhooks, que só lê essa fila
  4. Manter webhook_flush_metrics no banco: é histórico
  5. Para admin, apontar Restrição de IP e Configurar para /ip-whitelist e Acessos Bloqueados para /blocked-access-logs
  6. Para os demais papéis, tirar o clique e os botões que levam a tela de admin
  7. Registrar em docs/pendencias/_achados.md (A2) que as telas não serão unificadas
- **Escopo, NÃO fazer:** Não recriar exportação nem envio para fora; não apagar tabela; não mexer em webhook_secrets nem nos webhooks de entrada. Não remover a rota /security nem mudar o cálculo da pontuação.
- **Arquivos/objetos esperados:** `src/pages/admin/SecurityAlerts.tsx`; `src/components/security-alerts/AlertsHeader.tsx`; `src/components/security-alerts/WebhookConfigDialog.tsx`; `src/hooks/useTestWebhook.ts`; `src/hooks/useWebhookConfig.ts`; `src/hooks/useWebhookQueue.ts`; `src/hooks/useWebhookHistory.ts`; `src/lib/security-alerts-webhook.ts`; `src/lib/security-alerts-webhook-queue.ts`; `src/lib/security-alerts-webhook-history.ts`; `src/lib/security-alerts-webhook-validation.ts`; `src/main.tsx`; `src/components/layout/AppSidebar.tsx`; `src/pages/SecurityDashboard.tsx`; `src/pages/__tests__/SecurityDashboard.test.tsx`; `docs/pendencias/_achados.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] grep -rn "sendExportWebhook\|webhook-queue-flush" src → 0
  - [ ] grep -rn "security-alerts:webhook" src fora de testes → só a limpeza das chaves antigas
  - [ ] npx vitest run src/hooks src/lib e bun run type-check → 0 falha
  - [ ] grep -c "navigate('/security')" src/pages/SecurityDashboard.tsx → 0
  - [ ] npx vitest run src/pages/__tests__/SecurityDashboard.test.tsx → passa com casos admin e agente
  - [ ] npx eslint src/pages/SecurityDashboard.tsx → 0 erros
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: /admin/security-alerts lista os alertas sem botão de webhook, e o localStorage fica sem chave security-alerts:webhook-*
  - [ ] Em produção: Logado como admin, Restrição de IP em /security abre /ip-whitelist
  - [ ] Inventário atualizado: FP-121, FP-123 → resolvido (E055)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E056 · Provar de onde vem o país usado no bloqueio geográfico e expor isso na resposta

- **Rastreio:** ET-228 (evidência na matriz)
- **Onda / ordem:** Onda 2 · sem dependência direta · paralelizável com E053, E054, E055, E057, E058
- **Objetivo de negócio:** Antes de alguém ligar o bloqueio por país, saber que ele reconhece o país do acesso.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** validate-geo/index.ts:48-53 espera o país em x-vercel-ip-country ou cf-ipcountry, e só depois usa IP_API_KEY (:81). A chamada real do site (src/lib/geo.ts:21) nunca foi medida: com o bloqueio desligado, a função responde antes de olhar o país (:66). O livro marca a etapa 228 como não verificada.
- **Escopo, fazer:**
  1. Devolver country e country_source (vercel, cloudflare, ip-api ou null) em todas as respostas, inclusive com o bloqueio desligado.
  2. Cobrir os quatro valores em teste Deno.
  3. Publicar e fazer uma chamada real pelo site em produção.
  4. Se country vier BR, fechar o item; se vier null, avisar em /geo-blocking que falta a chave de consulta e levar o caso ao dono.
- **Escopo, NÃO fazer:** Não ligar o bloqueio geográfico; não mudar a regra de liberar ou recusar.
- **Arquivos/objetos esperados:** `supabase/functions/validate-geo/index.ts`; `supabase/functions/validate-geo/__tests__/pais_test.ts` (novo); `src/lib/geo.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `deno test -A supabase/functions/validate-geo/` → 0 falhas, com casos vercel, cloudflare, ip-api e null
  - [ ] POST em /functions/v1/validate-geo a partir do site → 200 com o campo country_source presente
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: A resposta da função em produção traz country_source preenchido
  - [ ] Inventário atualizado: ET-228 → resolvido (E056)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Republicar a versão anterior da função.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E057 · Preparar a consulta única de consentimento e tentativas do número

- **Rastreio:** ET-121 (evidência na matriz)
- **Onda / ordem:** Onda 2 · depois de E048 · paralelizável com E054, E055, E056, E059, E060
- **Objetivo de negócio:** O discador passa a enxergar o consentimento registrado e as tentativas de toda a equipe.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** D06 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** useDNCCompliance.ts:361 lê `consent_history`, vazia e sem quem grave; a tela de compliance grava em `consent_records`. O limite de tentativas conta só as chamadas que o próprio atendente pode ver. Com a exigência ligada, toda ligação é recusada por falta de consentimento. `pode_discar` (#996) cobre bloqueio, recusa do titular e horário, não estes dois pontos.
- **Escopo, fazer:**
  1. Escrever a função `contexto_discagem(p_phone)`: tentativas do dia, última tentativa e consentimento de voz vigente, lidos de call_sessions e consent_records.
  2. Comparar com `telefone_normalizado`, exigir usuário logado e devolver só contagens e situação, sem dados das chamadas.
  3. Criar teste SQL com dois atendentes e o arquivo de reversão.
- **Escopo, NÃO fazer:** Não aplicar em produção nesta etapa: a PR fica aberta até a aprovação.
- **Arquivos/objetos esperados:** `supabase/migrations/*_contexto_discagem.sql` (novo); `supabase/tests/contexto_discagem_rls_test.sql` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Teste SQL no banco da esteira → 0 exceções; o atendente A vê a tentativa feita pelo B no contador.
  - [ ] No mesmo teste, chamada da função sem login → erro de permissão.
  - [ ] PR aberta com CI verde e SQL de volta; aprovação humana registrada (quem e quando) antes do merge
  - [ ] PR mergeada; nada aplicado em produção nesta etapa
  - [ ] Inventário atualizado: ET-121 → parcial, fecha na E058
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** Fechar a PR; nada foi aplicado.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E058 · Aplicar a consulta única e usá-la antes de discar

- **Rastreio:** ET-121 (evidência na matriz)
- **Onda / ordem:** Onda 2 · depois de E057 · paralelizável com E055, E056, E059, E060, E061
- **Objetivo de negócio:** Consentimento registrado libera a ligação, e o limite diário vale para a equipe inteira.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** D06 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** A função `contexto_discagem` vem da etapa E057. `preDialCheck` (useDNCCompliance.ts:298-361) faz hoje consultas separadas a consent_history e call_sessions. A regra `lgpd_consent_required` vale para toda ligação, embora a descrição na migration 20260103145030 fale em marketing.
- **Escopo, fazer:**
  1. Com aprovação, aplicar a migration pelo workflow `Aplicar migration (manual)`.
  2. Trocar as consultas de preDialCheck pela RPC; em erro, manter a recusa com o motivo 'não foi possível conferir'.
  3. Aplicar a exigência conforme a decisão: só campanhas ou toda ligação.
  4. Atualizar os testes de compliance.
- **Escopo, NÃO fazer:** Não apagar `consent_history` nesta etapa.
- **Arquivos/objetos esperados:** `src/hooks/useDNCCompliance.ts`; `src/hooks/__tests__/useDNCCompliance.coverage.test.tsx`; `src/hooks/__tests__/useMultiChannelCall.compliance.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] `grep -n consent_history src/hooks/useDNCCompliance.ts` → 0 linhas.
  - [ ] `select to_regprocedure('public.contexto_discagem(text)')` em produção → não nulo.
  - [ ] `npx vitest run src/hooks/__tests__/useDNCCompliance.coverage.test.tsx` → 0 falhas.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Número com consentimento registrado em /OutboundCompliance deixa de ser recusado por falta de consentimento.
  - [ ] Inventário atualizado: ET-121 → resolvido (E058)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o front e rodar a reversão que apaga a função.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E059 · Gerar sala de vídeo com endereço aleatório, sem o título

- **Rastreio:** FP-105, OBS-LED2-04 (evidência na matriz)
- **Onda / ordem:** Onda 2 · sem dependência direta · paralelizável com E056, E057, E058, E060, E061
- **Objetivo de negócio:** Quem não recebeu o convite não deduz o endereço da reunião.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D31 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** VideoConference.tsx:41 monta a URL pública do meet.jit.si no navegador com o título da reunião e os 8 primeiros caracteres do id. A tabela video_conferences está vazia (retrato do banco de 25/12), então não há link antigo a preservar.
- **Escopo, fazer:**
  1. Criar src/lib/video/sala.ts com função que devolve https://meet.jit.si/hello- seguido de crypto.randomUUID() inteiro.
  2. Usar a função em handleStartMeeting, sem título nem id da linha na URL.
  3. Cobrir com teste: título não aparece e duas chamadas dão salas diferentes.
- **Escopo, NÃO fazer:** Não trocar de provedor de vídeo nem mexer nas políticas da tabela.
- **Arquivos/objetos esperados:** `src/pages/VideoConference.tsx`; `src/lib/video/sala.ts` (novo); `src/lib/video/__tests__/sala.test.ts` (novo); `src/pages/__tests__/VideoConference.duploClique.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] npx vitest run src/lib/video src/pages/__tests__/VideoConference.duploClique.test.tsx → passa
  - [ ] grep -n 'conf.title.replace\|conf.id.slice' src/pages/VideoConference.tsx → 0 linhas
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Iniciar uma reunião em /video-conference abre sala com UUID completo e sem o título na URL.
  - [ ] Inventário atualizado: FP-105, OBS-LED2-04 → resolvido (E059)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit; reuniões já criadas mantêm a URL gravada.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E060 · Corrigir o roteiro da troca de chaves: as funções ainda leem a chave antiga

- **Rastreio:** FP-079 (evidência na matriz)
- **Onda / ordem:** Onda 2 · sem dependência direta · paralelizável com E056, E057, E058, E059, E064
- **Objetivo de negócio:** Trocar a chave mais poderosa do sistema sem derrubar a operação.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D02 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** docs/runbooks/chaves-api-supabase.md (#928) diz que nenhuma mudança de código é necessária. A documentação do Supabase (migrating-to-new-api-keys, lida em 31/12) diz o contrário: SUPABASE_SERVICE_ROLE_KEY e SUPABASE_ANON_KEY das funções levam a chave antiga; a nova vem em SUPABASE_SECRET_KEYS. No HEAD, 68 arquivos leem a primeira e 56 a segunda.
- **Escopo, fazer:**
  1. Trocar a frase do roteiro por um aviso no topo: não desligar as chaves antigas antes dos lotes de funções
  2. Provar em função de teste se a leitura antiga para com as chaves desligadas, em projeto descartável, e anotar o resultado
  3. Listar os arquivos que leem cada chave e a ordem: módulo único, lotes, front, corte, prova
  4. Levar a decisão rotacao-chave ao dono
- **Escopo, NÃO fazer:** Não escrever valor de chave nem parte dele; não testar o desligamento na produção.
- **Arquivos/objetos esperados:** `docs/runbooks/chaves-api-supabase.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] grep -c "Nenhuma mudança de código é necessária" docs/runbooks/chaves-api-supabase.md → 0
  - [ ] grep -rl SUPABASE_SERVICE_ROLE_KEY supabase/functions --include=*.ts | grep -v test | wc -l → igual à contagem do documento
  - [ ] grep -cE "eyJ[A-Za-z0-9]|sb_secret_[A-Za-z0-9]" no documento → 0
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Inventário atualizado: FP-079 → parcial, fecha na E065
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** git revert da PR; nenhum comportamento muda.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
