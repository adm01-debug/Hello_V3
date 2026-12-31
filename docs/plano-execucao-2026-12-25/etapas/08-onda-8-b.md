# Onda 8: Desempenho e organização do código

Objetivo: telas mais leves de manter e roteiro de incidente que funciona. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E183 · Dividir usePredictiveDialer, useDNCCompliance e useContacts por responsabilidade

- **Rastreio:** FP-018 (evidência na matriz)
- **Onda / ordem:** Onda 8 · depois de E127 · paralelizável com E180, E181, E182, E184, E185
- **Objetivo de negócio:** Mudar regra do discador ou de contato sem carregar um arquivo de 500 linhas.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** usePredictiveDialer.ts (508) mistura campanha, fila, ligação ativa e tempo real; as consultas já estão em predictive-dialer/api.ts. useDNCCompliance.ts (443) junta lista de bloqueio, horário e configurações. useContacts.ts (440) junta lista, gravação e interações. Os 3 têm teste de cobertura.
- **Escopo, fazer:**
  1. Discador: extrair a ligação ativa (:206-371) e a assinatura em tempo real (:446-479).
  2. Bloqueio: extrair configurações e importação em lote.
  3. Contatos: extrair interações (:331-405).
  4. Manter o retorno público dos 3 hooks idêntico.
- **Escopo, NÃO fazer:** Não mudar a ordem das checagens antes de discar.
- **Arquivos/objetos esperados:** `src/hooks/usePredictiveDialer.ts`; `src/hooks/useDNCCompliance.ts`; `src/hooks/useContacts.ts`; `src/hooks/predictive-dialer/api.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] wc -l nos 3 arquivos → todos abaixo de 400
  - [ ] npx vitest run usePredictiveDialer useDNCCompliance useContacts → 0 falhas sem editar os testes
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: No site, importar 2 números para a lista de bloqueio mostra a contagem de antes
  - [ ] Inventário atualizado: FP-018 → parcial, fecha na E184
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E184 · Dividir useSipCall, useMultiChannelCall e UnifiedSoftphone

- **Rastreio:** FP-018 (evidência na matriz)
- **Onda / ordem:** Onda 8 · depois de E132, E149 · paralelizável com E181, E182, E183, E185, E186
- **Objetivo de negócio:** O coração da telefonia fica em partes testáveis, sem mudar a ligação.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** G · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** useSipCall.ts (497) junta conexão (:141-288), chamada (:290-446) e áudio. useMultiChannelCall.ts (449) junta canais, espera, gravação e conferência (:394-430). UnifiedSoftphone.tsx (435) concentra início e fim da ligação. Existem testes de cobertura, de regra de discagem e de falhas.
- **Escopo, fazer:**
  1. useSipCall: extrair a conexão e a reconexão.
  2. useMultiChannelCall: extrair conferência e gravação de espera no banco.
  3. UnifiedSoftphone: extrair iniciar e encerrar ligação para um hook.
  4. Uma ligação de teste antes e outra depois, com ramal real.
- **Escopo, NÃO fazer:** Não começar antes de a ligação real estar provada na onda de telefonia. Não mudar tempos nem códigos SIP.
- **Arquivos/objetos esperados:** `src/hooks/useSipCall.ts`; `src/hooks/useMultiChannelCall.ts`; `src/components/calls/UnifiedSoftphone.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] wc -l nos 3 arquivos → todos abaixo de 400
  - [ ] npx vitest run src/hooks src/components/calls → 0 falhas sem editar os testes
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Ligação de teste com ramal real: registra, toca, atende, coloca em espera e desliga, com linha em call_sessions
  - [ ] Inventário atualizado: FP-018 → resolvido (E184)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E185 · Mover 27 arquivos de apoio de src/pages para src/components

- **Rastreio:** FP-161 (evidência na matriz)
- **Onda / ordem:** Onda 8 · sem dependência direta · paralelizável com E182, E183, E184, E186, E187
- **Objetivo de negócio:** Em src/pages ficam só telas com rota, e a contagem de páginas volta a ser confiável.
- **Tipo:** limpeza · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Vivem em src/pages sem ser tela: roles (6 arquivos), two-factor (5), call-analytics (7) e admin/database-health (9). São importados só pelas páginas Roles, TwoFactorAuth, CallAnalytics e admin/DatabaseHealth. A auditoria contou 21.
- **Escopo, fazer:**
  1. git mv das 4 pastas para src/components/, com os testes de roles; useRoles.ts vai para src/hooks/.
  2. Ajustar os imports das 4 páginas e dos testes.
