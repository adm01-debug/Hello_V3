# Onda 1: Verdade na tela e para o cliente

Objetivo: a tela, o site e os alertas deixam de afirmar o que não aconteceu. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E014 · Impedir que falha de gravação duplique trechos da transcrição

- **Rastreio:** ET-063 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E011, E012, E013, E016, E017
- **Objetivo de negócio:** O resumo e a busca da ligação deixam de repetir frases quando a rede oscila.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** useCallSession.ts:91 junta os trechos em `allTranscriptsRef` antes do insert. Quando o insert falha, os trechos voltam à fila e entram de novo em `allTranscriptsRef` na tentativa seguinte. Resumo, busca e tempo de fala de cada lado saem com texto repetido.
- **Escopo, fazer:**
  1. Juntar em `allTranscriptsRef` só depois do insert bem-sucedido, ou marcar cada trecho com id único e ignorar o repetido.
  2. Garantir que, ao encerrar com a fila pendente, o resumo use enviados e pendentes uma vez cada.
  3. Testar com insert que falha 1 vez e depois passa.
- **Escopo, NÃO fazer:** Não mudar o tamanho do lote nem o intervalo de envio.
- **Arquivos/objetos esperados:** `src/hooks/useCallSession.ts`; `src/hooks/__tests__/useCallSession.coverage.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `npx vitest run src/hooks/__tests__/useCallSession.coverage.test.tsx` → 0 falhas, com o caso 'falha e reenvio: cada trecho aparece 1 vez no resumo'.
  - [ ] `npx eslint src/hooks/useCallSession.ts` → 0 erros.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Ligação transcrita com oscilação de rede não tem trechos repetidos no resumo.
  - [ ] Inventário atualizado: ET-063 → resolvido (E014)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main; a Vercel republica a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E015 · Reenviar o encerramento da chamada com horário e situação corretos

- **Rastreio:** ET-072 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E011, E013, E016, E017, E018
- **Objetivo de negócio:** Chamada encerrada sem internet não fica aberta para sempre nem com duração errada.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Em useCallSession.ts:238-255, a nova tentativa atualiza a linha sem `ended_at`, e a volta à fila (:252) perde o `status`. closeCallSessionInDb, em useMultiChannelCall.ts, insere a chamada perdida sem usar a fila: se falhar, some. src/lib/pendingCallWrites.ts já guarda `enqueuedAt`.
- **Escopo, fazer:**
  1. Incluir `ended_at` e `status` no item da fila e em cada reenvio; usar `enqueuedAt` como fim quando faltar.
  2. Fazer closeCallSessionInDb pôr na fila a inserção ou atualização que falhar.
  3. Testar: falha, recarga da página e reenvio com o mesmo horário.
- **Escopo, NÃO fazer:** Não reenviar encerramento que o servidor já confirmou.
- **Arquivos/objetos esperados:** `src/hooks/useCallSession.ts`; `src/hooks/useMultiChannelCall.ts`; `src/lib/pendingCallWrites.ts`; `src/lib/__tests__/pendingCallWrites.test.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `npx vitest run src/lib/__tests__/pendingCallWrites.test.ts src/hooks/__tests__/useCallSession.coverage.test.tsx` → 0 falhas, com caso que confere `ended_at` e `status`.
  - [ ] Teste novo: closeCallSessionInDb com erro de rede → 1 item na fila.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Nenhuma linha de `call_sessions` com mais de 24 h e `ended_at` nulo após uso normal.
  - [ ] Inventário atualizado: ET-072 → resolvido (E015)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main; a Vercel republica a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E016 · Corrigir a previsão que mostra o total de 30 dias como se fosse uma hora

- **Rastreio:** FP-153 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E013, E014, E015, E017, E018
- **Objetivo de negócio:** A previsão de volume e de linhas necessárias deixa de vir inflada cerca de quatro vezes.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** voip-quality-forecast/index.ts:132 usa `volPred = b.volume`, que é a soma de todas as ocorrências daquele dia da semana e hora em 30 dias. O mesmo número alimenta a recomendação de capacidade. Uma hora de segunda-feira ocorre 4 ou 5 vezes no período.
- **Escopo, fazer:**
  1. Contar quantas datas distintas compõem cada balde de dia da semana e hora.
  2. Dividir o volume pelo número de ocorrências antes de prever e de classificar.
  3. Ajustar os testes com 4 segundas de 10 chamadas → previsão de 10.
