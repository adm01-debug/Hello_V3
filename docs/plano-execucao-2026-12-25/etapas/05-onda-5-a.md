# Onda 5: Base: banco, esteira, publicação e testes

Objetivo: erro é pego antes de chegar ao usuário e correção mergeada chega à produção. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E110 · Preparar no banco a troca de tronco em uma operação e o registro de uso

- **Rastreio:** FP-132, FP-091 (evidência na matriz)
- **Onda / ordem:** Onda 5 · depois de E011 · paralelizável com E112, E113, E114, E115, E116
- **Objetivo de negócio:** Erro no meio da troca não deixa ramal sem linha, e o painel sabe quantas linhas estão ocupadas.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - BulkAssignTrunkDialog.tsx:64 apaga o tronco primário e :75 insere o novo em outra chamada. O índice único (agent_id, trunk_id) recusa o insert se o ramal já tem aquele tronco como secundário. O delete já foi feito, e o ramal fica sem primário.
  - useTrunkRealtimeMetrics.ts:35 conta linhas de voip_trunk_usage_metrics sem `ended_at`. A função `record_trunk_usage` só grava no fim da chamada, já com `ended_at`. Por isso a ocupação é sempre 0.
- **Escopo, fazer:**
  1. Escrever a função `definir_tronco_primario(p_agent_ids, p_trunk_id)`: numa transação, rebaixa ou remove o antigo e promove ou insere o novo.
  2. Restringir a admin e devolver o resultado por ramal.
  3. Criar teste SQL com ramal que já tem o tronco como secundário, e a reversão.
  4. Escrever `iniciar_uso_tronco(p_session, p_trunk)`, que abre a linha, e `encerrar_uso_tronco(p_id)`, que a fecha com os segundos.
  5. Permitir só o tronco atribuído ao próprio atendente.
  6. Fechar sozinha a linha aberta há mais de 4 horas; criar teste SQL e reversão.
- **Escopo, NÃO fazer:** Não aplicar em produção nesta etapa: a PR fica aberta até a aprovação.
- **Arquivos/objetos esperados:** `supabase/migrations/*_definir_tronco_primario.sql` (novo); `supabase/tests/definir_tronco_primario_rls_test.sql` (novo); `supabase/migrations/*_ocupacao_tronco.sql` (novo); `supabase/tests/ocupacao_tronco_rls_test.sql` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Teste SQL → ramal com o tronco como secundário termina com exatamente 1 primário.
  - [ ] Teste SQL → usuário que não é admin recebe erro de permissão.
  - [ ] Teste SQL → abrir gera 1 linha com `ended_at` nulo; encerrar preenche `ended_at` e os segundos.
  - [ ] Teste SQL → tronco não atribuído ao atendente → erro.
  - [ ] PR aberta com CI verde e SQL de volta; aprovação humana registrada (quem e quando) antes do merge
  - [ ] PR mergeada; nada aplicado em produção nesta etapa
  - [ ] Inventário atualizado: FP-132 → parcial, fecha na E111; FP-091 → parcial, fecha na E111
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** Fechar a PR; nada foi aplicado.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E111 · Aplicar e usar nas telas a troca de tronco e o registro de uso

- **Rastreio:** FP-132, FP-091 (evidência na matriz)
- **Onda / ordem:** Onda 5 · depois de E009, E110 · paralelizável com E112, E113, E114, E115, E116
- **Objetivo de negócio:** O gestor troca o tronco de vários ramais sem deixar nenhum mudo e vê a ocupação real.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - A função `definir_tronco_primario` vem da etapa E110. A tela é BulkAssignTrunkDialog.tsx, que hoje faz delete e insert separados pelo navegador (:64 e :75).
  - useSipCall.ts:178 começa a contar no registro do ramal, não na chamada, e o fim zera o contexto. Só a primeira chamada depois do registro é contada, com o tempo desde o registro. As funções novas vêm da etapa E110.
