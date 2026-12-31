# Onda 5: Base: banco, esteira, publicação e testes

Objetivo: erro é pego antes de chegar ao usuário e correção mergeada chega à produção. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E134 · Rodar axe-core em 18 telas internas do dia a dia

- **Rastreio:** FP-096 (evidência na matriz)
- **Onda / ordem:** Onda 5 · depois de E133 · paralelizável com E130, E135, E136, E137, E138
- **Objetivo de negócio:** As telas mais usadas pela equipe funcionam com teclado e leitor de tela.
- **Tipo:** teste · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Com as 12 públicas, 18 telas internas completam as 30 pedidas. As rotas estão em src/routes/protectedRoutes.tsx. Sugestão: painel, chamadas, discador, histórico, contatos, caixa de entrada, retornos, filas, supervisão, gravações, relatórios, coaching, negócios, contas, cadências, escala, ramais e configurações.
- **Escopo, fazer:**
  1. Abrir as 18 telas logado no Supabase fictício do CI (helpers/supabase-ficticio.mjs, PR #962), semeando dados mínimos.
  2. Corrigir violações critical; guardar as serious em lista por tela no spec, que só pode diminuir.
  3. Imprimir no log a contagem por tela.
- **Escopo, NÃO fazer:** Não tratar aqui contraste e aparência que já estão no plano de design.
- **Arquivos/objetos esperados:** `tests/e2e/a11y-internas.spec.ts` (novo); `src/routes/protectedRoutes.tsx`; `tests/e2e/helpers/supabase-ficticio.mjs`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] bunx playwright test tests/e2e/a11y-internas.spec.ts → 18 passed, 0 violação critical
  - [ ] Uma violação serious a mais que a lista da tela → o teste falha
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Inventário atualizado: FP-096 → resolvido (E134)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E135 · Pôr em migration a função do gráfico de volume que só existe em produção

- **Rastreio:** FP-164 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E132, E133, E134, E136, E137
- **Objetivo de negócio:** Um banco recriado a partir do repositório volta com o gráfico de volume funcionando.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** useDashboardData.ts:106 usa get_call_volume_stats. O retrato de 25/12 traz a versão de scripts/fix-get-call-volume-stats.sql, com bloco joined. A única migration que cria a função (20260507210817) ordena por h.h depois do json_agg, o que o Postgres recusa na execução. A auditoria chamou o SQL de órfão.
- **Escopo, fazer:**
  1. Criar migration com o corpo idêntico ao de produção, search_path e grants atuais; rollback em comentário.
  2. Criar teste que chama a função no Postgres descartável e confere 24 linhas de hora.
  3. Apagar scripts/fix-get-call-volume-stats.sql.
  4. Após a aprovação e o merge, aplicar pelo workflow manual de migrations.
- **Escopo, NÃO fazer:** Não mudar o resultado da função nem editar a migration antiga.
- **Arquivos/objetos esperados:** `supabase/migrations/<data>_get_call_volume_stats_versionada.sql` (novo); `supabase/tests/get_call_volume_stats_rls_test.sql` (novo); `scripts/fix-get-call-volume-stats.sql`; `supabase/migrations/20260507210817_17861cb9-6603-40aa-841e-9a130923b865.sql`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] bash scripts/ci/run-rls-tests.sh → 0 falhas, com o teste novo
  - [ ] O mesmo teste sem a migration nova → falha, provando a divergência
  - [ ] node scripts/ci/check-migrations.mjs → OK
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Em produção: pg_get_functiondef de get_call_volume_stats igual antes e depois do apply; gráfico de volume do painel segue com 24 horas
  - [ ] Inventário atualizado: FP-164 → resolvido (E135)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Reaplicar o corpo salvo no retrato de 25/12.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E136 · Tratar o erro nas leituras que hoje mostram vazio quando falham