- **Escopo, NÃO fazer:** Não mudar a janela de 30 dias nem o formato da resposta.
- **Arquivos/objetos esperados:** `supabase/functions/voip-quality-forecast/index.ts`; `supabase/functions/voip-quality-forecast/__tests__/index.test.ts`; `supabase/functions/voip-capacity-recommendations/index.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `deno test -A supabase/functions/voip-quality-forecast/` → 0 falhas, com o caso 4 × 10 = previsão 10.
  - [ ] `deno check supabase/functions/voip-quality-forecast/index.ts` → sem erro.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: Com dados reais, o volume previsto por hora não passa do maior volume já visto naquela hora.
  - [ ] Inventário atualizado: FP-153 → resolvido (E016)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main; o deploy-edge sobe a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E017 · Fazer a contagem por dia do histórico cobrir o período escolhido

- **Rastreio:** FP-154 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E014, E015, E016, E018, E019
- **Objetivo de negócio:** O gestor vê no gráfico o mesmo período que escolheu na tela.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** voip-recommendation-history/index.ts:96 já busca 1, 7 ou 30 dias conforme `period`. Mas `aggregate` (:34-41) monta sempre 14 dias em `perDay` e descarta o que fica fora. No mês, 16 dias de ações somem do gráfico; no dia, aparecem 13 zeros. A contagem usa só as linhas do `limit` (até 100).
- **Escopo, fazer:**
  1. Passar a quantidade de dias de PERIOD_DAYS para `aggregate` e montar `perDay` com ela.
  2. Contar por dia, categoria e resultado em consulta sem o `limit` da lista.
  3. Cobrir os três períodos no teste da função.
- **Escopo, NÃO fazer:** Não mudar os nomes dos campos que a tela já lê.
- **Arquivos/objetos esperados:** `supabase/functions/voip-recommendation-history/index.ts`; `supabase/functions/voip-recommendation-history/__tests__/index.test.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `deno test -A supabase/functions/voip-recommendation-history/` → 0 falhas, com um caso por período.
  - [ ] No teste, `period: 'month'` → `perDay` com 30 posições e nenhuma ação descartada.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: Com período mês, a resposta da função traz 30 dias em `perDay`.
  - [ ] Inventário atualizado: FP-154 → resolvido (E017)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main; o deploy-edge sobe a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E018 · Parar de dizer que e-mail, SMS, pesquisa e fax foram enviados

