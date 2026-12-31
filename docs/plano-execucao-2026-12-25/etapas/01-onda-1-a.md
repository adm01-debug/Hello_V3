# Onda 1: Verdade na tela e para o cliente

Objetivo: a tela, o site e os alertas deixam de afirmar o que não aconteceu. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E006 · Provar que as funções no ar são as da main e publicar as que ficaram para trás

- **Rastreio:** FP-001 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E007, E008, E009, E010, E011
- **Objetivo de negócio:** Garante que correção já aprovada, como o teto de gasto da IA e a senha do tronco, vale para quem usa.
- **Tipo:** verificação · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O inventário de 28/12 (inventario/estado/banco.json) lista 100 publicadas, 56 delas em 27/12. A #1004 achou 34 no ar com código de 27/12 e corrigiu a conta do deploy-edge.yml em 30/12. Falta a prova depois disso: 93 funções carregam arquivo mudado após a última publicação vista. fuzz-test-runner está na versão de 11/12, anterior à #923.
- **Escopo, fazer:**
  1. Disparar o workflow Inventário do estado real, que lê a lista de publicadas, ou rodar `supabase functions list --project-ref cfmlmcdyjuotqobjapng -o json`.
  2. Para cada função, comparar a data de publicação com o último commit dos arquivos que ela carrega (`arquivosDaFuncao` em scripts/ci/edges-a-publicar.mjs).
  3. Atrasadas: disparar Deploy edge functions com `funcao` igual à lista separada por vírgula e guardar o número da run.
- **Escopo, NÃO fazer:** Não repetir execução criada antes de 27/12: ela usa o fluxo antigo e põe versão velha no ar.
- **Arquivos/objetos esperados:** `.github/workflows/deploy-edge.yml`; `scripts/ci/edges-a-publicar.mjs`; `inventario/estado/banco.json`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] funções com publicação anterior ao último commit dos próprios arquivos → 0, com a lista anexada
  - [ ] POST em whatsapp-rewrite sem login → 401, não 404 nem 5xx
  - [ ] publicadas sem pasta e pastas sem publicação → 0 e 0
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
  - [ ] Em produção: sip-config e login-attempt aparecem na lista de publicadas com data de 29/12 ou depois
  - [ ] Inventário atualizado: FP-001 → parcial, fecha na E139
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Reverter o commit na main; o deploy-edge publica a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E007 · Voltar a publicar o retrato do banco, parado desde 25/12

- **Rastreio:** FP-080 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E006, E008, E009, E010, E011
- **Objetivo de negócio:** Voltar a enxergar a produção sem pedir acesso a ninguém, base das próximas etapas de banco.
- **Tipo:** infra · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O token da conta voltou a valer: 56 funções foram publicadas em 27/12 e o inventário de 28/12 leu a produção (inventario/estado/banco.json). A branch contexto parou em 25/12 08:17 UTC, embora contexto.yml rode de hora em hora. A #980 (29/12) corrigiu uma quebra do coletor em banco com permissão por coluna; não há coleta nova depois dela.
- **Escopo, fazer:**
  1. Ler as últimas execuções de contexto.yml e o log do job do banco: anotar data e erro da primeira falha
  2. Se o erro for o KeyError de coluna → disparar contexto.yml na main com force; se for segredo ausente ou 401 → levar o nome do segredo ao dono
  3. Se o job estiver verde sem publicar → corrigir a condição de publicação em PR própria
  4. Registrar a causa em docs/qa/05-PROGRESSO.md