- **Escopo, fazer:**
  1. Com aprovação, aplicar a migration pelo workflow `Aplicar migration (manual)`.
  2. Trocar delete e insert da tela pela RPC e mostrar quais ramais falharam.
  3. Testar o caso em que um ramal falha e os outros passam.
  4. Chamar o início quando a chamada começa e o fim quando termina, guardando o tronco do registro para as próximas chamadas.
  5. Testar duas chamadas seguidas no mesmo registro → 2 linhas, cada uma com o próprio tempo.
- **Escopo, NÃO fazer:** Não atribuir troncos reais nesta etapa. Não contar tentativa que nem chegou a chamar.
- **Arquivos/objetos esperados:** `src/components/admin/extensions/BulkAssignTrunkDialog.tsx`; `src/components/admin/extensions/__tests__/BulkAssignTrunkDialog.test.tsx` (novo); `src/hooks/useTrunkUsageReporter.ts`; `src/hooks/useSipCall.ts`; `src/hooks/__tests__/useTrunkUsageReporter.coverage.test.tsx`; `src/hooks/__tests__/useTrunkRealtimeMetrics.coverage.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] `grep -nE '\.(delete|insert)\(' src/components/admin/extensions/BulkAssignTrunkDialog.tsx` → 0 linhas.
  - [ ] `npx vitest run src/components/admin/extensions/__tests__/BulkAssignTrunkDialog.test.tsx` → 0 falhas.
  - [ ] `npx vitest run src/hooks/__tests__/useTrunkUsageReporter.coverage.test.tsx` → 0 falhas, com 2 chamadas no mesmo registro.
  - [ ] `select to_regprocedure('public.iniciar_uso_tronco(uuid,uuid)')` em produção → não nulo.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Reatribuir um tronco que já era secundário não dá erro e o ramal fica com 1 primário.
  - [ ] Em produção: Durante uma chamada, o painel de linhas mostra ocupação 1; depois dela, 0.
  - [ ] Inventário atualizado: FP-132, FP-091 → resolvido (E111)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o front e rodar a reversão da função. Reverter o front e rodar a reversão das funções.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E112 · Travar por teste duas contas que existem em dois lugares

- **Rastreio:** ET-114, FP-071 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E110, E111, E113, E114, E115
- **Objetivo de negócio:** Ritmo do discador e proporção de fala dão o mesmo número em qualquer tela.
- **Tipo:** teste · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - O limite `max_pace` já vale na função SQL `calculate_predictive_pace` (retrato de 25/12). O porte em src/lib/dialer/predictive-pace.ts não tem o motivo `clamped_to_max_pace`, e o livro registra pendente a comparação SQL × TS. O porte só é usado em teste.
  - computeTalkRatio (src/lib/talkRatio.ts:44) alimenta ConversationIntelligenceCard.tsx:85. A edge analyze-talk-ratio repete a mesma conta dentro do Deno.serve (index.ts:51-117) e só exporta talkRatioStatus. Se uma mudar, a outra não acusa.
- **Escopo, fazer:**
  1. Incluir `clamped_to_max_pace` no porte, na mesma ordem de decisão do SQL.
  2. Criar um arquivo com 10 casos de entrada e saída esperada.
  3. Usar os mesmos casos no teste TS e no teste SQL etapa_104.
  4. Na edge, extrair a conta das linhas 51-117 para uma função exportada calcularTalkRatio, sem mudar resultado.
  5. No teste Deno da edge, importar também src/lib/talkRatio.ts e comparar as duas saídas em 6 cenários (vazio, silêncio, interrupção, monólogo, 1 e 3 locutores).
- **Escopo, NÃO fazer:** Não mudar a função SQL em produção. Não fazer a edge importar arquivo de src/ no código publicado: só o teste cruza as duas pastas.
- **Arquivos/objetos esperados:** `src/lib/dialer/predictive-pace.ts`; `src/lib/__tests__/predictive-pace.property.test.ts`; `supabase/tests/etapa_104_abandono_unico_rls_test.sql`; `supabase/functions/analyze-talk-ratio/index.ts`; `supabase/functions/analyze-talk-ratio/__tests__/index.test.ts`; `src/lib/talkRatio.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `npx vitest run src/lib/__tests__/predictive-pace.property.test.ts` → 0 falhas, com os 10 casos.
  - [ ] Teste SQL etapa_104 na esteira → os mesmos 10 resultados, 0 exceções.
  - [ ] deno test -A supabase/functions/analyze-talk-ratio/ → 0 falhas, com os 6 cenários de paridade
  - [ ] Trocar 0.3 por 0.5 só em src/lib/talkRatio.ts e rodar de novo → o teste de paridade falha (desfazer depois)
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: POST em analyze-talk-ratio com 2 trechos e sessão válida → 200 com agentTalkRatio igual ao de antes do deploy
  - [ ] Inventário atualizado: ET-114, FP-071 → resolvido (E112)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit; só testes e código de apoio. git revert e republicar analyze-talk-ratio.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E113 · Achar a ação de correção pelo identificador e testá-la com entradas geradas

