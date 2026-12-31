# Onda 5: Base: banco, esteira, publicação e testes

Objetivo: erro é pego antes de chegar ao usuário e correção mergeada chega à produção. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E125 · Criar testes para 4 edges chamadas pela tela que ainda não têm nenhum

- **Rastreio:** FP-047 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E121, E122, E127, E128, E129
- **Objetivo de negócio:** Previsão de volume, troca de turno, bloqueio por país e transcrição de voz têm regra provada em toda PR.
- **Tipo:** teste · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Sem nenhum teste em 31/12: forecast-call-volume, suggest-shift-swaps, validate-geo e voice-transcribe. A decisão de país já é testada em supabase/functions/__tests__/geo-decision.test.ts, mas não a edge. voice-transcribe recebe formulário com áudio (index.ts:45) e trata o campo como arquivo sem conferir o tipo.
- **Escopo, fazer:**
  1. Um __tests__/index.test.ts por edge, com comBackendFalso (modelo: login-attempt/__tests__/login.test.ts).
  2. Nas que usam serve da std, mover o corpo para handler.ts sem mudar linha, como na PR #935. Vale para suggest-shift-swaps e voice-transcribe.
  3. Previsão e turno: sem login 401; sem histórico, devolve ausência de dado, nunca número inventado.
  4. voice-transcribe: sem arquivo, com texto no campo audio e com arquivo válido; validate-geo: liberado, bloqueado e limite de uso.
- **Escopo, NÃO fazer:** Não alterar fórmula nem usar gravação real de cliente; defeito achado vira próxima etapa.
- **Arquivos/objetos esperados:** `supabase/functions/forecast-call-volume/index.ts`; `supabase/functions/suggest-shift-swaps/index.ts`; `supabase/functions/validate-geo/index.ts`; `supabase/functions/voice-transcribe/index.ts`; `supabase/functions/forecast-call-volume/__tests__/index.test.ts` (novo); `supabase/functions/_shared/testing/backend-falso.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] find supabase/functions/{forecast-call-volume,suggest-shift-swaps,validate-geo,voice-transcribe} -name "*test.ts" | wc -l → 4 ou mais
  - [ ] deno test -A nas 4 pastas → 0 falhas, 0 ignored
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Em produção: POST em suggest-shift-swaps e voice-transcribe sem Authorization → 401, como antes da mudança para handler.ts
  - [ ] Inventário atualizado: FP-047 → parcial, fecha na E132
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** git revert e republicar suggest-shift-swaps e voice-transcribe.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E126 · Criar testes para as 5 edges de telefonia e de teste de carga sem nenhum teste

- **Rastreio:** FP-047 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E122, E127, E128, E129, E130
- **Objetivo de negócio:** Credencial de mídia do softphone e testes de carga não quebram nem gravam sem permissão.
- **Tipo:** teste · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Sem nenhum teste em 31/12: turn-credentials, wavoip-call, global-load-test, fuzz-test-runner e voip-load-test. sip-config e voip-trunks-manage ganharam contrato na #935. wavoip-call responde 501 de propósito (:54). As 4 últimas usam o serve da std, que capturarHandler não intercepta.
- **Escopo, fazer:**
  1. Um __tests__/index.test.ts por edge, com comBackendFalso (modelo: login-attempt/__tests__/login.test.ts).
  2. Nas que usam serve da std, mover o corpo para handler.ts sem mudar linha, como na PR #935. Vale para as 4 que não são turn-credentials.
  3. turn-credentials: sem login 401; com login devolve os servidores configurados no ambiente falso.
  4. As 3 de carga: quem não é administrador é recusado sem nenhuma escrita registrada.
- **Escopo, NÃO fazer:** Não implementar o envio pelo Wavoip nem rodar teste de carga em produção.
- **Arquivos/objetos esperados:** `supabase/functions/turn-credentials/index.ts`; `supabase/functions/wavoip-call/index.ts`; `supabase/functions/global-load-test/index.ts`; `supabase/functions/fuzz-test-runner/index.ts`; `supabase/functions/voip-load-test/index.ts`; `supabase/functions/turn-credentials/__tests__/index.test.ts` (novo); `supabase/functions/_shared/testing/backend-falso.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] find supabase/functions/{turn-credentials,wavoip-call,global-load-test,fuzz-test-runner,voip-load-test} -name "*test.ts" | wc -l → 5 ou mais
  - [ ] deno test -A nas 5 pastas → 0 falhas, 0 ignored
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Em produção: POST em voip-load-test sem sessão → mesma recusa 401 ou 403 de antes da mudança para handler.ts
  - [ ] Inventário atualizado: FP-047 → parcial, fecha na E132
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** git revert e republicar as 4 edges movidas.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E127 · Cobrir os 3 módulos de hook que ficaram sem teste

