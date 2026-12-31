# Onda 8: Desempenho e organização do código

Objetivo: telas mais leves de manter e roteiro de incidente que funciona. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E176 · Trocar a contagem por agente por uma consulta única na distribuição

- **Rastreio:** FP-157 (evidência na matriz)
- **Onda / ordem:** Onda 8 · sem dependência direta · paralelizável com E177, E178, E179, E180, E181
- **Objetivo de negócio:** Mensagem nova é distribuída mais rápido e com menos carga no banco.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** whatsapp-inbound/index.ts:155 e chat-widget-session/index.ts:119 fazem um count em conversations para cada agente disponível, até 10 idas ao banco por conversa nova. O resto da escolha já é comum, em _shared/routing-rules.ts (pickAgent).
- **Escopo, fazer:**
  1. Criar _shared/carga-agentes.ts: uma leitura de assigned_agent_name com status open ou pending dos agentes disponíveis, contada em memória.
  2. Usar a função nas duas edges, mantendo pickAgent e o desempate atual.
  3. Teste Deno com cliente falso: 10 agentes geram 1 consulta e a mesma escolha de antes.
- **Escopo, NÃO fazer:** Não mudar a regra de quem recebe a conversa.
- **Arquivos/objetos esperados:** `supabase/functions/_shared/carga-agentes.ts` (novo); `supabase/functions/_shared/carga-agentes_test.ts` (novo); `supabase/functions/whatsapp-inbound/index.ts`; `supabase/functions/chat-widget-session/index.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] deno test -A supabase/functions/_shared/carga-agentes_test.ts supabase/functions/whatsapp-inbound/ → 0 falhas
  - [ ] bun scripts/audit-edge-functions.ts → sem R10-n-plus-1 para as duas edges
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: Uma mensagem no widget continua abrindo conversa com agente atribuído.
  - [ ] Inventário atualizado: FP-157 → resolvido (E176)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit; o deploy volta à versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E177 · Unificar a leitura e as ações de notificação do sino e da central

- **Rastreio:** FP-125 (evidência na matriz)
- **Onda / ordem:** Onda 8 · sem dependência direta · paralelizável com E176, E179, E180, E181, E182
- **Objetivo de negócio:** Marcar como lida no sino reflete na central, e erro deixa de passar calado.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** useNotifications.ts (sino, UnifiedNotificationDropdown.tsx:17) e notification-center/useNotificationCenter.ts (página) repetem lista, marcar lida, arquivar, apagar e preferências sobre as mesmas tabelas, com caches separados. O do sino ignora o erro das escritas. O sino só usa lista, contagem e as duas ações de leitura.
- **Escopo, fazer:**
  1. Mover marcar lida e marcar todas para um módulo comum que lança o erro e invalida os dois caches.
  2. Tirar de useNotifications arquivar, apagar e updatePreferences, que o sino não usa.
  3. Manter no sino o aviso sonoro, o aviso do navegador e a releitura de 30 s.
- **Escopo, NÃO fazer:** Não mudar a aparência do sino nem as preferências gravadas.
- **Arquivos/objetos esperados:** `src/hooks/useNotifications.ts`; `src/components/notification-center/useNotificationCenter.ts`; `src/components/notifications/UnifiedNotificationDropdown.tsx`; `src/hooks/__tests__/useNotifications.coverage.test.tsx`; `src/components/notification-center/__tests__/useNotificationCenter.cache.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] npx vitest run src/hooks/__tests__/useNotifications.coverage.test.tsx src/components/notification-center → 0 falhas
  - [ ] grep -n 'deleteNotification\|updatePreferences' src/hooks/useNotifications.ts → 0 linhas
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Marcar uma notificação como lida no sino a tira da aba 'não lidas' da central sem recarregar.
  - [ ] Inventário atualizado: FP-125 → resolvido (E177)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit; nenhum dado muda.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E178 · Reduzir a releitura periódica onde o canal em tempo real voltou

