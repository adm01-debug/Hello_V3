# Onda 7: WhatsApp, pesquisa, Singu e escala

Objetivo: o atendente responde pelo Zapp, a pesquisa vai e volta, e a escala muda de verdade. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E167 · Criar no Hello o receptor dos avisos do Zapp e gravar no histórico do contato

- **Rastreio:** FP-006 (evidência na matriz)
- **Onda / ordem:** Onda 7 · depois de E105, E165 · paralelizável com E163, E164, E166, E168, E170
- **Objetivo de negócio:** O histórico do contato no Hello mostra que houve conversa no WhatsApp.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D04 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** O Zapp devolve conversa.aberta ao sistema que pediu, no receptor eventos-inbox, e lista Hello_V3 entre os destinos (contratos.gerado.ts:181). O Hello não tem essa edge, mas já tem o kit 0.23.0 (criarHandlerRecebedor), a tabela evento_inbox e a função eventos_receber em produção (retrato do banco de 25/12).
- **Escopo, fazer:**
  1. Criar a edge eventos-inbox com criarHandlerRecebedor e criarCaixaSupabase, contrato em modo exigir e verify_jwt=false.
  2. Para conversa.aberta, gravar contact_interactions tipo 'chat' com evento_id no metadata; sem contato correspondente, só guardar o evento.
  3. Testar: assinatura errada, evento repetido e evento válido.
- **Escopo, NÃO fazer:** Não gravar o texto da conversa: o evento não traz e o dono dele é o Zapp.
- **Arquivos/objetos esperados:** `supabase/functions/eventos-inbox/index.ts` (novo); `supabase/functions/eventos-inbox/index.test.ts` (novo); `supabase/config.toml`; `supabase/functions/_shared/promo-tarefas/eventos.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] deno test -A supabase/functions/eventos-inbox/ → passa: assinatura inválida 401 e repetido devolve repetido=true sem 2ª linha
  - [ ] node scripts/ci/check-verify-jwt.mjs → sem erro
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: POST em /functions/v1/eventos-inbox sem assinatura responde 401, não 404.
  - [ ] Inventário atualizado: FP-006 → parcial, fecha na E169
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Apagar a pasta por PR e despublicar pelo workflow manual.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E168 · Dar ao passo de cadência um botão que abre WhatsApp ou e-mail com o texto pronto

- **Rastreio:** FP-097 (evidência na matriz)
- **Onda / ordem:** Onda 7 · depois de E165 · paralelizável com E166, E167, E169, E170, E171
- **Objetivo de negócio:** O follow-up da cadência sai no dia certo sem copiar e colar.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D04 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** cadence_tick cria uma notificação com metadata.step_type, contact_id e a mensagem do passo, mas action_url aponta só para '/cadences' (retrato do banco de 25/12, função cadence_tick). O responsável precisa achar o contato e copiar o texto à mão.
- **Escopo, fazer:**
  1. No sino e na central, para category 'cadence' e step_type whatsapp, mostrar 'Abrir no Zapp' com o texto da notificação.
  2. Para step_type email, mostrar 'Escrever e-mail' com mailto: endereço do contato, assunto e corpo.
  3. Buscar telefone e e-mail do contato só ao clicar; sem dado, dizer qual campo falta.
- **Escopo, NÃO fazer:** Não alterar cadence_tick nem marcar o passo como enviado ao cliente.
- **Arquivos/objetos esperados:** `src/components/notifications/UnifiedNotificationDropdown.tsx`; `src/pages/NotificationCenter.tsx`; `src/lib/cadencia-acao.ts` (novo); `src/lib/__tests__/cadencia-acao.test.ts` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] npx vitest run src/lib/__tests__/cadencia-acao.test.ts → passa: whatsapp gera link do Zapp, email gera mailto, contato sem telefone devolve motivo
  - [ ] bun run type-check → sem erro novo
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Notificação de passo WhatsApp mostra 'Abrir no Zapp' e abre a conversa com o texto do passo.
  - [ ] Inventário atualizado: FP-097 → resolvido (E168)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit; as notificações continuam iguais.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E169 · Cadastrar o segredo e ligar o Hello como destino dos avisos do Zapp

- **Rastreio:** FP-006 (evidência na matriz)
- **Onda / ordem:** Onda 7 · depois de E167 · paralelizável com E166, E168, E170, E171, E172
- **Objetivo de negócio:** Fecha o ciclo: conversa pedida no Hello volta como registro no contato.
- **Tipo:** infra · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** D04 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** Com a edge eventos-inbox publicada, falta a chave de assinatura nos dois lados e o destino hello cadastrado no Zapp_Web_V2. O nome do segredo e a tabela de destinos do Zapp ainda precisam ser lidos no repositório dele.
- **Escopo, fazer:**
  1. Gerar a chave e gravar no Hello e no Zapp, sem expor o valor.
  2. Cadastrar no Zapp o destino hello só para conversa.aberta, pelo fluxo de migration daquele repo.
  3. Fazer uma abertura real pelo botão do Inbox e conferir evento_inbox e o histórico do contato.
- **Escopo, NÃO fazer:** Não assinar outros tipos de evento nesta etapa.
- **Arquivos/objetos esperados:** `supabase/functions/eventos-inbox/index.ts` ⚠ criado na etapa E167; `docs/estado/integracoes.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] select count(*) from evento_inbox where tipo='conversa.aberta' → 1 ou mais após o teste
  - [ ] select count(*) from contact_interactions where interaction_type='chat' → 1 ou mais após o teste
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: Após abrir o Zapp pelo Inbox, o histórico do contato no Hello mostra a conversa.
  - [ ] Inventário atualizado: FP-006 → resolvido (E169)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Desativar o destino hello no Zapp.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E170 · Preparar a migration do link individual de resposta da pesquisa