- **Rastreio:** FP-109 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E124, E125, E126, E128, E129
- **Objetivo de negócio:** Triagem de ligação, agenda do CRM e fila do discador têm a gravação e a falha testadas.
- **Tipo:** teste · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Dos hooks do inventário, 3 com lógica seguem sem nenhum teste em 31/12: useCallTriage.ts (90 linhas, grava ai_call_triage), useContatosCrm.ts (78 linhas, lê contacts de 1000 em 1000) e predictive-dialer/api.ts (153 linhas, 12 funções de banco).
- **Escopo, fazer:**
  1. useCallTriage: mesmo texto gera o mesmo hash; salvar com erro não devolve sucesso.
  2. useContatosCrm: 1000 linhas pede a segunda página; 999 para; erro na segunda página aparece.
  3. api.ts: cada função chama a tabela ou RPC certa e lança o erro do banco.
- **Escopo, NÃO fazer:** Não refatorar os 3 módulos.
- **Arquivos/objetos esperados:** `src/hooks/__tests__/useCallTriage.test.tsx` (novo); `src/hooks/__tests__/useContatosCrm.test.tsx` (novo); `src/hooks/__tests__/predictiveDialerApi.test.ts` (novo); `src/hooks/useCallTriage.ts`; `src/hooks/useContatosCrm.ts`; `src/hooks/predictive-dialer/api.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] npx vitest run nos 3 arquivos novos → 0 falhas
  - [ ] grep -rlE "useCallTriage|useContatosCrm|predictive-dialer/api" src/hooks/__tests__ → 3 arquivos ou mais
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Inventário atualizado: FP-109 → resolvido (E127)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy.
- **Rollback:** git revert da PR; nada muda no banco.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E128 · Trocar testes que copiam ou leem o código por testes do comportamento

- **Rastreio:** FP-107 (evidência na matriz)
- **Onda / ordem:** Onda 5 · depois de E094 · paralelizável com E125, E126, E127, E129, E130
- **Objetivo de negócio:** Teste verde passa a significar que a tela funciona.
- **Tipo:** teste · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - useLoginLockout.test.ts (135 linhas) só chama a RPC falsa; useSecurityHooks.test.ts (197) reimplementa usePermissions, useReauth e outros; fixes-exhaustive.test.ts copia 4 trechos (:17,184,230,295); performance-optimizations.test.ts copia formatDuration. Os hooks reais já têm *.coverage.test.tsx.
  - accessibility-improvements.test.ts (197 linhas), dashboard-integration.test.ts (185), os blocos restantes de performance-optimizations.test.ts e error-boundaries.test.tsx:263-335 leem .tsx com readFileSync e comparam trechos. dashboard-integration:160-162 isenta ErrorBoundary e passa sem verificar nada.
- **Escopo, fazer:**
  1. Apagar useLoginLockout.test.ts e useSecurityHooks.test.ts.
  2. Em fixes-exhaustive, manter só o bloco de web-vitals; apagar o bloco formatDuration de performance-optimizations.
  3. Levar para useDashboardLayout e useSupervisorPanel.coverage os casos de JSON corrompido no localStorage.
  4. Renderizar Index e ExecutiveDashboard com dados falsos e conferir as regiões por getByRole e nome acessível.
  5. Simular erro em um bloco do Dashboard e provar que os outros continuam na tela.
  6. Apagar as conferências por texto; manter o teste do manualChunks do Vite, que executa a função real.
- **Escopo, NÃO fazer:** Não reduzir os limites de cobertura do vitest.config.ts para a PR passar. Não mexer em registroNaoSeApaga nem QRProvisioning.sem-download: travam regra do dono. Não copiar rótulo para constante.
- **Arquivos/objetos esperados:** `src/hooks/__tests__/useLoginLockout.test.ts`; `src/hooks/__tests__/useSecurityHooks.test.ts`; `src/lib/__tests__/fixes-exhaustive.test.ts`; `src/lib/__tests__/performance-optimizations.test.ts`; `src/hooks/__tests__/useDashboardLayout.coverage.test.tsx`; `src/hooks/__tests__/useSupervisorPanel.coverage.test.tsx`; `src/lib/__tests__/accessibility-improvements.test.ts`; `src/lib/__tests__/dashboard-integration.test.ts`; `src/lib/__tests__/error-boundaries.test.tsx`; `src/pages/__tests__/Index.acessibilidade.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] grep -nE "function (readLayout|readSoundEnabled|generateBackupCodes|guard)" src/lib/__tests__/fixes-exhaustive.test.ts → 0 linhas
  - [ ] npx vitest run --coverage → 0 falhas e limites atuais respeitados
  - [ ] grep -rln "readFileSync" src → só os 4 guards: pageVisibility.gating, performance-optimizations, registroNaoSeApaga e QRProvisioning.sem-download
  - [ ] Tirar aria-label de uma section de Index.tsx → o teste novo falha (desfazer depois)
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Inventário atualizado: FP-107 → resolvido (E128)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** git revert da PR; nada muda no banco.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E129 · Trocar os 2 limites de milissegundos dos testes por contagem

