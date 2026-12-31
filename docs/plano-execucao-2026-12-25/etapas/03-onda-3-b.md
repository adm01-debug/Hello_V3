# Onda 3: Avisos, rotinas e integrações que não rodam

Objetivo: alertas, metas e o envio ao Singu e ao Champions passam a acontecer sozinhos. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E079 · Aplicar em produção o envio de contato novo ao Singu

- **Rastreio:** OBS-BTX-04 (evidência na matriz)
- **Onda / ordem:** Onda 3 · depois de E076, E078 · paralelizável com E074, E080, E081, E082, E083
- **Objetivo de negócio:** Cada pessoa nova cadastrada no Hello aparece no Singu para triagem, sem redigitação.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A função antiga já roda em produção (medição de 30/12); o gatilho z_contato_registrado_publica não foi citado nela (⚠ confirmar). Falta aplicar a correção do formato, depois da 20261230153000, que põe lead.captado no destino singu. Os contato.criado já retidos têm o formato que o Singu recusa. contacts tinha 1 linha no retrato do banco de 25/12.
- **Escopo, fazer:**
  1. Conferir por SELECT o gatilho em contacts, os tipos do destino singu e quantos contato.criado estão em evento_publicacao_falha.
  2. Rodar o dry-run da migration de formato no workflow 'Aplicar migration (manual)', guardar a saída e aplicar.
  3. Conferir a fila depois do primeiro contato real cadastrado por um usuário.
- **Escopo, NÃO fazer:** Não reenviar os contato.criado antigos, não apagá-los e não criar contato falso em produção.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_contato_novo_formato_singu.sql` ⚠ criado na etapa E078
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] select tgname from pg_trigger where tgname='z_contato_registrado_publica' → 1 linha
  - [ ] select pg_get_functiondef('public.publica_contato_registrado()'::regprocedure) like '%lead.captado%' → true
  - [ ] select 'lead.captado' = any(tipos) from evento_destinos where nome='singu' → true
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Em produção: O primeiro contato novo com telefone gera entrega 'entregue' para singu em outbox_entregas.
  - [ ] Inventário atualizado: OBS-BTX-04 → resolvido (E079)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Rodar o SQL de volta do cabeçalho, que restaura o corpo da 20261230230000.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E080 · Provar o 'Melhorar com IA' depois da troca para o DeepSeek

- **Rastreio:** FP-178 (evidência na matriz)
- **Onda / ordem:** Onda 3 · depois de E006 · paralelizável com E077, E078, E079, E081, E082
- **Objetivo de negócio:** Confirma que o botão de reescrita ainda ajuda o atendente.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Os 4 tons foram provados em 22/11 com o provedor antigo (funcionalidades-planejadas.md §3.4). Desde a #911 a edge whatsapp-rewrite usa o DeepSeek (handler.ts:94) e a #934 trocou a validação do corpo. O botão só aparece em conversa WhatsApp; conversations tem 1 linha e nenhuma mensagem (retrato do banco de 25/12).
- **Escopo, fazer:**
  1. Com sessão de usuário comum, chamar whatsapp-rewrite 4 vezes com { message, tone }, uma por tom.
  2. Se houver conversa WhatsApp, repetir pelo botão em /inbox, sem enviar.
  3. Se algum tom der erro → abrir achado com o status. Se der 200 nos 4 → anotar em docs/estado/funcionalidades-planejadas.md e fechar.
- **Escopo, NÃO fazer:** Não criar conversa falsa no banco só para o teste.
- **Arquivos/objetos esperados:** `docs/estado/funcionalidades-planejadas.md`; `supabase/functions/whatsapp-rewrite/handler.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] POST whatsapp-rewrite nos tons profissional, amigavel, conciso e empatico → 200 nos 4, com textos diferentes entre si
  - [ ] POST sem Authorization → 401
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
  - [ ] Em produção: O texto reescrito volta em português e substitui o rascunho em /inbox, ou fica anotado que não há conversa.
  - [ ] Inventário atualizado: FP-178 → resolvido (E080)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Nada a reverter: só leitura e nota em documento.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E081 · Aceitar o token de rotina nas funções de espera, metas e alertas de contato