- **Escopo, NÃO fazer:** Só mover e ajustar import: nenhuma linha de lógica muda. marketing/ e admin/*.tsx são telas e ficam.
- **Arquivos/objetos esperados:** `src/pages/roles/RolesTable.tsx`; `src/pages/roles/useRoles.ts`; `src/pages/two-factor/TotpCard.tsx`; `src/pages/call-analytics/KpiCards.tsx`; `src/pages/admin/database-health/BloatCard.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] ls -d src/pages/{roles,two-factor,call-analytics,admin/database-health} → 4 "No such file"
  - [ ] bun run type-check → 0 erros
  - [ ] npx vitest run → 0 falhas
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Inventário atualizado: FP-161 → resolvido (E185)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy.
- **Rollback:** git revert da PR; nada muda no banco.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E186 · Criar docs/incidents com modelo e registrar os três incidentes de dezembro

- **Rastreio:** FP-138 (evidência na matriz)
- **Onda / ordem:** Onda 8 · sem dependência direta · paralelizável com E183, E184, E185, E187, E188
- **Objetivo de negócio:** A causa de cada queda fica escrita e não se repete por esquecimento.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O roteiro exige docs/incidents/AAAA-MM-DD-titulo.md para P1 e P2 (incident-response.md, "Pós-incidente"), mas a pasta não existe. Já há matéria-prima: site em 402 de 07 a 11/12 (A-311), esteira parada por falta de máquina em 12 e 13/12 (A-351) e credencial de publicação recusada de 20 a 27/12 (retrato de 25/12, inventário de 28/12).
- **Escopo, fazer:**
  1. Criar o modelo com linha do tempo, impacto, causa raiz em 5 porquês, correção e prevenção.
  2. Escrever os três registros só com fatos do 05-PROGRESSO.md e do retrato, citando a linha.
  3. Ligar cada prevenção à etapa deste plano que a implementa.
- **Escopo, NÃO fazer:** Não incluir valor de segredo, IP de usuário ou dado de cliente.
- **Arquivos/objetos esperados:** `docs/incidents/MODELO.md` (novo); `docs/incidents/2026-12-07-site-402.md` (novo); `docs/incidents/2026-12-12-ci-sem-runner.md` (novo); `docs/incidents/2026-12-20-credencial-publicacao.md` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `ls docs/incidents/2026-12-*.md | wc -l` → 3
  - [ ] `grep -c "^## " docs/incidents/*.md` → mesmo número nos quatro arquivos
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Inventário atualizado: FP-138 → resolvido (E186)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E187 · Fazer o catálogo de funções reconhecer todas as formas de exigir login

- **Rastreio:** FP-039 (evidência na matriz)
- **Onda / ordem:** Onda 8 · sem dependência direta · paralelizável com E184, E185, E186, E188, E189
- **Objetivo de negócio:** A lista de funções abertas passa a mostrar só as que são mesmo públicas.
- **Tipo:** ci · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** gerar-catalogo-edges.mjs:85-95 procura auth.getUser e o cabeçalho; desde a #931 lê também handler.ts. Não reconhece requireRole, requireUser (de _shared/auth.ts), getClaims nem token de rotina. Por isso o catálogo chama de "publico" a rls-audit, check-alerts, process-digest e analyze-talk-ratio, que exigem login ou papel, e de "header-only" as 5 com getClaims.
- **Escopo, fazer:**
  1. Ensinar auth() a reconhecer requireRole, requireUser, exigirSessao, exigirAdmin, getClaims e token de cron ou HMAC, com uma classe para rotina/webhook.
  2. Criar teste com um caso por classe.
  3. Regenerar docs/edge-functions/README.md.
- **Escopo, NÃO fazer:** Não mudar nenhuma função; a decisão de ser pública continua no código e no config.toml.
- **Arquivos/objetos esperados:** `scripts/inventario/gerar-catalogo-edges.mjs`; `scripts/inventario/__tests__/catalogo-auth.test.mjs` (novo); `docs/edge-functions/README.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `node --test scripts/inventario/__tests__/catalogo-auth.test.mjs` → 0 falhas
  - [ ] no catálogo, rls-audit e process-digest → admin/supervisor; analyze-talk-ratio → autenticado
  - [ ] `node scripts/inventario/gerar-catalogo-edges.mjs --check` → rc 0
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Inventário atualizado: FP-039 → resolvido (E187)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E188 · Subir o piso de cobertura de testes para o valor medido depois da limpeza

- **Rastreio:** FP-133 (evidência na matriz)
- **Onda / ordem:** Onda 8 · depois de E127, E128 · paralelizável com E184, E185, E186, E187, E189
- **Objetivo de negócio:** A proteção por testes só pode aumentar, nunca cair sem ninguém ver.
- **Tipo:** ci · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D32 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** vitest.config.ts:33-36 trava em 54% de linhas, 43% de funções, 40% de ramos e 53% de instruções, medidos em 29/11 sobre src inteiro. O roadmap falava em 80%. As edges têm testes próprios no Deno e não entram nessa conta.
- **Escopo, fazer:**
  1. Rodar npx vitest run --coverage na main e anotar os 4 números.
  2. Gravar no vitest.config.ts o inteiro logo abaixo de cada medida, com data e comando no comentário.
  3. Listar na PR as 10 pastas com menor cobertura e mais linhas.
- **Escopo, NÃO fazer:** Não excluir arquivo da conta para o número subir.
- **Arquivos/objetos esperados:** `vitest.config.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] npx vitest run --coverage → exit 0 com os pisos novos
  - [ ] git diff vitest.config.ts → os 4 valores maiores ou iguais a 54, 43, 40 e 53
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Inventário atualizado: FP-133 → resolvido (E188)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** git revert do vitest.config.ts.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E189 · Reescrever o roteiro de incidente com os painéis e contatos reais

- **Rastreio:** FP-038, FP-099, FP-136 (evidência na matriz)
- **Onda / ordem:** Onda 8 · sem dependência direta · paralelizável com E184, E185, E186, E187, E188
- **Objetivo de negócio:** Quando o sistema cair, quem atende sabe onde olhar e quem avisar.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D20 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** 
  - incident-response.md:26,46 manda olhar Lovable Cloud e :53,123 acionar o suporte Lovable. O banco e as funções são do Supabase (cfmlmcdyjuotqobjapng) e o site é da Vercel (hello-v3). O roteiro não cobre as duas quedas que já ocorreram: site com 402 (A-311, 07 a 11/12) e funções sem publicar (A-302, A-336 e de 20 a 27/12).
  - incident-response.md:119-124 aponta canal #oncall e dpo@empresa.com.br, e as severidades (:13-18) contam com plantão. .github/SECURITY.md:5-20 é modelo herdado: versões 1.x, e-mail security@hello.app e resposta em 48 h. O repositório é público, então esse texto é o que o mundo lê.
- **Escopo, fazer:**
  1. Trocar os quatro passos pelos caminhos do Supabase (Edge Functions, Logs; Database, Query performance) e pelo suporte do Supabase.
  2. Acrescentar "site fora do ar com 402" e "função aprovada que não foi ao ar", com sintoma, comando e ação.
  3. Usar x-correlation-id, que as funções devolvem hoje, junto do x-request-id.
  4. Preencher responsável técnico, encarregado de dados e canal de aviso conforme a decisão.
  5. Reescrever SECURITY.md em português: versão única (main), canal real e prazo que será cumprido.
  6. Ajustar a tabela de severidades a quem de fato responde e em que horário.
- **Escopo, NÃO fazer:** Não inventar tempo de resposta nem plantão. Não publicar telefone pessoal: usar endereço da empresa.
- **Arquivos/objetos esperados:** `docs/runbooks/incident-response.md`; `.github/SECURITY.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `grep -ni "lovable" docs/runbooks/incident-response.md` → vazio
  - [ ] cada SELECT do roteiro cita tabela presente em docs/contexto/supabase/tables/public da branch contexto → 0 ausentes
  - [ ] `grep -rnE "empresa.com.br|hello.app|#oncall" docs/runbooks .github/SECURITY.md` → vazio
  - [ ] mensagem de teste enviada a cada endereço publicado → recebida (anotar data na PR)
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Inventário atualizado: FP-038, FP-099, FP-136 → resolvido (E189)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E190 · Verificar a onda 8 em produção: código dividido, cobertura e roteiro de incidente

- **Rastreio:** IDs fechados na onda 8 (11, ver matriz)
- **Onda / ordem:** Onda 8 · depois de E176 a E189 · fecha a onda, não corre em paralelo
- **Objetivo de negócio:** provar que telas mais leves de manter e roteiro de incidente que funciona.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A onda 8 vai da E176 à E189. "Mergeado" não prova que está no ar: a medição de 30/12 achou migrations mergeadas e ausentes em produção.
- **Escopo, fazer:**
  1. Conferir no CSV se todas as etapas da onda estão concluídas ou bloqueadas com motivo.
  2. Executar, só com leitura e contas de teste, cada item do checklist abaixo e colar a saída.
  3. Se um falhar, reabrir a etapa que o entregou, com a saída; não corrigir aqui.
- **Escopo, NÃO fazer:** não corrigir código nem banco nesta etapa.
- **Arquivos/objetos esperados:** `plano_200_etapas.csv`; `docs/qa/05-PROGRESSO.md`
- **Checklist de conclusão:**
  - [ ] `wc -l` dos arquivos divididos → abaixo do que cada etapa fixou
  - [ ] `node scripts/check-bundle-budget.mjs` → sai 0
  - [ ] Piso de cobertura em `vite.config.ts` maior que o de 31/12
  - [ ] Roteiro de incidente sem `dpo@empresa` nem `security@hello.app`: `grep -rn` nos dois → 0
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
- **Evidência a anexar no fechamento:** saída de cada comando, consulta ou requisição.
- **Rollback:** nada muda em produção.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