- **Rastreio:** FP-184 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E126, E127, E128, E130, E131
- **Objetivo de negócio:** O CI não reprova uma PR só porque a máquina estava lenta.
- **Tipo:** teste · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Restam dois testes que medem tempo real: webhook-health-and-export.simulation.test.ts:252-256 (10 mil linhas em menos de 1000 ms) e useExtensionsOverview.scenarios.test.ts:72-76 (1000 agentes em menos de 500 ms). O terceiro saiu com a retirada das exportações (#989).
- **Escopo, fazer:**
  1. No teste de 10 mil linhas, conferir o total somado e no máximo 20 endpoints, sem relógio.
  2. No de 1000 agentes, conferir o tamanho e que cada item é lido uma vez, sem relógio.
- **Escopo, NÃO fazer:** Não só aumentar o limite de tempo. Não recriar teste de arquivo exportado: a exportação foi retirada (E163).
- **Arquivos/objetos esperados:** `src/lib/__tests__/webhook-health-and-export.simulation.test.ts`; `src/hooks/__tests__/useExtensionsOverview.scenarios.test.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] grep -rln "performance.now" src --include=*.test.ts --include=*.test.tsx → só voice-biometrics.coverage (relógio simulado)
  - [ ] npx vitest run nos 2 arquivos → 0 falhas
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Inventário atualizado: FP-184 → resolvido (E129)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** git revert da PR; nada muda no banco.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E130 · Estabilizar o teste de toque e aumentar o botão de fechar das janelas

- **Rastreio:** ET-272 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E127, E128, E129, E131, E132
- **Objetivo de negócio:** O CI para de falhar ao acaso e o botão de fechar fica fácil de tocar no celular.
- **Tipo:** teste · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O tour abre sozinho aos 2 s (OnboardingWizard.tsx:60-62). teclado.spec.ts:70-79 o desliga, toque.spec.ts não. O Close de ui/dialog.tsx:53 é só um ícone h-4 w-4 (16 px), abaixo do piso de 24 px que o teste cobra (:29). O ledger marcou como falso positivo por não achar o teste.
- **Escopo, fazer:**
  1. Em toque.spec.ts, gravar voip-onboarding-seen com addInitScript, como em teclado.spec.ts.
  2. Em ui/dialog.tsx, dar ao Close área de 44 px no celular (max-md) e de 24 px ou mais no computador, sem mudar o ícone.
  3. Corrigir a linha 1313 de docs/qa/05-PROGRESSO.md: o teste existe e a causa era esta.
- **Escopo, NÃO fazer:** Não baixar o piso de 24 px nem aumentar as tentativas do Playwright.
- **Arquivos/objetos esperados:** `tests/e2e/toque.spec.ts`; `src/components/ui/dialog.tsx`; `docs/qa/05-PROGRESSO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] bunx playwright test tests/e2e/toque.spec.ts --repeat-each=5 → 5 de 5 passando
  - [ ] grep -n "voip-onboarding-seen" tests/e2e/toque.spec.ts → 1 linha ou mais
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Em https://hello-v3.vercel.app a 390 px, o botão de fechar de uma janela mede 44 px ou mais
  - [ ] Inventário atualizado: ET-272 → resolvido (E130)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E131 · Criar 2 jornadas E2E de atendimento: cadastrar contato e responder conversa

- **Rastreio:** FP-047 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E127, E128, E129, E130, E133
- **Objetivo de negócio:** Uma PR que quebre cadastro ou resposta ao cliente não chega à produção.
- **Tipo:** teste · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O relatório da onda 38 adiou 5 jornadas E2E sem nomeá-las. Os specs atuais só abrem telas. Desde a PR #962 o CI roda logado num Supabase fictício (tests/e2e/helpers/supabase-ficticio.mjs), com contatos e ligações inventados, mas toda gravação devolve lista vazia e nada fica guardado. Rotas: /contacts e /inbox.
- **Escopo, fazer:**
  1. No supabase-ficticio.mjs, guardar em memória o que chega por POST e PATCH e devolver a linha gravada; semear 1 conversa.
  2. Jornada 1: criar contato, ver na lista, buscar por nome.
  3. Jornada 2: abrir conversa, enviar resposta, ver a mensagem na conversa e a falha de envio avisada na tela.