- **Rastreio:** FP-150, FP-126 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E110, E111, E112, E114, E115
- **Objetivo de negócio:** A mesma anomalia não gera duas ações, e a correção nunca sai da lista segura.
- **Tipo:** edge + teste · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - voip-anomaly-remediation/index.ts:170 procura ação anterior com `.like('notes', ...)`. A coluna `recommendation_id` já guarda o identificador da anomalia e permite busca exata.
  - planRemediation e idempotencyKey são exportadas em voip-anomaly-remediation/index.ts:97,106 e têm testes de exemplo e de contrato (#934), nenhum com entrada gerada. O relatório da onda 37 pediu fuzz desta edge. O modelo com fast-check no Deno já existe em _shared/__tests__/validate.fuzz.test.ts.
- **Escopo, fazer:**
  1. Trocar o `.like` por `.eq('recommendation_id', anomalyId)`.
  2. Manter `notes` só como texto para leitura.
  3. Testar anomalias com identificadores em que um é prefixo do outro.
  4. Criar fuzz.test.ts com fast-check e semente fixa.
  5. Propriedades: qualquer texto de métrica e tipo devolve plano com destructive false; combinação fora da lista vira noop; mesma anomalia gera a mesma chave.
- **Escopo, NÃO fazer:** Não alterar registros antigos. Não alterar a lista de ações da edge.
- **Arquivos/objetos esperados:** `supabase/functions/voip-anomaly-remediation/index.ts`; `supabase/functions/voip-anomaly-remediation/__tests__/index.test.ts`; `supabase/functions/voip-anomaly-remediation/__tests__/fuzz.test.ts` (novo); `supabase/functions/_shared/__tests__/validate.fuzz.test.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `grep -n "like('notes'" supabase/functions/voip-anomaly-remediation/index.ts` → 0 linhas.
  - [ ] `deno test -A supabase/functions/voip-anomaly-remediation/` → 0 falhas, com o caso de prefixo.
  - [ ] deno test -A supabase/functions/voip-anomaly-remediation/ → 0 falhas, com 3 propriedades de 500 casos ou mais
  - [ ] Pôr destructive: true em uma ação da lista → o fuzz falha (desfazer depois)
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: Aplicar duas vezes a mesma anomalia não cria segunda linha de ação.
  - [ ] Inventário atualizado: FP-150, FP-126 → resolvido (E113)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main; o deploy-edge sobe a versão anterior. git revert da PR; nada muda no banco.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E114 · Ajustar os scripts que leem o banco: domínio ausente e certificado

- **Rastreio:** OBS-RDN-01, FP-176, FP-046 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E111, E112, E113, E115, E116
- **Objetivo de negócio:** Erro na coleta volta a significar problema real, e a conexão confere o servidor.
- **Tipo:** infra + limpeza · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - docs/prod-readiness.md:79 deixa aberto o erro HTTP 400 em custom-hostname. scripts/supabase_snapshot/snapshot.py:985 já marca a consulta como opcional, mas api_section (:946-952) só ignora 403 e 404. O 400 volta a cada coleta e se mistura a falha verdadeira.
  - Quatro scripts manuais em scripts/diagnostico (check-rls.mjs:4,13; check-cfmlmc-db.mjs; inspect-schema.mjs; test-rls-access.mjs) conectam com rejectUnauthorized: false. Nenhum roda no CI. Os scripts destrutivos e as senhas literais já saíram.
- **Escopo, fazer:**
  1. Permitir que a chamada de custom_hostname aceite 400 como indisponível, sem estender às outras
  2. Acrescentar caso em test_snapshot.py: 400 em custom_hostname não vira erro, 400 em project vira
  3. Fechar o item 3 da seção 5 de prod-readiness.md
  4. Criar scripts/diagnostico/_conexao.mjs que exige PGSSLROOTCERT com o certificado do projeto e valida o servidor
  5. Trocar as 8 ocorrências pelo módulo
  6. Explicar no README onde baixar o certificado no painel do Supabase
- **Escopo, NÃO fazer:** Não ignorar 401 em nenhuma consulta: ele indica token inválido. Não versionar certificado junto com senha nem criar valor padrão que desligue a conferência.
- **Arquivos/objetos esperados:** `scripts/supabase_snapshot/snapshot.py`; `scripts/supabase_snapshot/test_snapshot.py`; `docs/prod-readiness.md`; `scripts/diagnostico/check-rls.mjs`; `scripts/diagnostico/check-cfmlmc-db.mjs`; `scripts/diagnostico/inspect-schema.mjs`; `scripts/diagnostico/test-rls-access.mjs`; `scripts/diagnostico/_conexao.mjs` (novo); `scripts/diagnostico/README.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] python3 -m unittest scripts/supabase_snapshot/test_snapshot.py → OK
  - [ ] Caso 401 em custom_hostname → continua registrado em errors
  - [ ] errors.md da coleta com token válido → 0 linhas
  - [ ] grep -rn "rejectUnauthorized: false" scripts → 0
  - [ ] node scripts/diagnostico/check-rls.mjs sem PGSSLROOTCERT → sai diferente de 0 com instrução
  - [ ] node --check nos 5 arquivos .mjs → sai 0
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Inventário atualizado: OBS-RDN-01, FP-176, FP-046 → resolvido (E114)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E115 · Corrigir o guard do AGENTS.md no push e ligar no CI o de verify_jwt

