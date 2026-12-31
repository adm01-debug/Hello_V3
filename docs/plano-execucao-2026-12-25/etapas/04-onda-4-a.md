# Onda 4: Ligar ou remover o que ficou solto

Objetivo: some o que não faz nada, sobram vagas de função e o que está pronto passa a ser usado. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E088 · Fazer a tela de QR abrir no ramal escolhido e guardar o aparelho

- **Rastreio:** FP-102 (evidência na matriz)
- **Onda / ordem:** Onda 4 · sem dependência direta · paralelizável com E089, E090, E091, E092, E093
- **Objetivo de negócio:** O gestor configura o celular do ramal certo e depois sabe quais aparelhos cada um tem.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** ExtensionDetailsDrawer.tsx:177 e ExtensionsTable.tsx:139 abrem a tela com `?ext=`, mas QRProvisioning.tsx ignora o parâmetro. O aparelho criado fica só em useState (:47) e some ao recarregar. A tabela `agent_devices` (0 linhas em 28/12) já tem atendente, aparelho, tipo, sip_uri e extension.
- **Escopo, fazer:**
  1. Ler `ext` da URL e pré-selecionar o ramal; ramal inexistente mostra aviso.
  2. Gravar e listar aparelhos em `agent_devices`, sem a senha.
  3. Remover o aparelho da lista com confirmação.
- **Escopo, NÃO fazer:** Não gravar nem registrar em log a senha SIP; não trazer de volta o botão de baixar o QR em arquivo, retirado na #1025.
- **Arquivos/objetos esperados:** `src/pages/QRProvisioning.tsx`; `src/pages/__tests__/QRProvisioning.ramal.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `npx vitest run src/pages/__tests__/QRProvisioning.ramal.test.tsx` → passa: `?ext=1001` pré-seleciona o ramal 1001.
  - [ ] No mesmo teste, o insert em `agent_devices` não contém campo de senha.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Abrir o QR pela lista de ramais já traz o ramal; o aparelho continua na lista após F5.
  - [ ] Inventário atualizado: FP-102 → resolvido (E088)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main; a Vercel republica a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E089 · Fazer Retomar devolver o áudio ao atendente que estacionou

- **Rastreio:** FP-052 (evidência na matriz)
- **Onda / ordem:** Onda 4 · depois de E009 · paralelizável com E088, E090, E091, E092, E093
- **Objetivo de negócio:** O cliente sai da espera quando o atendente retoma a chamada, em vez de continuar no silêncio.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** `handleRetrieve` (CallPark.tsx:75) só atualiza a vaga no banco; a chamada continua em espera no SIP. Retomar chamada estacionada por outro atendente exige a central, porque o áudio está no navegador de quem estacionou.
- **Escopo, fazer:**
  1. Ao retomar a própria chamada, tirar da espera pelo contexto; a ponte de SipContext leva isso ao SIP.
  2. Se a chamada é de outro atendente, desabilitar Retomar e dizer quem está com ela.
  3. Cobrir os dois casos no teste da tela.
- **Escopo, NÃO fazer:** Não liberar a vaga antes de o áudio voltar.
- **Arquivos/objetos esperados:** `src/pages/CallPark.tsx`; `src/hooks/useCallPark.ts`; `src/pages/__tests__/CallPark.hold.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `npx vitest run src/pages/__tests__/CallPark.hold.test.tsx` → passa: retomar a própria chamada chama `toggleHold` 1 vez.
  - [ ] No mesmo teste, chamada de outro atendente → botão Retomar desabilitado.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Estacionar e retomar na mesma tela devolve o áudio ao cliente.
  - [ ] Inventário atualizado: FP-052 → parcial, fecha na E164
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main; a Vercel republica a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E090 · Fazer o Não perturbe valer no softphone e aparecer no painel de ramais