- **Rastreio:** FP-049 (evidência na matriz)
- **Onda / ordem:** Onda 3 · depois de E034 · paralelizável com E076, E077, E078, E079, E080
- **Objetivo de negócio:** Permitir que os alertas rodem sozinhos, sem alguém clicar em um botão.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** check-hold-alerts exige supervisor (index.ts:24), check-goals e check-contact-alerts exigem sessão (handler.ts:37 e index.ts:25), e as três têm verify_jwt = true. O modelo pronto é enforce-sla/handler.ts:22-36, com tokenCronValido. check-goals ainda cria uma chamada falsa quando não há chamada (handler.ts:216-233); esse defeito é o FP-112.
- **Escopo, fazer:**
  1. Nas 3 funções, aceitar tokenCronValido com o segredo alertas_cron_token antes do caminho de sessão
  2. Mudar as 3 para verify_jwt = false em config.toml, com o motivo no comentário
  3. No caminho de rotina de check-goals, pular a meta quando não houver chamada real
  4. Testar cada uma: token certo 200, token errado 401, sessão de supervisor 200
- **Escopo, NÃO fazer:** Não abrir as funções sem token e sem sessão; não guardar o token em variável da função.
- **Arquivos/objetos esperados:** `supabase/functions/check-hold-alerts/__tests__/acesso-rotina.test.ts` (novo); `supabase/functions/check-goals/__tests__/acesso-rotina.test.ts` (novo); `supabase/functions/check-contact-alerts/__tests__/acesso-rotina.test.ts` (novo); `supabase/functions/check-hold-alerts/index.ts`; `supabase/functions/check-goals/handler.ts`; `supabase/functions/check-contact-alerts/index.ts`; `supabase/config.toml`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] deno test -A nas 3 pastas → 0 failed com os 3 casos de acesso
  - [ ] node scripts/ci/check-verify-jwt.mjs → 3 funções públicas a mais
  - [ ] POST sem Authorization em cada uma → 401
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: O botão de verificação de alertas de espera em Configurações segue respondendo 200 para supervisor
  - [ ] Inventário atualizado: FP-049 → parcial, fecha na E085
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert e republicar as 3 funções.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E082 · Aceitar rotina em lote nas funções de saúde da conta, risco de perda e melhor horário

- **Rastreio:** FP-049 (evidência na matriz)
- **Onda / ordem:** Onda 3 · sem dependência direta · paralelizável com E077, E078, E079, E080, E086
- **Objetivo de negócio:** Manter atualizados os indicadores de cliente sem recalcular um a um.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** compute-account-health e detect-churn-risk calculam uma conta por chamada e recusam corpo sem account_id (index.ts:25-30). compute-best-time já trabalha em lote de 200 contatos (:53). As três exigem sessão (exigirSessao ou getUser) e nenhuma tem rotina no inventário de 28/12.
- **Escopo, fazer:**
  1. Aceitar tokenCronValido com o segredo calculos_cron_token nas 3
  2. Sem account_id e só pela rotina, processar até 200 contas por execução, das mais antigas para as novas
  3. Extrair o cálculo de uma conta para função reaproveitada pelos dois caminhos
  4. Declarar verify_jwt = false com o motivo e testar lote, conta única e token errado
- **Escopo, NÃO fazer:** Não permitir lote por sessão de usuário comum; não chamar IA na rotina.
- **Arquivos/objetos esperados:** `supabase/functions/compute-account-health/__tests__/rotina.test.ts` (novo); `supabase/functions/detect-churn-risk/__tests__/rotina.test.ts` (novo); `supabase/functions/compute-best-time/__tests__/rotina.test.ts` (novo); `supabase/functions/compute-account-health/index.ts`; `supabase/functions/detect-churn-risk/index.ts`; `supabase/functions/compute-best-time/index.ts`; `supabase/config.toml`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] deno test -A nas 3 pastas → 0 failed, com caso de lote
  - [ ] POST de rotina sem contas → 200 com processadas igual a 0
  - [ ] bun scripts/audit-edge-functions.ts → sem achado novo R10-n-plus-1
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: Em /accounts, recalcular a saúde de uma conta continua respondendo 200
  - [ ] Inventário atualizado: FP-049 → parcial, fecha na E085
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert e republicar as 3 funções.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E083 · Preparar a migration que agenda alertas e cálculos