- **Escopo, NÃO fazer:** Não usar E2E_BANCO_REAL nem recolocar segredo no passo de E2E do CI.
- **Arquivos/objetos esperados:** `tests/e2e/helpers/supabase-ficticio.mjs`; `tests/e2e/jornada-atendimento.spec.ts` (novo); `playwright.config.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] bunx playwright test tests/e2e/jornada-atendimento.spec.ts → 2 passed, 0 skipped
  - [ ] Com POST /rest/v1/contacts respondendo 500 → a jornada 1 espera aviso de erro na tela e passa
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Inventário atualizado: FP-047 → parcial, fecha na E132
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** git revert da PR; nada muda no banco.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E132 · Criar 3 jornadas E2E de telefone: discagem, histórico e retorno agendado

- **Rastreio:** FP-047 (evidência na matriz)
- **Onda / ordem:** Onda 5 · depois de E131 · paralelizável com E128, E129, E130, E133, E135
- **Objetivo de negócio:** O caminho da ligação, do bloqueio ao histórico, é conferido em toda PR.
- **Tipo:** teste · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Nenhum spec atual disca, abre o detalhe de uma ligação ou agenda retorno. A checagem antes de discar chama check-dnc e check-calling-hours (src/lib/dialer/dialing-gate.ts:63-64); no Supabase fictício as duas respondem 503, o que bloqueia a ligação. Rotas: / e /calls para discar, /history e /callbacks. Áudio real fica fora: não há central no CI.
- **Escopo, fazer:**
  1. No supabase-ficticio.mjs, responder check-dnc e check-calling-hours conforme o número pedido.
  2. Jornada 3: número bloqueado → aviso e nenhuma ligação; número livre → pedido de ligação feito.
  3. Jornada 4: histórico lista a ligação e abre o detalhe pelo link /call-history?session=.
  4. Jornada 5: agendar retorno, ver na lista e marcar como feito.
- **Escopo, NÃO fazer:** Não simular ligação atendida: provar só o que a tela pede e grava.
- **Arquivos/objetos esperados:** `tests/e2e/jornada-ligacao.spec.ts` (novo); `tests/e2e/helpers/supabase-ficticio.mjs`; `src/lib/dialer/dialing-gate.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] bunx playwright test tests/e2e/jornada-ligacao.spec.ts → 3 passed, 0 skipped
  - [ ] Com check-dnc respondendo 500 → a jornada 3 confirma que a ligação não sai
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Inventário atualizado: FP-047 → resolvido (E132)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy.
- **Rollback:** git revert da PR; nada muda no banco.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E133 · Rodar axe-core nas 12 páginas públicas e reprovar falha grave

- **Rastreio:** FP-096 (evidência na matriz)
- **Onda / ordem:** Onda 5 · sem dependência direta · paralelizável com E130, E131, E132, E135, E136
- **Objetivo de negócio:** Quem usa leitor de tela consegue entrar, ver planos e usar o chat do site.
- **Tipo:** teste · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A onda 38 deixou pendente o axe em 30 páginas. Não há axe no package.json. As 12 rotas públicas estão em src/routes/publicRoutes.tsx:20-31: login, cadastro, senha, landing, preços, status, marketplace, chat-widget e outras. Elas abrem sem login no Playwright.
- **Escopo, fazer:**
  1. Adicionar @axe-core/playwright às devDependencies (avisar na PR).
  2. Criar a11y-publicas.spec.ts com as 12 rotas e regras WCAG 2.1 A e AA.
  3. Corrigir as violações critical e serious achadas nessas páginas.
- **Escopo, NÃO fazer:** Não desligar regra para passar; exceção só com comentário e motivo. Não mudar a identidade visual.
- **Arquivos/objetos esperados:** `tests/e2e/a11y-publicas.spec.ts` (novo); `package.json`; `bun.lock`; `src/routes/publicRoutes.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] bunx playwright test tests/e2e/a11y-publicas.spec.ts → 12 passed, 0 violação critical ou serious
  - [ ] Tirar o rótulo do campo #email do login → o teste falha (desfazer depois)
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: axe em https://hello-v3.vercel.app/login → 0 violação critical ou serious
  - [ ] Inventário atualizado: FP-096 → parcial, fecha na E134
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