- **Rastreio:** FP-095, FP-068 (evidência na matriz)
- **Onda / ordem:** Onda 5 · depois de E093 · paralelizável com E112, E113, E114, E117, E118
- **Objetivo de negócio:** O CI avisa se apagarem as regras dos agentes ou se função nova subir sem proteção declarada.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - ci.yml:37-40 busca origin/main e usa FETCH_HEAD como base. Na PR isso funciona. No push para main, FETCH_HEAD já é o commit novo: o guard compara o arquivo com ele mesmo e passa sempre. O app do Lovable grava direto na main sem PR.
  - scripts/ci/check-verify-jwt.mjs existe e nenhum workflow o executa: ci.yml tem 14 passos Guard e nenhum é este. Hoje ele sai com erro, porque config.toml:362 declara sync-colaboradores-dp, que saiu do código em 30/12. Sem o guard, função sem declaração herda o padrão do gateway e a rotina que a chama recebe 401 em silêncio.
- **Escopo, fazer:**
  1. No passo do guard, quando github.event_name for push, buscar e usar github.event.before como AGENTS_MD_BASE.
  2. Tratar github.event.before zerado (branch nova) caindo para FETCH_HEAD, com aviso no log.
  3. Provar com um repositório temporário: commit que corta metade do AGENTS.md → guard sai com 1.
  4. Acrescentar em ci.yml, junto dos outros Guards, o passo node scripts/ci/check-verify-jwt.mjs
  5. Criar teste em scripts/ci/__tests__ com um config.toml sem uma seção, esperando saída 1
  6. Provar em commit temporário na PR que remover uma seção reprova, e desfazer