- **Rastreio:** OBS-LED-02 (evidência na matriz)
- **Onda / ordem:** Onda 8 · sem dependência direta · paralelizável com E176, E179, E180, E181, E182
- **Objetivo de negócio:** Menos consultas ao banco por usuário com a tela aberta, sem perder atualização.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A migration 20261213240000 devolveu 33 tabelas à publicação e o retrato do banco de 25/12 confirma. Cerca de 20 pontos em src/ ainda releem a cada 15 a 60 s com o comentário de canal vazio (useNotifications.ts:176, useDeals.ts:96, useConversations.ts:89-133). call_summaries é assinada em useExecutiveDashboard.ts:266 e não é publicada.
- **Escopo, fazer:**
  1. Provar em produção que um INSERT em notifications chega pelo canal, com a aba aberta
  2. Se chegar → subir a releitura desses pontos para 5 min, como rede de segurança; se não → manter e registrar a causa
  3. Corrigir os comentários e remover a assinatura de call_summaries
  4. Atualizar os 6 testes que citam A-393
- **Escopo, NÃO fazer:** Não retirar a releitura por completo nem mexer em useLiveAssist e useSupervisorPanel, de uso ao vivo.
- **Arquivos/objetos esperados:** `src/hooks/useNotifications.ts`; `src/hooks/useDeals.ts`; `src/hooks/useConversations.ts`; `src/hooks/useExecutiveDashboard.ts`; `src/hooks/useAgentStatus.ts`; `src/hooks/useGoalViolations.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] grep -rn "publicação vazia" src → 0
  - [ ] npx vitest run nos testes dos hooks alterados → 0 failed
  - [ ] Aba Rede com /notifications aberta por 2 min → no máximo 1 releitura por tabela
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Notificação criada em outra sessão aparece em até 5 s sem recarregar
  - [ ] Inventário atualizado: OBS-LED-02 → resolvido (E178)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E179 · Dividir VoiceAssistantDialog (631 linhas) em estado, fala e tela

- **Rastreio:** FP-018 (evidência na matriz)
- **Onda / ordem:** Onda 8 · sem dependência direta · paralelizável com E176, E177, E178, E180, E181
- **Objetivo de negócio:** Corrigir o assistente de voz sem risco de quebrar outra parte dele.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** src/components/voice/VoiceAssistantDialog.tsx tem 631 linhas, 9 useEffect e nenhum teste próprio. A interpretação do pedido já está em voice-intent.ts e a animação em voice/overlay. Dentro ficam ainda respostas (:84), intenção (:95), escuta (:149) e a tela.
- **Escopo, fazer:**
  1. Antes de mover, criar teste do componente: abrir, falar, intenção de discar, fechar cancela a fala.
  2. Extrair useAssistenteVoz (fase, escuta, resposta) e 2 componentes de tela em voice/overlay.
  3. Conferir que o teste passa sem mudança.
- **Escopo, NÃO fazer:** Não mudar textos, animação nem as intenções reconhecidas.
- **Arquivos/objetos esperados:** `src/components/voice/VoiceAssistantDialog.tsx`; `src/components/voice/__tests__/VoiceAssistantDialog.test.tsx` (novo); `src/hooks/useAssistenteVoz.ts` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] wc -l src/components/voice/VoiceAssistantDialog.tsx → menos de 400
  - [ ] npx vitest run src/components/voice → 0 falhas
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: No site, abrir o assistente, tocar em uma sugestão e fechar: mesma resposta e nenhum erro no console
  - [ ] Inventário atualizado: FP-018 → parcial, fecha na E184
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E180 · Dividir AICallAnalysis (533 linhas) em abas e janela de retorno

- **Rastreio:** FP-018 (evidência na matriz)
- **Onda / ordem:** Onda 8 · sem dependência direta · paralelizável com E177, E178, E179, E181, E182
- **Objetivo de negócio:** Mexer na análise de IA de uma ligação sem afetar a triagem e o retorno.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** src/components/ai/AICallAnalysis.tsx tem 533 linhas: formulário (:236), abas visão geral (:333), detalhes (:368) e ações (:415) e a janela de retorno (:479). A triagem já tem teste em ai/__tests__/AICallAnalysis.triagem.test.tsx.
- **Escopo, fazer:**
  1. Criar src/components/ai/analise/ com um arquivo por aba e um para a janela de retorno.
  2. Levar ícone, cor e rótulo de sentimento (:209-232) para um arquivo de apoio.
  3. Rodar o teste de triagem sem alterá-lo.
- **Escopo, NÃO fazer:** Não mudar o que a edge recebe nem o formato do resultado.
- **Arquivos/objetos esperados:** `src/components/ai/AICallAnalysis.tsx`; `src/components/ai/__tests__/AICallAnalysis.triagem.test.tsx`; `src/components/ai/analise/AbaAcoes.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] wc -l src/components/ai/AICallAnalysis.tsx → menos de 300
  - [ ] npx vitest run src/components/ai → 0 falhas
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: No site, analisar um exemplo e abrir as 3 abas: mesmo conteúdo de antes
  - [ ] Inventário atualizado: FP-018 → parcial, fecha na E184
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E181 · Dividir a página de Cadências (522 linhas) em lista e janelas