- **Rastreio:** FP-008 (evidência na matriz)
- **Onda / ordem:** Onda 7 · depois de E018 · paralelizável com E165, E166, E167, E168, E169
- **Objetivo de negócio:** Cada cliente terá um link próprio, com validade e uma resposta só.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** D04 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** survey_responses não tem código de link, validade nem data de resposta: a pendência é marcada dentro do JSON answers (retrato do banco de 25/12, tabela survey_responses). A tabela está com 0 linhas pela contagem aproximada.
- **Escopo, fazer:**
  1. Escrever migration: colunas token_hash único, expira_em, respondida_em e status (pendente, respondida, expirada) com CHECK; converter answers._status.
  2. Criar função restrita ao service_role que grava a resposta uma única vez por token válido.
  3. Teste SQL: usuário anônimo não lê nem grava a tabela; 2ª resposta com o mesmo token é recusada. Rollback no cabeçalho.
- **Escopo, NÃO fazer:** Não guardar o token em texto puro nem abrir política para anon.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_pesquisa_link_individual.sql` (novo); `supabase/tests/pesquisa_link_individual_rls_test.sql` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] bash scripts/ci/run-rls-tests.sh em banco descartável → pesquisa_link_individual_rls_test verde
  - [ ] node scripts/ci/check-migrations.mjs → sem erro
  - [ ] PR aberta com CI verde e SQL de volta; aprovação humana registrada (quem e quando) antes do merge
  - [ ] PR mergeada; nada aplicado em produção nesta etapa
  - [ ] Inventário atualizado: FP-008 → parcial, fecha na E174
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** Fechar a PR sem merge; nada foi aplicado.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E171 · Aplicar em produção o link individual de resposta da pesquisa

- **Rastreio:** FP-008 (evidência na matriz)
- **Onda / ordem:** Onda 7 · depois de E170 · paralelizável com E165, E166, E167, E168, E169
- **Objetivo de negócio:** Libera a construção da página que o cliente vai responder.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** D04 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** A migration está mergeada e testada em banco descartável. survey_responses tem poucas ou nenhuma linha em produção; a contagem exata deve ser feita na hora, porque a migration converte as pendentes.
- **Escopo, fazer:**
  1. Contar survey_responses por answers->>'_status' e guardar o resultado.
  2. Rodar dry-run e depois aplicar pelo workflow 'Aplicar migration (manual)'.
  3. Regerar src/integrations/supabase/types.ts com as colunas novas.
- **Escopo, NÃO fazer:** Não aplicar se o dry-run mudar mais linhas que as contadas.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_pesquisa_link_individual.sql` ⚠ criado na etapa E170; `src/integrations/supabase/types.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] select count(*) from information_schema.columns where table_name='survey_responses' and column_name in ('token_hash','expira_em','respondida_em','status') → 4
  - [ ] select count(*) from survey_responses → mesmo total de antes
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Em produção: A aba Pesquisas de /call-library continua listando as respostas antigas.
  - [ ] Inventário atualizado: FP-008 → parcial, fecha na E174
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Rodar o SQL de rollback do cabeçalho.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E172 · Criar a função pública que abre e recebe a resposta da pesquisa

- **Rastreio:** FP-008 (evidência na matriz)
- **Onda / ordem:** Onda 7 · depois de E105, E171 · paralelizável com E164, E165, E166, E168, E169
- **Objetivo de negócio:** O cliente consegue responder sem login e a nota entra no NPS.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D04 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** send-survey cria a linha pendente e devolve só response_id (handler.ts:67-74), sem link. Não existe função pública que mostre as perguntas nem que receba a nota. O projeto está no teto de 100 funções: depende de vaga liberada.
- **Escopo, fazer:**
  1. Em send-survey, gerar o token, gravar só o hash e devolver o link /pesquisa/<token>.
  2. Criar survey-public (verify_jwt=false): GET devolve nome e perguntas; POST valida nota de 0 a 10 e texto e grava pela função do banco.
  3. Limitar por IP com checkRateLimitDB e testar token inválido, expirado, repetido e válido.
- **Escopo, NÃO fazer:** Não devolver nome, telefone ou e-mail do cliente na resposta pública.
- **Arquivos/objetos esperados:** `supabase/functions/send-survey/handler.ts`; `supabase/functions/survey-public/index.ts` (novo); `supabase/functions/survey-public/index.test.ts` (novo); `supabase/config.toml`; `supabase/functions/_shared/rate-limit.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] deno test -A supabase/functions/survey-public/ → 4 casos: válido 200, inválido 404, expirado 410, repetido 409
  - [ ] node scripts/ci/check-verify-jwt.mjs → sem erro
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: GET em survey-public com token inexistente responde 404 em JSON.
  - [ ] Inventário atualizado: FP-008 → parcial, fecha na E174
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Despublicar survey-public e reverter o commit de send-survey.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E173 · Criar a página pública onde o cliente responde a pesquisa