- **Rastreio:** FP-006, FP-093, FP-097, FP-008, FP-021 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E015, E016, E017, E019, E020
- **Objetivo de negócio:** O atendente deixa de achar que avisou o cliente quando nada saiu do sistema.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - useConversations.ts:55 lista whatsapp, sms e voice como canais sem envio, mas falta email: a resposta mostra 'Mensagem enviada' e nada sai (a entrada de e-mail foi removida na #908). SMS é oferecido em Inbox.tsx:147, RoutingRules.tsx:138 e SLAPolicies.tsx:182 sem existir. Em Cadences.tsx:332 o passo WhatsApp/E-mail só gera aviso interno (função cadence_tick).
  - useSurveys.ts:47 mostra 'Pesquisa enviada', mas send-survey/handler.ts só insere linha com answers._status='pending' (linha 61) e não chama canal nenhum. SurveysPanel.tsx:67 soma essas linhas como 'Respostas' e oferece WhatsApp, SMS e E-mail no seletor de canal.
  - VirtualFax.tsx:44 responde 'Fax enviado para fila!' depois de um insert com status pending; não existe provedor, fila nem campo de arquivo. A linha 81 conta esse registro em 'Enviados'. Só um selo no topo (linha 62) diz que falta integração.
- **Escopo, fazer:**
  1. Incluir 'email' em CANAIS_SEM_PROVEDOR_DE_ENVIO e cobrir com teste no useConversations.coverage.test.tsx.
  2. Tirar SMS e E-mail das opções de canal do Inbox, das regras de roteamento e das políticas de SLA; manter a leitura de registro antigo.
  3. Nos dois formulários de passo da cadência, mostrar para WhatsApp e E-mail: 'O Hello avisa o responsável; quem envia é a pessoa'.
  4. Trocar o texto para 'Pedido registrado; o envio ao cliente ainda não existe' e o botão para 'Registrar pedido'.
  5. Contar como resposta só linha com score ou sem answers._status='pending'; mostrar as pendentes em número separado.
  6. Tirar o seletor de canal e enviar channel='in_app' até o envio real ficar pronto.
  7. Desabilitar o botão Enviar Fax com o motivo visível: 'Sem provedor de fax contratado'.
  8. Contar em 'Enviados' só status='sent' e trocar o selo de cada item de 'Enviado' para 'Não transmitido' quando for pending.
  9. Remover a mutação sendFax e os estados que só ela usa.
- **Escopo, NÃO fazer:** Não remover 'sms' e 'email' do CHECK de conversations nem dos tipos: isso é banco. Não apagar linhas de survey_responses e não mudar a edge send-survey nesta PR. Não apagar a tabela virtual_fax nem o bucket virtual-fax-docs.
- **Arquivos/objetos esperados:** `src/hooks/useConversations.ts`; `src/pages/Inbox.tsx`; `src/pages/RoutingRules.tsx`; `src/pages/SLAPolicies.tsx`; `src/pages/Cadences.tsx`; `src/hooks/__tests__/useConversations.coverage.test.tsx`; `src/hooks/useSurveys.ts`; `src/components/call-library/SurveysPanel.tsx`; `src/hooks/__tests__/useSurveys.coverage.test.tsx`; `src/components/call-library/__tests__/SurveysPanel.test.tsx`; `src/pages/VirtualFax.tsx`; `src/pages/__tests__/VirtualFax.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] npx vitest run src/hooks/__tests__/useConversations.coverage.test.tsx → passa com caso novo: canal email grava metadata.delivery='nao_entregue'
  - [ ] grep -n 'value="sms"' src/pages/Inbox.tsx src/pages/RoutingRules.tsx src/pages/SLAPolicies.tsx → 0 linhas
  - [ ] bun run type-check → sem erro novo
  - [ ] npx vitest run src/hooks/__tests__/useSurveys.coverage.test.tsx → passa com caso novo: 1 pendente e 1 respondida contam 1 resposta
  - [ ] grep -n 'Pesquisa enviada' src/hooks/useSurveys.ts → 0 linhas
  - [ ] npx vitest run src/pages/__tests__/VirtualFax.test.tsx → passa: botão desabilitado e 1 fax pending conta 0 em Enviados
  - [ ] grep -n 'Fax enviado' src/pages/VirtualFax.tsx → 0 linhas
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Em /cadences, criar passo WhatsApp mostra a frase de que o Hello só avisa o responsável.
  - [ ] Em produção: Na aba Pesquisas de /call-library, registrar um pedido não aumenta o número 'Respostas'.
  - [ ] Em produção: Em /virtual-fax, o botão Enviar Fax aparece desabilitado com o motivo.
  - [ ] Inventário atualizado: FP-093 → resolvido (E018)
  - [ ] Inventário atualizado: FP-006 → parcial, fecha na E169; FP-097 → parcial, fecha na E168; FP-008 → parcial, fecha na E174; FP-021 → parcial, fecha na E107
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit da PR; nenhum dado muda. Reverter o commit; nenhum dado muda.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E019 · Fazer a tela do CRM e a de contatos dizerem só o que já funciona

- **Rastreio:** OBS-BTX-06, FP-101, OBS-BTX-05 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E016, E017, E018, E020, E021
- **Objetivo de negócio:** Ninguém decide achando que contato novo já chega ao Singu.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - IntegracoesCrm.tsx:104 afirma que contato novo é registrado no Singu. A função que publica já está em produção (medição de 30/12), mas o destino singu está desligado e nada chega lá. O seletor 'Destino dos Logs' grava historico_destino, que nada lê, na chave bitrix_config (linha 66). O botão da linha 172 abre /integrations, rota que não existe.
  - Contacts.tsx:238 mostra 'Sincronizar com a rede', mas useContatosCrm.ts lê a própria tabela contacts do Hello: não consulta o Singu. A aba 'Da rede' filtra origem singu, rede, import e bitrix24 (linha 48), e o front só grava 'manual' e 'auto' (useContacts.ts:219 e 414).
- **Escopo, fazer:**
  1. Mostrar por item (contato, ligação) o estado 'ligado' ou 'ainda não ligado', sem prometer registro no Singu; ajustar a frase igual em Marketplace.tsx:33.
  2. Remover o seletor sem efeito e a leitura e gravação da chave bitrix_config.
  3. Trocar o link /integrations por /marketplace.
  4. Remover o botão, a aba 'Da rede', o filtro ORIGENS_DA_REDE e os hooks useContatosSync e useContatosCrm.
  5. Migrar filtro salvo ou URL com tab=rede para a aba de todos os contatos.
  6. Ajustar Contacts.ligar.test.tsx, que simula o hook removido.
- **Escopo, NÃO fazer:** Não religar nada do Bitrix24 e não apagar a linha do banco nesta PR. Não criar busca no Singu aqui: ela tem etapa própria.
- **Arquivos/objetos esperados:** `src/components/settings/IntegracoesCrm.tsx`; `src/pages/Marketplace.tsx`; `src/pages/Settings.tsx`; `src/pages/Contacts.tsx`; `src/components/contacts/useContatosSync.ts`; `src/hooks/useContatosCrm.ts`; `src/pages/__tests__/Contacts.ligar.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] grep -rn "bitrix_config\|historico_destino" src → 0 linhas
  - [ ] grep -rn 'to="/integrations"' src → 0 linhas
  - [ ] bun run type-check → sem erro novo
  - [ ] grep -rn 'useContatosSync\|useContatosCrm\|sincronizarComRede' src → 0 linhas
  - [ ] npx vitest run src/pages/__tests__/Contacts.ligar.test.tsx → passa
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Em Configurações, a aba do CRM não mostra mais o seletor de destino e o botão abre o Marketplace.
  - [ ] Em produção: /contacts abre sem o botão 'Sincronizar com a rede' e com a lista normal.
  - [ ] Inventário atualizado: OBS-BTX-06, FP-101 → resolvido (E019)
  - [ ] Inventário atualizado: OBS-BTX-05 → parcial, fecha na E160
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit; a linha antiga continua no banco. Reverter o commit; nenhum dado muda.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E020 · Trocar selos e textos de "perfeito" por estado medido