- **Rastreio:** FP-069 (evidência na matriz)
- **Onda / ordem:** Onda 4 · sem dependência direta · paralelizável com E088, E089, E091, E092, E093
- **Objetivo de negócio:** Quem marcou Não perturbe não recebe toque, e a recepção vê isso antes de transferir.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** `agent_ring_settings.dnd_enabled` só é lido na tela MultiDeviceRing (useMultiDeviceRing.ts). O softphone toca mesmo com ele ligado. O painel /blf (src/lib/blf.ts:191, useBlfBoard.ts) não conhece esse estado. Supervisor lê todas as linhas; atendente, só a própria.
- **Escopo, fazer:**
  1. Em useSipCall, com Não perturbe ligado, responder 'ocupado' (486) à chamada recebida e registrá-la como perdida.
  2. Em blf.ts, criar o estado 'não perturbe' e preenchê-lo em useBlfBoard.
  3. Para quem não pode ler a linha do colega, mostrar o estado como hoje, sem inventar 'disponível'.
- **Escopo, NÃO fazer:** Não mudar as regras de acesso de agent_ring_settings.
- **Arquivos/objetos esperados:** `src/hooks/useSipCall.ts`; `src/lib/blf.ts`; `src/hooks/useBlfBoard.ts`; `src/lib/__tests__/blf.test.ts`; `src/hooks/__tests__/useSipCall.coverage.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `npx vitest run src/lib/__tests__/blf.test.ts src/hooks/__tests__/useBlfBoard.test.tsx` → passa, com o estado novo.
  - [ ] `npx vitest run src/hooks/__tests__/useSipCall.coverage.test.tsx` → passa: Não perturbe ligado recusa com 486.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Supervisor vê 'Não perturbe' em /blf para o ramal que ligou a opção.
  - [ ] Inventário atualizado: FP-069 → resolvido (E090)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main; a Vercel republica a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E091 · Preparar a fila do discador para priorizar quem costuma atender

- **Rastreio:** FP-012 (evidência na matriz)
- **Onda / ordem:** Onda 4 · depois de E048 · paralelizável com E088, E089, E090, E093, E094
- **Objetivo de negócio:** A campanha liga primeiro para quem tem mais chance de atender naquela hora.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** `claim_next_dialer_contact`, reescrita na #996 (20261229200000), percorre os pendentes por `priority desc, created_at asc` e pula o que `pode_discar` recusa. `contact_engagement_patterns` guarda melhor hora e taxa de atendimento; `dialer_queue.contact_id` permite a ligação. A nota só aparece na tela de compliance. A tabela de padrões está vazia (28/12).
- **Escopo, fazer:**
  1. Alterar a ordenação: priority, depois melhor hora igual à atual, depois taxa de atendimento, depois created_at; sem padrão, fica como hoje.
  2. Partir do texto da 20261229200000 e manter FOR UPDATE SKIP LOCKED, a consulta a `pode_discar` e o limite de 50 voltas.
  3. Estender o teste SQL existente e escrever a reversão com a versão atual da função.
- **Escopo, NÃO fazer:** Não aplicar em produção nesta etapa: a PR fica aberta até a aprovação.
- **Arquivos/objetos esperados:** `supabase/migrations/*_discador_ordem_por_padrao.sql` (novo); `supabase/tests/claim_next_dialer_contact_rls_test.sql`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Teste SQL → com a mesma priority, sai primeiro o contato de maior taxa de atendimento.
  - [ ] Teste SQL → com a tabela de padrões vazia, a ordem é idêntica à atual.
  - [ ] PR aberta com CI verde e SQL de volta; aprovação humana registrada (quem e quando) antes do merge
  - [ ] PR mergeada; nada aplicado em produção nesta etapa
  - [ ] Inventário atualizado: FP-012 → parcial, fecha na E092
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** Fechar a PR; nada foi aplicado.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E092 · Aplicar a nova ordem do discador e conferir em uma campanha

- **Rastreio:** FP-012 (evidência na matriz)
- **Onda / ordem:** Onda 4 · depois de E091 · paralelizável com E089, E090, E093, E094, E095
- **Objetivo de negócio:** A nova prioridade passa a valer nas campanhas reais.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A função nova vem da etapa E091. Ela só muda a ordem quando `contact_engagement_patterns` tiver dados. O preenchimento dessa tabela depende da rotina de melhor horário, tratada em FP-049.
- **Escopo, fazer:**
  1. Com aprovação, fazer o merge e rodar o workflow `Aplicar migration (manual)`.
  2. Ler `select count(*) from contact_engagement_patterns`: se 0 → anotar que a ordem segue a antiga até a FP-049 rodar.
  3. Se houver dados → comparar a ordem prevista com a de uma campanha pausada, só com SELECT.
- **Escopo, NÃO fazer:** Não chamar a função em produção para testar: ela reserva o contato.
- **Arquivos/objetos esperados:** `docs/qa/05-PROGRESSO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] `pg_get_functiondef` da função em produção → contém `contact_engagement_patterns`.
  - [ ] Contagem da tabela de padrões anotada no livro de progresso, com a data.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Em produção: O discador continua entregando contatos sem repetir, com a função nova.
  - [ ] Inventário atualizado: FP-012 → resolvido (E092)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Rodar a reversão com a versão anterior da função.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E093 · Remover do código 4 funções desativadas e a sobra de sync-colaboradores-dp

- **Rastreio:** OBS-LED-01, FP-001 (evidência na matriz)
- **Onda / ordem:** Onda 4 · sem dependência direta · paralelizável com E090, E091, E092, E094, E095
- **Objetivo de negócio:** Abre vaga no teto de 100 funções sem perder nada que alguém use.
- **Tipo:** limpeza · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** cleanup-recordings e cleanup-lock-conflicts só respondem 410 (regra do dono: nada se apaga); export-data-lake responde 410 desde a #989; database-cleanup ficou sem botão e sem chamador na #970. docs/edge-functions/README.md:50-67 mostra 0 chamador no site. config.toml:362 ainda declara sync-colaboradores-dp, arquivada na #1013.
- **Escopo, fazer:**
  1. Apagar as 4 pastas e, no config.toml, as seções delas e a de sync-colaboradores-dp
  2. Ajustar as citações em useQueueAudioPrompts.ts:126, check-contratos-edge.mjs e no passo 2 de scripts/carga-ligacoes-bitrix/README.md
  3. Regerar o catálogo com node scripts/inventario/gerar-catalogo-edges.mjs
  4. Registrar em docs/audits/pendencias-2026-07.md que o item C2 foi revogado pela regra de guardar tudo
  5. Reescrever o comentário de supabase/tests/sync_colaboradores_dp_rls_test.sql:3-6 e regerar inventario/estado/edges.json.
- **Escopo, NÃO fazer:** Não religar rotina de limpeza nem exportação; não mexer em bucket, tabela ou nas tarefas pausadas.
- **Arquivos/objetos esperados:** `supabase/functions/cleanup-recordings/index.ts`; `supabase/functions/cleanup-lock-conflicts/index.ts`; `supabase/functions/export-data-lake/handler.ts`; `supabase/functions/database-cleanup/handler.ts`; `supabase/config.toml`; `docs/edge-functions/README.md`; `scripts/ci/check-contratos-edge.mjs`; `scripts/carga-ligacoes-bitrix/README.md`; `docs/audits/pendencias-2026-07.md`; `supabase/tests/sync_colaboradores_dp_rls_test.sql`; `inventario/estado/edges.json`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] node scripts/ci/check-verify-jwt.mjs → sai 0 (hoje falha por sync-colaboradores-dp)
  - [ ] grep -rn "database-cleanup\|export-data-lake" src → 0
  - [ ] node scripts/inventario/gerar-catalogo-edges.mjs --check → sai 0 com 96 funções
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: /recordings e /colaboradores abrem sem erro de rede no console
  - [ ] Inventário atualizado: OBS-LED-01 → parcial, fecha na E105; FP-001 → parcial, fecha na E139
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert da PR traz as pastas de volta.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E094 · Remover módulos, exports e schemas que nenhuma tela usa

- **Rastreio:** FP-143, FP-147, FP-142, FP-077 (evidência na matriz)
- **Onda / ordem:** Onda 4 · sem dependência direta · paralelizável com E091, E092, E093, E095, E096
- **Objetivo de negócio:** Menos código para confundir quem corrige o sistema.
- **Tipo:** limpeza · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - src/data/mockData.ts (311 linhas) só é importado por mock-data-integrity.test.ts. Os index.ts de audit, mfa, session, notifications, password e validation (src/lib) e src/hooks/auth/index.ts são inalcançáveis a partir de src/main.tsx. O relatório de 17/12 os chamou de re-export, mas 5 têm código próprio.
  - Sem uso fora do próprio arquivo: EmptySearchState, EmptyContactsState, EmptyNotificationsState (empty-state.tsx:259,341,358); SkeletonText, Card, Table, Button, Input, CallCard, Avatar e Badge (skeleton-loader.tsx); useKeyboardNavigation, useGlobalShortcuts, useFocusTrap e KeyboardShortcut (keyboard-navigation.tsx).
  - validation/schemas.ts se apresenta como fonte única, mas contactSchema e createContactSchema só aparecem em testes; a tela usa contactInputSchema de contact-schema.ts (CreateContactDialog.tsx:26). O limite de nome diverge: 255 num, 120 no outro. lib/schema.ts reexporta os dois.
- **Escopo, fazer:**
  1. Apagar mockData.ts, o teste dele e os 7 index.ts; apagar também os 4 index.coverage.test.ts dessas pastas.
  2. Em edge-cases-stress, utilities-comprehensive e export-audit-notifications, retirar só os blocos que importam esses módulos.
  3. Corrigir a categoria D da seção 4 de docs/audits/orfaos-src-2026-12-17.md: removidos nesta PR.
  4. Apagar os 15 exports e os tipos que só eles usavam.
  5. Manter SkeletonStatsCard, SkeletonChart e SkeletonList, tirando o export: SkeletonDashboard os usa por dentro.
  6. Reduzir keyboard-navigation.tsx ao SkipLink, único item usado por AppLayout.tsx.
  7. Listar os exports de schemas.ts e os que têm uso fora de teste.
  8. Apagar os sem uso, começando por contactSchema e createContactSchema, e os testes que só cobrem o que saiu.
  9. Corrigir o comentário 'single source of truth' para apontar contact-schema.ts.
- **Escopo, NÃO fazer:** Não apagar src/lib/validation/schemas.ts, auth.ts, contact-schema.ts e voip-trunk.ts, nem os hooks useAuth*: estão em uso. Não ligar os atalhos globais: a paleta de comandos e useAtalhosChamada já fazem esse papel. Não mexer em auth.ts, voip-trunk.ts nem no barril validation/index.ts.
- **Arquivos/objetos esperados:** `src/data/mockData.ts`; `src/lib/__tests__/mock-data-integrity.test.ts`; `src/lib/audit/index.ts`; `src/lib/mfa/index.ts`; `src/lib/session/index.ts`; `src/lib/notifications/index.ts`; `src/lib/password/index.ts`; `src/lib/validation/index.ts`; `src/hooks/auth/index.ts`; `src/lib/__tests__/edge-cases-stress.test.ts`; `src/lib/__tests__/utilities-comprehensive.test.ts`; `src/lib/__tests__/export-audit-notifications.test.ts`; `src/components/ui/empty-state.tsx`; `src/components/ui/skeleton-loader.tsx`; `src/components/ui/keyboard-navigation.tsx`; `src/lib/validation/schemas.ts`; `src/lib/schema.ts`; `src/lib/__tests__/validation-schemas.test.ts`; `src/lib/validation/__tests__/zod-schemas.property.test.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] ls src/data/mockData.ts src/lib/{audit,mfa,session,notifications,password,validation}/index.ts src/hooks/auth/index.ts → 8 "No such file"
  - [ ] bun run type-check → 0 erros
  - [ ] npx vitest run src/lib → 0 falhas
  - [ ] grep -rnE "useGlobalShortcuts|useFocusTrap|useKeyboardNavigation|SkeletonCallCard|EmptySearchState" src → 0 linhas
  - [ ] grep -rn 'createContactSchema\|\bcontactSchema\b' src → 0 linhas
  - [ ] bun run type-check → sem erro novo
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Inventário atualizado: FP-143, FP-147, FP-142, FP-077 → resolvido (E094)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy.
- **Rollback:** git revert da PR; nada muda no banco. Reverter o commit.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