- **Rastreio:** FP-008 (evidência na matriz)
- **Onda / ordem:** Onda 7 · depois de E172 · paralelizável com E165, E166, E167, E168, E169
- **Objetivo de negócio:** O cliente responde em poucos segundos pelo celular.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D04 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** publicRoutes.tsx já serve páginas sem login, como /chat-widget (linha 31). Não existe rota de pesquisa. A função survey-public entrega nome, perguntas e recebe nota e comentário por token.
- **Escopo, fazer:**
  1. Criar /pesquisa/:token fora do AppLayout: nota de 0 a 10, comentário opcional e botão Enviar.
  2. Tratar link inválido, expirado e já respondido com mensagem própria.
  3. Teste de componente para os 4 estados, com envio bloqueado no duplo clique.
- **Escopo, NÃO fazer:** Não carregar sessão, menu nem dado interno na página pública.
- **Arquivos/objetos esperados:** `src/pages/PesquisaPublica.tsx` (novo); `src/pages/__tests__/PesquisaPublica.test.tsx` (novo); `src/routes/publicRoutes.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] npx vitest run src/pages/__tests__/PesquisaPublica.test.tsx → passa nos 4 estados
  - [ ] node scripts/check-bundle-budget.mjs após o build → dentro do limite
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: https://hello-v3.vercel.app/pesquisa/token-invalido mostra 'link inválido' sem pedir login.
  - [ ] Inventário atualizado: FP-008 → parcial, fecha na E174
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit; o link volta a dar página não encontrada.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E174 · Enviar a pesquisa ao contato escolhido pelo Zapp Web

- **Rastreio:** FP-008 (evidência na matriz)
- **Onda / ordem:** Onda 7 · depois de E165, E173 · paralelizável com E164, E166, E167, E168, E169
- **Objetivo de negócio:** A pesquisa chega de fato ao cliente e a taxa de resposta passa a existir.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D04 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** SurveysPanel.tsx pede o ID do contato digitado à mão e, após a correção da onda 1, só registra o pedido. Já existirão o link individual devolvido por send-survey e a função que abre o Zapp com texto pronto.
- **Escopo, fazer:**
  1. Trocar o campo de ID por busca de contato por nome ou telefone.
  2. Ao enviar: chamar send-survey, montar a mensagem com o link e abrir o Zapp; oferecer também 'Copiar link'.
  3. Mostrar pendentes, respondidas e expiradas pelo novo campo status.
- **Escopo, NÃO fazer:** Não disparar em lote: um contato por vez.
- **Arquivos/objetos esperados:** `src/components/call-library/SurveysPanel.tsx`; `src/hooks/useSurveys.ts`; `src/hooks/__tests__/useSurveys.coverage.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] npx vitest run src/hooks/__tests__/useSurveys.coverage.test.tsx → passa com o caso 'devolve o link'
  - [ ] grep -n 'ID do contato' src/components/call-library/SurveysPanel.tsx → 0 linhas
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Escolher um contato e enviar abre o Zapp com a mensagem e o link; após responder, o NPS muda.
  - [ ] Inventário atualizado: FP-008 → resolvido (E174)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit; links já enviados continuam valendo.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E175 · Verificar a onda 7 em produção: WhatsApp, pesquisa, Singu e escala