- **Rastreio:** ET-201 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E133, E134, E135, E137, E138
- **Objetivo de negócio:** Falha de leitura aparece como erro, não como lista vazia.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Restam 12 leituras que pegam só `data`: linha do tempo de coaching, lista de IP, avisos, sentimento ao vivo, gravação, integrações, sussurro, conquistas, conversas, sessão, MFA e painel do supervisor. Alertas, discador e retornos já foram tratados (#982, #991, #1015). Em sessão e MFA, o vazio pode ser lido como "sem proteção".
- **Escopo, fazer:**
  1. Ler `error` em cada ponto e propagar para o estado de erro da tela ou registro.
  2. Em sessão e MFA, tratar falha como desconhecido, nunca como desligado.
  3. Estender `guard-supabase-error.mjs` para barrar novos casos, sem contar `auth.getUser()`.
- **Escopo, NÃO fazer:** Não esconder o erro com valor padrão nem mudar consultas.
- **Arquivos/objetos esperados:** `src/components/conversation-intelligence/CoachingTimeline.tsx`; `src/hooks/useIPWhitelist.ts`; `src/hooks/useCallRecording.ts`; `src/hooks/useSupervisorPanel.ts`; `src/hooks/useConversations.ts`; `src/hooks/useLiveSentiment.ts`; `src/lib/session/index.ts`; `src/lib/mfa/index.ts`; `scripts/guard-supabase-error.mjs`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `node scripts/guard-supabase-error.mjs` termina com código 0 com a regra nova.
  - [ ] Teste de MFA com erro de leitura não mostra "desativado".
  - [ ] Lista de pontos corrigidos na PR soma 12 ou justifica a diferença.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Inventário atualizado: ET-201 → resolvido (E136)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy.
- **Rollback:** Reverter o commit da PR; só front e guard.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E137 · Levar o identificador da requisição às edges de escrita e à auditoria

- **Rastreio:** ET-229 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E134, E135, E136, E138, E139
- **Objetivo de negócio:** Um erro relatado pode ser seguido da tela até a edge e a auditoria.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** G · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O front já gera o identificador e o grava em `client_errors`. Só 3 edges usam `withRequestLog`, e `log_audit_event` recebe detalhes sem o identificador. Dá para incluí-lo em `p_details`, sem mudar o banco.
- **Escopo, fazer:**
  1. Envolver com `withRequestLog` as edges que gravam dado e são chamadas pela tela, em lista fechada na PR.
  2. Incluir `correlation_id` em `p_details` em `useAuditLog.ts` e `src/lib/audit/index.ts`.
  3. Teste: mesmo identificador na resposta da edge e no detalhe da auditoria.
- **Escopo, NÃO fazer:** Não registrar corpo da requisição nem dado pessoal no log.
- **Arquivos/objetos esperados:** `supabase/functions/_shared/observability.ts`; `src/hooks/useAuditLog.ts`; `src/lib/audit/index.ts`; `src/lib/tracing.ts`; `supabase/functions/*/index.ts`; `supabase/functions/*/handler.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `grep -rl "withRequestLog" supabase/functions --include=index.ts --include=handler.ts | wc -l` é igual à lista fechada mais 3.
  - [ ] Teste da auditoria encontra `correlation_id` nos detalhes.
  - [ ] `deno test -A supabase/functions/_shared/` passa.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: Uma ação em produção tem o mesmo identificador no log da edge e em `audit_logs`.
  - [ ] Inventário atualizado: ET-229 → resolvido (E137)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit; as edges anteriores são republicadas.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E138 · Corrigir a dica dos gráficos no tema escuro e cobrir no guard

- **Rastreio:** ET-275 (evidência na matriz)
- **Onda / ordem:** Onda 5 · depois de E040, E098 · paralelizável com E135, E136, E137, E139, E140
- **Objetivo de negócio:** A dica do gráfico fica legível no tema escuro em todas as telas.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** `DashboardCharts.tsx` já tem o estilo certo. Outras 7 telas usam a dica padrão do recharts, de fundo branco, com texto claro no tema escuro. O `check-dark-theme.mjs` não olha gráfico.
- **Escopo, fazer:**
  1. Extrair o estilo do `DashboardCharts.tsx` para um módulo comum.
  2. Usar nas 7 telas com dica padrão.
  3. Fazer o guard falhar com `<Tooltip` do recharts sem estilo.
- **Escopo, NÃO fazer:** Não mudar cores das séries nem disposição dos gráficos.
- **Arquivos/objetos esperados:** `src/components/executive/DashboardCharts.tsx`; `src/pages/ContactInsights.tsx`; `src/pages/admin/SecurityAuditDashboard.tsx`; `src/components/observability/HealthTab.tsx`; `src/components/observability/VitalsTab.tsx`; `src/pages/RateLimitDashboard.tsx`; `src/pages/FinancialImpact.tsx`; `src/components/executive/QualityTrunkDashboard.tsx`; `scripts/ci/check-dark-theme.mjs`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `node scripts/ci/check-dark-theme.mjs` termina com código 0.
  - [ ] Teste do guard falha com um exemplo de dica sem estilo.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Em `/financial-impact` no tema escuro, a dica do gráfico tem fundo escuro.
  - [ ] Inventário atualizado: ET-275 → resolvido (E138)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit da PR; só front.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E139 · Abrir aviso automático quando a credencial de publicação deixar de funcionar

- **Rastreio:** FP-001 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E136, E137, E138, E140, E141
- **Objetivo de negócio:** A próxima queda é percebida no mesmo dia, não depois de correções paradas.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A credencial caiu em novembro e de 20 a 27/12, uma semana de correções paradas. O contexto.yml:261 vê o erro e só escreve um aviso no log. O deploy-watchdog.yml (#1000) já abre e fecha issue sozinho a cada 30 min, mas só olha execuções paradas na fila, não credencial recusada.
- **Escopo, fazer:**
  1. No deploy-watchdog.yml, acrescentar um passo que consulta a lista de funções com SUPABASE_ACCESS_TOKEN e olha só o código HTTP.
  2. Com 401 ou 403, abrir ou reaproveitar a issue "Credencial do Supabase recusada: funções não publicam"; com 200, fechar a issue.
  3. Outro código, como 5xx ou sem resposta: escrever no log e não abrir issue.
- **Escopo, NÃO fazer:** Não imprimir a resposta nem o segredo; não comentar a cada rodada na mesma issue.
- **Arquivos/objetos esperados:** `.github/workflows/deploy-watchdog.yml`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] rodada com SUPABASE_ACCESS_TOKEN inválido em branch de teste → 1 issue aberta
  - [ ] segunda rodada inválida → continua 1 issue, sem comentário novo; rodada válida → issue fechada
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Em produção: Com a credencial válida, nenhuma issue com esse título aberta
  - [ ] Inventário atualizado: FP-001 → resolvido (E139)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** git revert da PR do workflow.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E140 · Fazer o Entrar com Google usar o login do próprio Supabase

- **Rastreio:** OBS-DEP-02 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E136, E137, E138, E139, E142
- **Objetivo de negócio:** O acesso com Google deixa de depender de um serviço que pode ser desligado.
- **Tipo:** código-front · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D08 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** Login.tsx:17,182 chama lovable.auth.signInWithOAuth, do pacote @lovable.dev/cloud-auth-js (package.json:29, src/integrations/lovable/index.ts). O retrato de 25/12 mostra 1 usuário com Google. A senha passou para a função de login (#974); o botão Google não. Se o provedor Google está ligado no Supabase com credencial própria está ⚠ confirmar no painel.
- **Escopo, fazer:**
  1. Confirmar no Supabase Auth o provedor Google ativo e a URL de retorno https://hello-v3.vercel.app.
  2. Trocar a chamada por supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo } }).
  3. Remover src/integrations/lovable e o pacote do package.json e do bun.lock.
  4. Testes: clique chama o cliente Supabase; erro mostra aviso e libera o botão.
- **Escopo, NÃO fazer:** Não mexer em login por senha, passkey ou trava de tentativas; não remover antes de o provedor estar ativo.
- **Arquivos/objetos esperados:** `src/pages/Login.tsx`; `src/integrations/lovable/index.ts`; `package.json`; `bun.lock`; `src/pages/__tests__/Login.google.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `grep -rn "cloud-auth-js\|integrations/lovable" src package.json` → vazio
  - [ ] `npx vitest run src/pages/__tests__/Login.google.test.tsx src/pages/__tests__/Login.lockout.test.tsx` → 0 falhas
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Entrar com Google em produção volta logado para /dashboard ou /
  - [ ] Inventário atualizado: OBS-DEP-02 → parcial, fecha na E141
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert da PR; o pacote volta pelo bun.lock.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E141 · Desconectar a Lovable do repositório e remover o plugin dela do build

- **Rastreio:** OBS-DEP-02 (evidência na matriz)
- **Onda / ordem:** Onda 5 · depois de E140 · paralelizável com E136, E137, E138, E139, E142
- **Objetivo de negócio:** Só mudança revisada chega ao site: nenhum robô escreve direto na versão publicada.
- **Tipo:** infra · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** D08 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** trilha-de-producao.md registra a produção na Vercel e a Lovable como trilha antiga não desligada. AGENTS.md:87-89 avisa que o robô grava direto na main; nos 173 commits desde 12/12 não há nenhum dele. O build ainda carrega lovable-tagger em desenvolvimento (vite.config.ts:46-49, package.json:65).
- **Escopo, fazer:**
  1. Remover o acesso do app da Lovable a este repositório (GitHub, Settings, Integrations) e despublicar o projeto antigo.
  2. Tirar lovable-tagger do vite.config.ts, package.json e bun.lock.
  3. Atualizar trilha-de-producao.md com a data do desligamento.
- **Escopo, NÃO fazer:** Não apagar o projeto na Lovable antes de 30 dias; origens da Lovable no CORS são da E049.
- **Arquivos/objetos esperados:** `vite.config.ts`; `package.json`; `bun.lock`; `docs/agentes/trilha-de-producao.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] `grep -n "lovable-tagger" vite.config.ts package.json` → vazio
  - [ ] `bun run build` → rc 0
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Em produção: hello-v3.vercel.app abre normalmente e a preview antiga da Lovable não responde mais
  - [ ] Inventário atualizado: OBS-DEP-02 → resolvido (E141)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Reinstalar o app da Lovable no repositório e git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E142 · Usar um só endereço oficial nas páginas públicas e no compartilhamento

- **Rastreio:** OBS-DEP-01 (evidência na matriz)
- **Onda / ordem:** Onda 5 · depois de E043 · paralelizável com E137, E138, E139, E140, E141
- **Objetivo de negócio:** Busca, links compartilhados e e-mail de contato passam a apontar para um endereço que é da empresa.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D19 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** index.html:9 declara como oficial https://callcenterpro.app/, e VsThreeCPlus.tsx:146 dá contato@callcenterpro.app. A produção medida é hello-v3.vercel.app (trilha-de-producao.md; APP_SITE_URL em .env.example). A posse de callcenterpro.app está ⚠ confirmar. A imagem de compartilhamento vem de uma prévia antiga (index.html:15,20).
- **Escopo, fazer:**
  1. Aplicar o endereço decidido em canonical e nas páginas que citam o domínio.
  2. Trocar contato@callcenterpro.app pelo contato decidido.
  3. Pôr a imagem de compartilhamento em public/ e apontar og:image e twitter:image para ela.
- **Escopo, NÃO fazer:** Não comprar domínio nem mexer em DNS nesta PR.
- **Arquivos/objetos esperados:** `index.html`; `src/pages/marketing/VsThreeCPlus.tsx`; `public/og-image.png` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `grep -rn "callcenterpro.app" index.html src` → só o endereço decidido ou vazio
  - [ ] `grep -n "r2.dev" index.html` → vazio
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: O código-fonte de hello-v3.vercel.app mostra o canonical decidido
  - [ ] Inventário atualizado: OBS-DEP-01 → resolvido (E142)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E143 · Verificar a onda 5 em produção: esteira, publicação e testes

- **Rastreio:** IDs fechados na onda 5 (36, ver matriz)
- **Onda / ordem:** Onda 5 · depois de E110 a E142 · fecha a onda, não corre em paralelo
- **Objetivo de negócio:** provar que erro é pego antes de chegar ao usuário e correção mergeada chega à produção.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A onda 5 vai da E110 à E142. "Mergeado" não prova que está no ar: a medição de 30/12 achou migrations mergeadas e ausentes em produção.
- **Escopo, fazer:**
  1. Conferir no CSV se todas as etapas da onda estão concluídas ou bloqueadas com motivo.
  2. Executar, só com leitura e contas de teste, cada item do checklist abaixo e colar a saída.
  3. Se um falhar, reabrir a etapa que o entregou, com a saída; não corrigir aqui.
- **Escopo, NÃO fazer:** não corrigir código nem banco nesta etapa.
- **Arquivos/objetos esperados:** `plano_200_etapas.csv`; `docs/qa/05-PROGRESSO.md`
- **Checklist de conclusão:**
  - [ ] Última run do `ci.yml` na `main` → verde, com os guards novos listados no log
  - [ ] Funções cuja publicação é anterior ao último commit dos próprios arquivos → 0
  - [ ] `grep -rn "ignore: true" supabase/functions --include=*test.ts` → só os casos com motivo escrito
  - [ ] Run com SUPABASE_ACCESS_TOKEN inválido em branch de teste → 1 issue aberta
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
- **Evidência a anexar no fechamento:** saída de cada comando, consulta ou requisição.
- **Rollback:** nada muda em produção.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