- **Rastreio:** FP-049 (evidência na matriz)
- **Onda / ordem:** Onda 3 · depois de E081, E082 · paralelizável com E078, E079, E080, E085, E086
- **Objetivo de negócio:** Deixar prontos os agendamentos que faltam, com volta atrás.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O modelo é a migration 20261205001000_enforce_sla_cron.sql: segredo só no Vault, net.http_post com edge_function_url e desagendamento idempotente. No inventário de 28/12 há 33 jobs e nenhum chama as 6 funções. call_sessions, contacts e accounts estão quase vazias, então cada job precisa de condição para não chamar à toa.
- **Escopo, fazer:**
  1. Criar 2 segredos no Vault, alertas_cron_token e calculos_cron_token, se não existirem
  2. Agendar espera a cada minuto com WHERE EXISTS em hold_events aberto; metas a cada 15 min com WHERE EXISTS em dashboard_goals
  3. Agendar alertas de contato 1 vez por hora e os 3 cálculos 1 vez por noite, em horários separados
  4. Incluir os jobs em cron_credentials_rls_test.sql e no manifest, com a volta em supabase/voltas/ ensaiada em banco descartável
- **Escopo, NÃO fazer:** Não escrever endereço de projeto nem token na migration.
- **Arquivos/objetos esperados:** `supabase/migrations/<data>_cron_alertas_e_calculos.sql` (novo); `supabase/voltas/<data>_cron_alertas_e_calculos.sql` (novo); `supabase/tests/cron_credentials_rls_test.sql`; `supabase/migrations/manifest.json`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Job Banco descartavel → verde com os 6 jobs listados
  - [ ] grep -c "supabase.co" na migration → 0
  - [ ] Reaplicar o arquivo no mesmo banco → 0 erro e 6 jobs, sem duplicar
  - [ ] PR aberta com CI verde e SQL de volta; aprovação humana registrada (quem e quando) antes do merge
  - [ ] PR mergeada; nada aplicado em produção nesta etapa
  - [ ] Inventário atualizado: FP-049 → parcial, fecha na E085
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** Fechar a PR sem aplicar.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E084 · Aplicar em produção o agendamento de alertas e cálculos

- **Rastreio:** FP-049 (evidência na matriz)
- **Onda / ordem:** Onda 3 · depois de E083 · paralelizável com E078, E079, E080, E085, E086
- **Objetivo de negócio:** Alertas de espera, meta e contato passam a chegar sem intervenção.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Migration preparada em E083, com as 6 funções já publicadas aceitando o token do Vault. A ordem importa: job antes da função publicada responde 401, como já aconteceu com enforce-sla.
- **Escopo, fazer:**
  1. Confirmar no log do deploy que as 6 funções foram publicadas
  2. Aplicar pelo migrations.yml na main, modo arquivo, confirmar=APLICAR
  3. Forçar uma execução de cada job e ler net._http_response
  4. Acompanhar cron.job_run_details por 24 horas
- **Escopo, NÃO fazer:** Não aplicar se alguma das 6 funções responder 401 ao token do Vault.
- **Arquivos/objetos esperados:** `.github/workflows/migrations.yml`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] select count(*) from cron.job where active, para os 6 nomes → 6
  - [ ] net._http_response das 6 chamadas → status_code 200
  - [ ] cron.job_run_details 24 h depois → 0 failed nos 6 jobs
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Em produção: Uma chamada em espera acima do limite gera alerta em /hold-alerts em até 2 minutos
  - [ ] Inventário atualizado: FP-049 → parcial, fecha na E085
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Arquivo de volta em supabase/voltas/, que desagenda os 6 nomes.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E085 · Gerar o alerta de cliente insatisfeito logo depois da análise de sentimento

- **Rastreio:** FP-049 (evidência na matriz)
- **Onda / ordem:** Onda 3 · sem dependência direta · paralelizável com E079, E080, E083, E084, E086
- **Objetivo de negócio:** O supervisor sabe na hora que uma ligação terminou mal.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** check-alerts exige callSessionId, sentimento e satisfação (handler.ts:36-54), então agenda não resolve: ela depende de um evento. O único chamador é SystemMaintenancePanel.tsx:12, que invoca sem corpo. Quem tem os dados é analyze-sentiment/handler.ts:92-101, que grava call_summaries e não avisa ninguém.
- **Escopo, fazer:**
  1. Mover a regra de check-alerts para _shared/alertas-chamada.ts
  2. Em analyze-sentiment, após gravar o resumo com sucesso, inserir os alertas com essa regra
  3. Evitar repetição: não criar se já houver alerta do mesmo tipo para a chamada
  4. Remover check-alerts do código e do painel de manutenção; regerar o catálogo e despublicar pelo remover-edge-function.yml