- **Rastreio:** IDs fechados na onda 7 (10, ver matriz)
- **Onda / ordem:** Onda 7 · depois de E158 a E174 · fecha a onda, não corre em paralelo
- **Objetivo de negócio:** provar que o atendente responde pelo Zapp, a pesquisa vai e volta, e a escala muda de verdade.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A onda 7 vai da E158 à E174. "Mergeado" não prova que está no ar: a medição de 30/12 achou migrations mergeadas e ausentes em produção.
- **Escopo, fazer:**
  1. Conferir no CSV se todas as etapas da onda estão concluídas ou bloqueadas com motivo.
  2. Executar, só com leitura e contas de teste, cada item do checklist abaixo e colar a saída.
  3. Se um falhar, reabrir a etapa que o entregou, com a saída; não corrigir aqui.
- **Escopo, NÃO fazer:** não corrigir código nem banco nesta etapa.
- **Arquivos/objetos esperados:** `plano_200_etapas.csv`; `docs/qa/05-PROGRESSO.md`
- **Checklist de conclusão:**
  - [ ] Resposta escrita no Inbox abre o Zapp Web com o contato e o texto
  - [ ] Pesquisa enviada a um número próprio → 1 resposta com `score` no banco
  - [ ] Contato já cadastrado no Singu é achado pelo telefone ao criar contato no Hello
  - [ ] Troca de turno aprovada → os 2 turnos trocados e `approved_by` preenchido
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
- **Evidência a anexar no fechamento:** saída de cada comando, consulta ou requisição.
- **Rollback:** nada muda em produção.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