- **Escopo, NÃO fazer:** Não escrever à mão na branch contexto; não colar segredo em PR, issue ou log.
- **Arquivos/objetos esperados:** `.github/workflows/contexto.yml`; `scripts/supabase_snapshot/snapshot.py`; `docs/qa/05-PROGRESSO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] git log -1 origin/contexto → commit com data de hoje
  - [ ] docs/contexto/supabase/errors.md na branch contexto → 0 linhas com HTTP 401
  - [ ] docs/contexto/supabase/edge-functions.md na branch contexto → 100 funções ou o total do dia
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Inventário atualizado: FP-080 → resolvido (E007)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** Nada muda em produção; a coleta anterior fica no histórico da branch.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E008 · Preparar no banco o aviso de SLO e o alerta sem chamada associada

- **Rastreio:** FP-020, FP-112 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E006, E007, E009, E010, E011
- **Objetivo de negócio:** O banco aceita os dois tipos de alerta que hoje recusa.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - O `health-check` grava aviso com `source_type` "slo_alert", mas a lista permitida em `helpers.notification_source_type_valido` não tem esse valor, então a gravação falha. Além disso, nenhum cron chama a edge: ela só roda quando alguém abre `/admin/slo` ou `/observability`.
  - `call_alerts.call_session_id` é obrigatório, então fila e metas penduram o alerta na última chamada qualquer, hoje uma ligação antiga. A regra `historico_por_equipe` (20261227040000) só mostra ao gestor alerta de chamada que ele vê: alerta sem chamada ficaria só para administrador. ⚠ confirmar as políticas atuais em produção.
- **Escopo, fazer:**
  1. Partir da definição de produção da função e acrescentar só `slo_alert`, mantendo o `search_path` fixo.
  2. Agendar `health-check` a cada 5 minutos com `cron.schedule` e `edge_function_url`, no molde do `enforce-sla`.
  3. Teste SQL: `slo_alert` aceito, valor inventado recusado, job existente uma vez.
  4. Escrever migration e volta que tornam `call_session_id` opcional em `call_alerts`.
  5. Ajustar `historico_por_equipe` de `call_alerts`: alerta sem chamada visível a supervisor e administrador, nunca ao agente.
  6. Teste SQL com alerta sem chamada: supervisor lê, agente não lê.
- **Escopo, NÃO fazer:** Não aplicar em produção, não ampliar a lista com outros tipos e não escrever chave no SQL. Não aplicar em produção, não mudar a regra das outras tabelas nem afrouxar o `call_sessions_status_check`.
- **Arquivos/objetos esperados:** `supabase/migrations/*_slo_alerta_e_agenda.sql` (novo); `supabase/tests/slo_alerta_tipo_rls_test.sql` (novo); `supabase/migrations/20261206180000_voip_quality_source_type_check.sql`; `supabase/functions/health-check/slo-alerta-entrega.ts`; `supabase/voltas/*_slo_alerta_e_agenda.sql` (novo); `supabase/migrations/*_call_alerts_sem_chamada.sql` (novo); `supabase/tests/call_alerts_sem_chamada_rls_test.sql` (novo); `supabase/voltas/*_call_alerts_sem_chamada.sql` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] O teste SQL aceita `slo_alert` e recusa `tipo_inexistente`.
  - [ ] A lista nova contém todos os valores da definição de produção mais um.
  - [ ] `node scripts/ci/check-migrations.mjs` termina com código 0.
  - [ ] O teste SQL insere alerta com `call_session_id` nulo.
  - [ ] O teste confirma leitura pelo supervisor e zero linhas para o agente.
  - [ ] `grep` em `src` lista os pontos que usam `call_session_id` do alerta, colados na PR.
  - [ ] PR aberta com CI verde e SQL de volta; aprovação humana registrada (quem e quando) antes do merge
  - [ ] PR mergeada; nada aplicado em produção nesta etapa
  - [ ] Inventário atualizado: FP-020 → parcial, fecha na E033; FP-112 → parcial, fecha na E034
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** Descartar a PR; nada foi aplicado.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E009 · Espelhar no registro da chamada quando ela é atendida e quando termina

- **Rastreio:** ET-058, ET-059, ET-064 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E006, E007, E008, E012, E014
- **Objetivo de negócio:** Ligação atendida deixa de ser gravada como perdida, e o relatório passa a mostrar duração e resultado verdadeiros.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** UnifiedSoftphone.tsx:193-197 consulta `sipCall.status` preso na closure do clique, então a saída não vira 'active'. PhoneDialer.tsx:178 e usePredictiveDialer.ts:207 só marcam 'ringing'. Se o cliente desliga, useSipCall muda o próprio estado, mas ninguém chama endCall do contexto. callLifecycle-integration.test.tsx marca 'active' à mão.
- **Escopo, fazer:**
  1. Em SipContext.tsx, criar um efeito que leva a transição do SIP para 'active' a `updateCallStatus('active', id)` da chamada SIP corrente.
  2. No mesmo efeito, quando o SIP sai de ringing/active para registered, disconnected ou error, chamar `endCall(id)` uma única vez.
  3. Remover o setInterval de UnifiedSoftphone.tsx:193-197.
  4. Trocar o teste de ciclo de vida por um com JsSIP falso: atendida, não atendida e cliente desliga.
- **Escopo, NÃO fazer:** Não mudar a regra que decide completed ou missed em closeCallSessionInDb.
- **Arquivos/objetos esperados:** `src/contexts/SipContext.tsx`; `src/components/calls/UnifiedSoftphone.tsx`; `src/hooks/__tests__/callLifecycle-integration.test.tsx`; `src/contexts/__tests__/SipContext.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `npx vitest run src/contexts/__tests__/SipContext.test.tsx src/hooks/__tests__/callLifecycle-integration.test.tsx` → 0 falhas, com os 3 cenários novos.
  - [ ] `grep -n setInterval src/components/calls/UnifiedSoftphone.tsx` → nenhuma ocorrência ligada a `sipCall.status`.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Ligação de saída atendida e desligada pelo cliente fica `completed`, com `ended_at` preenchido, em `call_sessions`.
  - [ ] Inventário atualizado: ET-059, ET-064 → resolvido (E009)
  - [ ] Inventário atualizado: ET-058 → parcial, fecha na E152
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main; a Vercel republica a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E010 · Fazer o botão Encerrar da barra de chamada desligar o áudio de verdade

- **Rastreio:** FP-056 (evidência na matriz)
- **Onda / ordem:** Onda 1 · depois de E009 · paralelizável com E007, E008, E011, E012, E013
- **Objetivo de negócio:** O cliente deixa de continuar ouvindo o atendente depois que a tela mostra a chamada encerrada.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** ActiveCallBar.tsx:158, 205 e 212 chamam só `endCall` do contexto, que fecha a linha na tela e no banco. A sessão SIP fica viva porque `sip.endCall()` não é chamado. Mudo e espera já passam pela ponte de SipContext.tsx; encerrar não passa.
- **Escopo, fazer:**
  1. Na barra, chamar `sip.endCall()` antes do `endCall` do contexto quando o canal da chamada for `sip`.
  2. Se for chamada recebida ainda tocando, usar `sip.rejectCall()`, como PhoneDialer.tsx:257-262 já faz.
  3. Cobrir os dois casos em teste da barra com o contexto SIP simulado.
- **Escopo, NÃO fazer:** Não encerrar chamadas de outros canais pelo motor SIP.
- **Arquivos/objetos esperados:** `src/components/calls/ActiveCallBar.tsx`; `src/components/calls/__tests__/ActiveCallBar.encerrar.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `npx vitest run src/components/calls/__tests__/ActiveCallBar.encerrar.test.tsx` → passa, com `sip.endCall` chamado 1 vez na chamada SIP.
  - [ ] `npx vitest run src/components/calls/__tests__/ActiveCallBar.espera.test.tsx` → 0 falhas.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Em chamada SIP ativa, Encerrar na barra fora de /calls derruba o áudio nas duas pontas.
  - [ ] Inventário atualizado: FP-056 → resolvido (E010)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main; a Vercel republica a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E011 · Usar o id real da chamada na gravação, na métrica, na tradução e no uso do tronco

- **Rastreio:** FP-003, FP-010 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E007, E008, E010, E012, E014
- **Objetivo de negócio:** A gravação passa a ser salva e ligada à chamada, em vez de terminar em "Falha ao salvar a gravação".
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** UnifiedSoftphone.tsx:182 entrega ao SIP `call.id`, que é local (`call-<epoch>`), e :234/:245 mandam o mesmo id à gravação. Desde a #944/#946 o banco só aceita arquivo em `recordings/<uuid da ligação>/`, então o envio é recusado e o áudio se perde. useSipCall.ts:331 e :377 ainda criam `sip-<epoch>`. A duração vai nula, e desligar não para a gravação.
- **Escopo, fazer:**
  1. Passar `dbSessionId` da chamada (não `id`) para setDbSessionId, startRecording e stopAndSaveRecording.
  2. Em useSipCall, trocar o id sintético por nulo e não chamar as RPCs de uso e tradução sem UUID (`cleanUuid` em src/lib/uuid.ts).
  3. Calcular `duration_seconds` do início ao fim da captura.
  4. Em handleEndCall, parar e salvar a gravação ativa antes de encerrar a chamada.
- **Escopo, NÃO fazer:** Não mudar as regras de acesso, o caminho aceito nem o bucket de gravações.
- **Arquivos/objetos esperados:** `src/components/calls/UnifiedSoftphone.tsx`; `src/hooks/useSipCall.ts`; `src/hooks/useCallRecording.ts`; `src/hooks/__tests__/useCallRecording.coverage.test.tsx`; `src/hooks/__tests__/useSipCall.coverage.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `npx vitest run src/hooks/__tests__/useCallRecording.coverage.test.tsx src/hooks/__tests__/useSipCall.coverage.test.tsx` → 0 falhas, com caso de UUID e de duração.
  - [ ] `grep -nE 'sip-(in-)?\$\{' src/hooks/useSipCall.ts` → nenhuma linha.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Gravação feita em chamada aparece com `call_session_id` e `duration_seconds` preenchidos em `call_recordings`.
  - [ ] Inventário atualizado: FP-003 → resolvido (E011)
  - [ ] Inventário atualizado: FP-010 → parcial, fecha na E154
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main; a Vercel republica a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E012 · Parar de anunciar entrada do supervisor e conferência que não têm áudio

- **Rastreio:** FP-007, FP-026 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E009, E010, E011, E013, E014
- **Objetivo de negócio:** Ninguém acha que há um terceiro na linha quando não há áudio ligado.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - useSupervisorPanel.ts:241 mostra 'Você entrou na chamada com X' depois de só inserir uma linha em barge_in_sessions. BargeInBanner.tsx diz 'Conferência Ativa' e BargeInNotification.tsx avisa ao atendente '3 participantes / AO VIVO'. Nenhum código liga áudio; a escuta já avisa que depende da central.
  - useMultiChannelCall.ts:394 só marca as chamadas como 'conference'. useSipCall guarda uma única sessão: a segunda chamada sobrescreve a primeira (:324). ConferenceSection.tsx afirma 'Conferência Ativa / Gravação automática ativa', e useConferenceRecording.ts:24 grava sem o áudio remoto.
- **Escopo, fazer:**
  1. Trocar os textos do toast, do banner e da notificação por 'pedido de entrada registrado; o áudio depende da central telefônica'.
  2. Desabilitar o botão de entrada em CallActionTabs.tsx, com esse motivo na dica.
  3. Ajustar os testes do painel ao texto novo.
  4. Esconder o botão de conferência em ActiveCallsIndicator.tsx atrás de uma constante desligada, com comentário que cita FP-026.
  5. Com ela desligada, não montar ConferenceSection nem iniciar useConferenceRecording.
  6. Impedir segunda chamada SIP simultânea, com aviso, para não derrubar a primeira.
- **Escopo, NÃO fazer:** Não remover a tabela nem o sussurro por texto, que funciona. Não apagar os componentes: as etapas de conferência real os reaproveitam.
- **Arquivos/objetos esperados:** `src/hooks/useSupervisorPanel.ts`; `src/components/supervisor/panel/BargeInBanner.tsx`; `src/components/supervisor/panel/CallActionTabs.tsx`; `src/components/agent/BargeInNotification.tsx`; `src/hooks/__tests__/useSupervisorPanel.coverage.test.tsx`; `src/components/calls/ActiveCallsIndicator.tsx`; `src/components/calls/ConferenceSection.tsx`; `src/hooks/useMultiChannelCall.ts`; `src/hooks/__tests__/useMultiChannelCall.coverage.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `grep -rnE 'Você entrou na chamada|Conferência Ativa|3 participantes' src/hooks/useSupervisorPanel.ts src/components/supervisor src/components/agent` → 0 linhas.
  - [ ] `npx vitest run src/hooks/__tests__/useSupervisorPanel.coverage.test.tsx` → 0 falhas.
  - [ ] `npx vitest run src/hooks/__tests__/useMultiChannelCall.coverage.test.tsx` → 0 falhas, com o caso 'segunda chamada SIP é recusada'.
  - [ ] Teste de render de ActiveCallsIndicator com 2 chamadas → `queryByText(/confer/i)` devolve null.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: No painel do supervisor, o botão de entrar na chamada aparece desabilitado e com o motivo.
  - [ ] Em produção: Com chamada ativa em /calls, não há botão de conferência na tela.
  - [ ] Inventário atualizado: FP-026 → parcial (E012); o resto está adiado (seção 8 do plano)
  - [ ] Inventário atualizado: FP-007 → parcial, fecha na E164
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main; a Vercel republica a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E013 · Mostrar se a transferência foi aceita e tirar a opção Assistida

- **Rastreio:** ET-073 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E010, E012, E014, E015, E016
- **Objetivo de negócio:** O atendente sabe se o cliente foi mesmo transferido antes de largar a chamada.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O REFER é enviado em useSipCall.ts:459 e acionado por SipContext.tsx, que só trata erro imediato. A resposta da operadora (aceita, recusada, falhou) não é lida. Em TransferCallDialog.tsx:54, 'Assistida' põe em espera e manda o mesmo REFER cego, sem falar antes com o destino.
- **Escopo, fazer:**
  1. Passar eventHandlers ao `refer` do JsSIP (requestSucceeded, requestFailed, accepted, failed) e devolver o resultado.
  2. Em SipContext, com sucesso encerrar a chamada do atendente; com falha, chamar cancelTransfer e mostrar o motivo.
  3. Retirar 'Assistida' do diálogo até existir a consulta com duas linhas.
- **Escopo, NÃO fazer:** Não marcar a chamada como transferida antes da resposta da operadora.
- **Arquivos/objetos esperados:** `src/hooks/useSipCall.ts`; `src/contexts/SipContext.tsx`; `src/components/calls/TransferCallDialog.tsx`; `src/components/calls/softphone/ActiveCallDisplay.tsx`; `src/contexts/__tests__/SipContext.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `npx vitest run src/contexts/__tests__/SipContext.test.tsx` → passa, com os casos REFER aceito e REFER recusado.
  - [ ] `grep -n Assistida src/components/calls/TransferCallDialog.tsx` → 0 linhas.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Transferência para número recusado mostra o erro e mantém a chamada com o atendente.
  - [ ] Inventário atualizado: ET-073 → parcial, fecha na E154
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main; a Vercel republica a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