- **Escopo, NÃO fazer:** Não alertar quando a IA falhar e vier o valor padrão neutral e 5.
- **Arquivos/objetos esperados:** `supabase/functions/check-alerts/handler.ts`; `supabase/functions/analyze-sentiment/handler.ts`; `supabase/functions/analyze-sentiment/__tests__/alerta.test.ts` (novo); `supabase/functions/_shared/alertas-chamada.ts` (novo); `src/components/settings/SystemMaintenancePanel.tsx`; `supabase/config.toml`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] deno test -A supabase/functions/analyze-sentiment/ → negativo cria 1 alerta, segunda análise cria 0
  - [ ] grep -rn "check-alerts" src supabase/functions → 0
  - [ ] node scripts/inventario/gerar-catalogo-edges.mjs --check → sai 0
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: Analisar uma gravação com cliente irritado cria alerta visível em /alerts
  - [ ] Inventário atualizado: FP-049 → resolvido (E085)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert e republicar analyze-sentiment e check-alerts.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E086 · Provar a conversa do widget do visitante até a resposta do agente

- **Rastreio:** FP-050 (evidência na matriz)
- **Onda / ordem:** Onda 3 · depois de E037 · paralelizável com E081, E082, E083, E084, E085
- **Objetivo de negócio:** Garante que visitante do site é atendido e recebe a resposta.
- **Tipo:** verificação · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D07 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** A edge chat-widget-session cria sessão, abre conversa channel='chat' e devolve as mensagens ao visitante por fetch_messages. chat_sessions está com 0 linhas (retrato do banco de 25/12): o caminho completo nunca foi visto com um site de fora.
- **Escopo, fazer:**
  1. Num site autorizado, abrir o iframe e mandar uma mensagem que comece com [TESTE].
  2. No /inbox, responder como agente e conferir se a resposta aparece no widget; encerrar a conversa.
  3. Se falhar → registrar status HTTP e abrir achado. Se passar → anotar data e evidência em docs/estado/integracoes.md.
- **Escopo, NÃO fazer:** Não usar dado de cliente real nem apagar linhas à mão no banco.
- **Arquivos/objetos esperados:** `docs/estado/integracoes.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] select channel, status from conversations where subject like 'Chat:%' order by created_at desc limit 1 → chat, resolved ou closed
  - [ ] select count(*) from conversation_messages da conversa de teste → 2 ou mais, com direction inbound e outbound
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
  - [ ] Em produção: A resposta do agente aparece no widget sem recarregar a página.
  - [ ] Inventário atualizado: FP-050 → resolvido (E086)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Encerrar a conversa de teste; reverter a nota do documento.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E087 · Verificar a onda 3 em produção: rotinas, alertas e barramento

- **Rastreio:** IDs fechados na onda 3 (10, ver matriz)
- **Onda / ordem:** Onda 3 · depois de E069 a E086 · fecha a onda, não corre em paralelo
- **Objetivo de negócio:** provar que alertas, metas e o envio ao Singu e ao Champions passam a acontecer sozinhos.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A onda 3 vai da E069 à E086. "Mergeado" não prova que está no ar: a medição de 30/12 achou migrations mergeadas e ausentes em produção.
- **Escopo, fazer:**
  1. Conferir no CSV se todas as etapas da onda estão concluídas ou bloqueadas com motivo.
  2. Executar, só com leitura e contas de teste, cada item do checklist abaixo e colar a saída.
  3. Se um falhar, reabrir a etapa que o entregou, com a saída; não corrigir aqui.
- **Escopo, NÃO fazer:** não corrigir código nem banco nesta etapa.
- **Arquivos/objetos esperados:** `plano_200_etapas.csv`; `docs/qa/05-PROGRESSO.md`
- **Checklist de conclusão:**
  - [ ] `select jobname, status from cron.job_run_details` das rotinas novas, últimas 3 de cada → `succeeded`
  - [ ] `select nome, ativo from evento_destinos` → champions e singu `true`, ou o motivo do bloqueio
  - [ ] `select destino, status, count(*) from outbox_entregas group by 1,2` → 0 `morto` desde a aplicação
  - [ ] Chamada estacionada vencida some em até 1 minuto
  - [ ] Se a D07 foi respondida: conversa de teste do widget com resposta do agente
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
- **Evidência a anexar no fechamento:** saída de cada comando, consulta ou requisição.
- **Rollback:** nada muda em produção.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