- **Rastreio:** FP-018 (evidência na matriz)
- **Onda / ordem:** Onda 8 · sem dependência direta · paralelizável com E178, E179, E180, E182, E183
- **Objetivo de negócio:** Evoluir cadências por partes, sem uma página única com 5 janelas dentro.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** src/pages/Cadences.tsx tem 522 linhas e 6 janelas: nova cadência (:231), novo passo (:319), inscrever (:415), editar cadência (:449), editar passo (:461) e execuções (:489). O teste Cadences.crud.test.tsx cobre editar, ativar, excluir e inscrever.
- **Escopo, fazer:**
  1. Criar src/components/cadences/ com cartão da cadência, janela de passo, janela de inscrição e janela de execuções.
  2. Manter na página só os dados e a ordem das janelas.
  3. Rodar Cadences.crud.test.tsx sem alterá-lo.
- **Escopo, NÃO fazer:** Não mudar regra de envio, tabela nem textos.
- **Arquivos/objetos esperados:** `src/pages/Cadences.tsx`; `src/pages/__tests__/Cadences.crud.test.tsx`; `src/components/cadences/CadenceCard.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] wc -l src/pages/Cadences.tsx → menos de 300
  - [ ] npx vitest run src/pages/__tests__/Cadences.crud.test.tsx → 0 falhas
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: No site, /cadences lista, abre edição de passo e mostra execuções como antes
  - [ ] Inventário atualizado: FP-018 → parcial, fecha na E184
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E182 · Tirar blocos de tela de Configurações, Caixa de Entrada, Contatos e Discador

- **Rastreio:** FP-018 (evidência na matriz)
- **Onda / ordem:** Onda 8 · depois de E131 · paralelizável com E179, E180, E181, E183, E184
- **Objetivo de negócio:** As 4 páginas ficam abaixo de 400 linhas e mais simples de corrigir.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Settings.tsx (493) traz as abas de notificações (:269) e áudio (:347) inteiras. Inbox.tsx (425) define ConversationThread dentro da página (:290). Contacts.tsx (419) e PhoneDialer.tsx (402) passam por pouco. Só Inbox não tem teste de página.
- **Escopo, fazer:**
  1. Levar as abas Notificações e Áudio para src/components/settings/.
  2. Levar ConversationThread para src/components/conversations/ e criar teste de enviar e nota interna.
  3. Extrair o filtro de origem de Contacts e o cabeçalho de canais de PhoneDialer.
- **Escopo, NÃO fazer:** Só mover: nenhuma mudança de texto, estilo ou regra.
- **Arquivos/objetos esperados:** `src/pages/Settings.tsx`; `src/pages/Inbox.tsx`; `src/pages/Contacts.tsx`; `src/pages/PhoneDialer.tsx`; `src/components/conversations/ConversationThread.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] wc -l nas 4 páginas → todas abaixo de 400
  - [ ] npx vitest run src/pages → 0 falhas
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: No site, trocar o microfone em Configurações e responder uma conversa funcionam como antes
  - [ ] Inventário atualizado: FP-018 → parcial, fecha na E184
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