- **Escopo, NÃO fazer:** Não mudar os limiares de 30% e 50% do script nem os outros passos do workflow. Não alterar nenhum valor de verify_jwt nesta etapa.
- **Arquivos/objetos esperados:** `.github/workflows/ci.yml`; `scripts/ci/check-claude-md-integrity.mjs`; `scripts/ci/check-verify-jwt.mjs`; `scripts/ci/__tests__/check-verify-jwt.test.mjs` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] AGENTS_MD_BASE=<commit anterior> com AGENTS.md cortado pela metade → exit 1 e "encolheu" no log
  - [ ] actionlint .github/workflows/ci.yml → 0 erros
  - [ ] grep -c check-verify-jwt .github/workflows/ci.yml → 1
  - [ ] Run com uma seção removida → passo do guard falha com edge sem verify_jwt declarado
  - [ ] Run final da PR → passo do guard verde
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Em produção: No primeiro push na main depois do merge, o log do guard mostra como base o SHA anterior, diferente do SHA do push
  - [ ] Inventário atualizado: FP-095, FP-068 → resolvido (E115)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** git revert do ci.yml. Remover o passo do ci.yml.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E116 · Fixar a versão do bun no CI, travar no bun.lock e pôr o Dependabot em modo bun

- **Rastreio:** FP-137, OBS-PRF-04 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E112, E113, E114, E117, E118
- **Objetivo de negócio:** O mesmo commit gera sempre o mesmo resultado, e as PRs automáticas chegam prontas para testar.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** ci.yml:32 e :240 usam bun-version: latest e :35 roda bun install sem --frozen-lockfile, então a instalação pode divergir do bun.lock. O .github/dependabot.yml usa package-ecosystem npm: o robô altera só o package.json, como na #939, de 30/12, e nas 4 PRs de versão maior de 14/12.
- **Escopo, fazer:**
  1. Fixar nos 2 jobs a versão do bun que o log do último CI verde da main mostra.
  2. Trocar bun install por bun install --frozen-lockfile no job quality.
  3. No dependabot.yml, trocar npm por bun, mantendo grupo, limite de 5 e o bloco github-actions.
- **Escopo, NÃO fazer:** Não atualizar nenhuma biblioteca nesta PR.
- **Arquivos/objetos esperados:** `.github/workflows/ci.yml`; `.github/dependabot.yml`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] grep -n "bun-version: latest" .github/workflows/ci.yml → 0 linhas
  - [ ] bun install --frozen-lockfile na main → exit 0 e git status sem mudança
  - [ ] Primeira PR do Dependabot após o merge lista bun.lock entre os arquivos
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Inventário atualizado: FP-137, OBS-PRF-04 → resolvido (E116)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** git revert dos 2 arquivos.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E117 · Incluir testes E2E, scripts e configurações no type-check

- **Rastreio:** FP-135 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E114, E115, E116, E118, E119
- **Objetivo de negócio:** Erro de tipo em teste ou configuração aparece na PR, não na hora de rodar.
- **Tipo:** ci · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** tsconfig.json tem include ["src"]. Ficam sem checagem tests/e2e/**, scripts/audit-edge-functions.ts, vite.config.ts, vitest.config.ts, playwright.config.ts e tailwind.config.ts. O CI chama bun run type-check, que é tsc --noEmit.
- **Escopo, fazer:**
  1. Criar tsconfig.tools.json estendendo o atual, com include de tests, scripts/**/*.ts e *.config.ts.
  2. No package.json, type-check passa a rodar tsc nos dois arquivos, em sequência.
  3. Corrigir os erros que aparecerem; se passarem de 30, limitar a PR a *.config.ts e tests/e2e e listar o resto.
- **Escopo, NÃO fazer:** Não afrouxar strict nem usar ts-nocheck. Não editar o ci.yml: ele já chama o script.
- **Arquivos/objetos esperados:** `tsconfig.tools.json` (novo); `package.json`; `tsconfig.json`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] bun run type-check → 0 erros
  - [ ] Pôr const x: number = "a" em tests/e2e/auth.spec.ts → bun run type-check falha (desfazer depois)
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Inventário atualizado: FP-135 → resolvido (E117)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** git revert da PR; nada muda no banco.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