- **Rastreio:** FP-029, OBS-EST-02, OBS-EST-05 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E017, E018, E019, E021, E022
- **Objetivo de negócio:** Nenhuma tela afirma proteção ou nota 10 que o sistema não mediu.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O assistente de boas-vindas ainda diz "VoIP Panel 10/10". O painel de integridade mostra "Protegido" sempre que lê alguma tabela, sem olhar quantas estão sem RLS. O relatório de segurança marca controles como implementados com a evidência "declarado, não há teste".
- **Escopo, fazer:**
  1. Trocar os textos das linhas 18 e 49 do `OnboardingWizard.tsx` por boas-vindas sem nota.
  2. No `SystemIntegrityDashboard.tsx`, mostrar "Protegido" só quando a contagem de tabelas sem RLS for zero; senão "N sem RLS".
  3. No `security-report-data.ts`, criar o estado "declarado, não medido" e ler a contagem de RLS da mesma fonte do painel.
- **Escopo, NÃO fazer:** Não listar nome de tabela sem RLS em texto público nem mudar política de acesso nesta etapa.
- **Arquivos/objetos esperados:** `src/components/layout/OnboardingWizard.tsx`; `src/components/dashboard/SystemIntegrityDashboard.tsx`; `src/pages/SecurityReport.tsx`; `src/lib/security-report-data.ts`; `src/pages/__tests__/SecurityReport.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `grep -rn "10/10\|perfeição" src/components/layout` não devolve linha.
  - [ ] Teste do painel com 1 tabela sem RLS não encontra o texto "Protegido".
  - [ ] Teste do relatório: controle sem teste sai como "declarado, não medido".
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Em https://hello-v3.vercel.app, o assistente e o painel de integridade mostram os textos novos.
  - [ ] Inventário atualizado: FP-029, OBS-EST-02, OBS-EST-05 → resolvido (E020)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit da PR; só front.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E021 · Fazer a análise de IA funcionar com a sessão e abrir nela, não na simulação

- **Rastreio:** FP-140, ET-164 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E018, E019, E020, E022, E023
- **Objetivo de negócio:** Quem abre o Assistente cola uma transcrição real e recebe a análise, sem confundir com exemplo.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A aba de análise chama `analyze-call` com a chave pública; a edge exige usuário e devolve 401, então a análise nunca conclui. `useLiveTranscription.ts` repete o mesmo erro com `voice-transcribe`. A página abre na simulação, que traz CPF e protocolo fictícios como se fossem atendimento.
- **Escopo, fazer:**
  1. Trocar os dois `fetch` por `supabase.functions.invoke`, que envia o token da sessão.
  2. Tirar `duration: "5:30"` e `contactName` fixos do corpo; mandar só o que o usuário informou.
  3. Abrir `AIAssistant.tsx` na aba de análise e rotular a simulação e os exemplos como "Exemplo fictício", sem CPF.
- **Escopo, NÃO fazer:** Não relaxar a autenticação das edges `analyze-call` e `voice-transcribe`.
- **Arquivos/objetos esperados:** `src/components/ai/AICallAnalysis.tsx`; `src/components/calls/live-transcription/useLiveTranscription.ts`; `src/pages/AIAssistant.tsx`; `src/components/ai/CallSimulation.tsx`; `src/components/ai/__tests__/AICallAnalysis.triagem.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `grep -rn "VITE_SUPABASE_PUBLISHABLE_KEY" src/components/ai src/components/calls` não devolve cabeçalho Authorization.
  - [ ] Teste da análise confirma chamada por `functions.invoke` e resultado na tela.
  - [ ] `grep -n "123.456.789" src/components/ai/*.tsx` não devolve linha.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Com usuário logado, colar uma transcrição em produção devolve análise e a chamada de rede responde 200.
  - [ ] Inventário atualizado: FP-140, ET-164 → resolvido (E021)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit da PR; só front.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
