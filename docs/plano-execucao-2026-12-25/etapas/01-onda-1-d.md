# Onda 1: Verdade na tela e para o cliente

Objetivo: a tela, o site e os alertas deixam de afirmar o que não aconteceu. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E032 · Usar uma escala só (0 a 10) no coaching e não inventar nota 5

- **Rastreio:** OBS-FPI-01 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E029, E030, E031, E033, E034
- **Objetivo de negócio:** Nota ausente fica nula e o limiar de "precisa melhorar" usa a mesma escala da nota.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** `generate-summary` grava satisfação e desempenho de 1 a 10 e põe 5 quando a IA não dá nota. `generate-coaching-track` compara com 3,0 "de 0 a 5" e escreve "/5"; `generate-coaching-plan` e o cartão também escrevem "/5". Agente com 4 de 10 passa como bom.
- **Escopo, fazer:**
  1. Em `generate-summary`, gravar nulo quando a IA não devolver número válido de 1 a 10.
  2. Em `track-engine.ts`, limiar equivalente em 0 a 10 (6,0) e texto "/10"; ignorar notas nulas na média, ali e em `generate-coaching-plan/index.ts:76`.
  3. Trocar "/5" por "/10" no aviso da trilha, em `generate-coaching-plan` e `CoachingCopilotCard.tsx`; ajustar testes.
- **Escopo, NÃO fazer:** Não reescrever notas já gravadas nem alterar `generate-coaching`, que já usa 0 a 10.
- **Arquivos/objetos esperados:** `supabase/functions/generate-summary/handler.ts`; `supabase/functions/generate-coaching-track/index.ts`; `supabase/functions/generate-coaching-track/track-engine.ts`; `supabase/functions/generate-coaching-track/track-engine_test.ts`; `supabase/functions/generate-coaching-plan/index.ts`; `src/components/coaching/CoachingCopilotCard.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `deno test -A supabase/functions/generate-coaching-track/` passa com nota 4 marcada como abaixo do limiar.
  - [ ] `grep -rn "|| 5)" supabase/functions/generate-summary` não devolve linha.
  - [ ] `grep -rn "}/5" supabase/functions/generate-coaching-track supabase/functions/generate-coaching-plan src/components/coaching` não devolve linha.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: Log do `deploy-edge.yml` lista `generate-summary`, `generate-coaching-track` e `generate-coaching-plan`.
  - [ ] Inventário atualizado: OBS-FPI-01 → resolvido (E032)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit; as edges anteriores são republicadas.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E033 · Aplicar em produção o aviso de SLO e o alerta sem chamada associada

- **Rastreio:** FP-020, FP-112 (evidência na matriz)
- **Onda / ordem:** Onda 1 · depois de E008, E029 · paralelizável com E030, E031, E032, E035, E036
- **Objetivo de negócio:** Violação de meta e fila parada viram aviso sem ninguém abrir a tela.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - A fonte de webhooks precisa estar corrigida antes, para a verificação agendada não avisar por medida vazia. O aviso já tem chave que evita repetição por janela.
  - Mudança só amplia o que o banco aceita, então o código atual segue funcionando até a troca das edges.
- **Escopo, fazer:**
  1. Guardar a definição atual da função e aplicar a migration pelo workflow, a partir da main.
  2. Conferir 3 execuções seguidas em `cron.job_run_details`.
  3. Ler `notifications` com `source_type = slo_alert`; sem violação no período, conferir por leitura se `helpers.notification_source_type_valido('slo_alert')` devolve verdadeiro.
  4. Registrar a definição da coluna e as políticas de `call_alerts` antes.
  5. Aplicar pelo workflow a partir da main e reler a coluna e a política.
  6. Regenerar os tipos do front para refletir o campo opcional.
- **Escopo, NÃO fazer:** Não derrubar tronco, não forçar falha real e não testar com escrita revertida em produção (regra de `testes-em-producao.txt`). Não apagar alertas antigos.
- **Arquivos/objetos esperados:** `supabase/migrations/*_slo_alerta_e_agenda.sql` (criado na E008); `.github/workflows/migrations.yml`; `supabase/voltas/*_slo_alerta_e_agenda.sql` (criado na E008); `supabase/migrations/*_call_alerts_sem_chamada.sql` (criado na E008); `src/integrations/supabase/types.ts`; `supabase/voltas/*_call_alerts_sem_chamada.sql` (criado na E008)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] 3 execuções seguidas do job constam com status `succeeded`.
  - [ ] `select helpers.notification_source_type_valido('slo_alert')` devolve `true`.
  - [ ] Nenhum aviso duplicado para a mesma janela.
  - [ ] `information_schema.columns` mostra `call_session_id` com `is_nullable = YES`.
  - [ ] `bun run type-check` termina com código 0 com os tipos novos.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Em produção: Workflow `Aplicar migration (manual)` com o arquivo desta migration e releitura do banco `cfmlmcdyjuotqobjapng`.
  - [ ] Inventário atualizado: FP-020 → resolvido (E033)
  - [ ] Inventário atualizado: FP-112 → parcial, fecha na E034
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Rodar a volta escrita na preparação: `cron.unschedule` do job e função anterior. Voltar NOT NULL após confirmar zero linhas nulas.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E034 · Gravar alertas de fila e metas sem chamada falsa e consertar o botão

- **Rastreio:** FP-112 (evidência na matriz)
- **Onda / ordem:** Onda 1 · depois de E033 · paralelizável com E031, E032, E035, E036, E037
- **Objetivo de negócio:** Hora sem chamada não gera "crítico" e o botão de metas executa a verificação certa.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** `check-queue-metrics` roda a cada 5 minutos e troca nível de serviço ausente por 0, que cai em "crítico". Antes saía cedo por não haver chamada; com as antigas importadas, hora vazia pode gerar um alerta crítico a cada 30 minutos (⚠ confirmar em `call_alerts`). O botão de metas chama `check-alerts` e recebe 400; o certo é `check-goals`.
- **Escopo, fazer:**
  1. Nas duas edges, gravar `call_session_id` nulo, remover a busca da última chamada e a chamada "system", e ignorar `origem_sistema = 'bitrix'`.
  2. Pular a regra de nível de serviço quando não houve chamada na janela.
  3. No `SystemMaintenancePanel.tsx`, chamar `check-goals`; cobrir os 3 casos em teste.
- **Escopo, NÃO fazer:** Não agendar `check-goals` aqui (isso é da E084), não mudar limiares nem apagar os alertas falsos já gravados.
- **Arquivos/objetos esperados:** `supabase/functions/check-goals/handler.ts`; `supabase/functions/check-queue-metrics/index.ts`; `src/components/settings/SystemMaintenancePanel.tsx`; `supabase/functions/check-goals/__tests__/alerta_test.ts` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Teste Deno sem chamadas na janela devolve zero alertas.
  - [ ] `grep -n "status: .system" supabase/functions/check-goals/handler.ts` não devolve linha.
  - [ ] Teste do painel confirma `invoke("check-goals")`.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: Log do `deploy-edge.yml` lista as duas edges, o botão responde 200 e 1 hora sem chamada não cria linha em `call_alerts`.
  - [ ] Inventário atualizado: FP-112 → resolvido (E034)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit; as edges anteriores são republicadas.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E035 · Tirar da página inicial os depoimentos fictícios e os números sem medição

- **Rastreio:** OBS-PUB-04, ET-280 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E032, E033, E034, E036, E037
- **Objetivo de negócio:** Evita anunciar ao público clientes e resultados que não existem.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Landing.tsx:94-96 anuncia uptime 99,95%, primeira chamada em < 60 min e suporte < 45 s. As linhas 100-114 trazem três depoimentos fictícios (docs/estado/paginas-parte2.md:65) e a 319 diz que clientes dobraram produtividade. Pricing.tsx:87 promete SLA de suporte de 45 segundos. A página /status publica 99,9%.
- **Escopo, fazer:**
  1. Apagar a lista testimonials e a seção "Quem opera com a gente" (Landing.tsx, por volta de 315-340).
  2. Remover da lista stats uptime, tempo de setup e suporte; manter só o que se conta no código, como número de módulos.
  3. Tirar "45 segundos" de Landing.tsx:137 e Pricing.tsx:87 e os "60 minutos" de Landing.tsx:125,149,167,291.
  4. Criar teste que renderiza Landing e Pricing e falha se esses textos voltarem.
- **Escopo, NÃO fazer:** Não inventar depoimento nem número substituto; não mexer em preço.
- **Arquivos/objetos esperados:** `src/pages/marketing/Landing.tsx`; `src/pages/marketing/Pricing.tsx`; `src/pages/marketing/__tests__/promessas.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `grep -cE "99,95%|45 s|45 segundos|60 min|testimonials" src/pages/marketing/Landing.tsx` → 0
  - [ ] `npx vitest run src/pages/marketing` → 0 falhas, incluindo promessas.test.tsx
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: hello-v3.vercel.app/landing não mostra "Ricardo M." nem "99,95%"
  - [ ] Inventário atualizado: OBS-PUB-04 → resolvido (E035)
  - [ ] Inventário atualizado: ET-280 → parcial, fecha na E045
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert da PR; nenhum dado muda.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E036 · Tirar do discador e do softphone os canais que não fazem ligação

- **Rastreio:** FP-009, FP-048 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E033, E034, E035, E037, E038
- **Objetivo de negócio:** O atendente só vê canal que liga de verdade: somem o WhatsApp de voz e o agente de IA que sempre falham.
- **Tipo:** código-front + limpeza · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D14 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** 
  - PhoneDialer.tsx:31-35 oferece SIP, WebRTC e WhatsApp como canais clicáveis. Em :178-184, marca 'ringing' e mostra 'Chamada iniciada' em qualquer canal, mas só o SIP disca. A edge wavoip-call responde 501. Ao desligar, sobra uma linha 'missed' falsa. Em /calls esses canais já vêm com enabled:false.
  - src/lib/elevenlabs-stub.ts sempre devolve erro, e UnifiedSoftphone.tsx:113-160 depende dele. DialpadTab.tsx anuncia 'Chamada com Agente IA'. A edge elevenlabs-conversation-token só tem esse consumidor e ocupa uma das 100 vagas de função.
- **Escopo, fazer:**
  1. Fazer PhoneDialer usar a mesma lista de canais com `enabled` que /calls usa, mostrando só o que está ligado.
  2. Em startCall, recusar canal sem motor com aviso claro, antes de criar a sessão.
  3. Testar que o canal desligado não chama `initiateCall`.
  4. Remover o ramo `webrtc` de UnifiedSoftphone e o cartão do DialpadTab.
  5. Apagar elevenlabs-stub.ts, a pasta da edge, o bloco dela em supabase/config.toml:125 e o teste de esquema dela em _shared.
  6. Manter o valor 'webrtc' no tipo de canal, só para ler histórico antigo.
- **Escopo, NÃO fazer:** Não apagar a edge wavoip-call: ela já responde de forma honesta. Não mexer nas outras funções de voz nem apagar a função já publicada sem o dono.
- **Arquivos/objetos esperados:** `src/pages/PhoneDialer.tsx`; `src/pages/__tests__/PhoneDialer.canais.test.tsx` (novo); `src/lib/elevenlabs-stub.ts`; `src/components/calls/UnifiedSoftphone.tsx`; `src/components/calls/softphone/DialpadTab.tsx`; `supabase/functions/elevenlabs-conversation-token/index.ts`; `supabase/functions/elevenlabs-conversation-token/handler.ts`; `supabase/config.toml`; `supabase/functions/_shared/numeric-body-schemas_test.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `npx vitest run src/pages/__tests__/PhoneDialer.canais.test.tsx` → passa: canal desligado não cria sessão.
  - [ ] `npx vitest run src/pages/__tests__/PhoneDialer.compliance.test.tsx` → 0 falhas.
  - [ ] `grep -rnE 'elevenlabs-stub|elevenlabs-conversation-token' src supabase/functions` → 0 linhas.
  - [ ] `bun run type-check` → 0 erros.
  - [ ] `npx vitest run src/components/calls` → 0 falhas.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: O discador na tela inicial mostra só o canal SIP.
  - [ ] Em produção: /calls não mostra a opção de chamada com agente de IA.
  - [ ] Inventário atualizado: FP-009, FP-048 → resolvido (E036)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main; a Vercel republica a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E037 · Permitir que o widget de chat abra dentro do site do cliente

- **Rastreio:** FP-050 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E034, E035, E036, E038, E039
- **Objetivo de negócio:** O código que a tela manda colar no site passa a funcionar para o visitante.
- **Tipo:** infra · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** D07 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** ChatWidgetSettings entrega um iframe para /chat-widget (embed.ts:8-16), mas vercel.json aplica a todas as rotas X-Frame-Options DENY (linha 33) e frame-ancestors 'none' (linha 62): o navegador bloqueia em qualquer site. O guard check-csp.mjs junta os cabeçalhos num só mapa e exige 'none'.
- **Escopo, fazer:**
  1. Em vercel.json, tirar /chat-widget da regra geral e criar regra própria: sem X-Frame-Options e com frame-ancestors só dos sites decididos.
  2. Ajustar check-csp.mjs para exigir 'none' na regra geral e lista explícita, sem '*', na regra do widget.
  3. Se os sites não forem definidos, esconder o cartão do widget em Configurações nesta mesma PR.
- **Escopo, NÃO fazer:** Não afrouxar cabeçalho de nenhuma outra rota nem usar frame-ancestors *.
- **Arquivos/objetos esperados:** `vercel.json`; `scripts/ci/check-csp.mjs`; `src/components/settings/ChatWidgetSettings.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] node scripts/ci/check-csp.mjs → 'check-csp OK'
  - [ ] curl -sI https://hello-v3.vercel.app/chat-widget | grep -ci x-frame-options → 0
  - [ ] curl -sI https://hello-v3.vercel.app/inbox | grep -i x-frame-options → DENY
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Num dos sites autorizados, o iframe mostra a conversa; fora da lista, o navegador bloqueia.
  - [ ] Inventário atualizado: FP-050 → parcial, fecha na E086
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit de vercel.json; a Vercel republica a regra antiga.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E038 · Corrigir a tela de redação PCI para dizer que só o texto é marcado

- **Rastreio:** FP-113 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E035, E036, E037, E039, E040
- **Objetivo de negócio:** Ninguém confia que a gravação foi limpa quando ela não foi.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D13 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** VoiceSecurity.tsx:48 chama a aba de Redação PCI e :178 de Redação de Informações Sensíveis; a página promete redação de informações sensíveis (:40). A função redact-sensitive-audio/handler.ts:9-13 declara que não altera o áudio, só registra trechos da transcrição em redaction_log.
- **Escopo, fazer:**
  1. Trocar os títulos para Dados sensíveis na transcrição e acrescentar o aviso: o áudio da gravação não é alterado
  2. Trocar o botão Redatar por Marcar trechos e o texto de RedactionLogCard.tsx:60 no mesmo sentido
  3. Atualizar os testes que buscam os textos antigos
- **Escopo, NÃO fazer:** Não mudar a função nem o registro em redaction_log.
- **Arquivos/objetos esperados:** `src/pages/VoiceSecurity.tsx`; `src/components/voice-security/RedactionLogCard.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] grep -rn "Redação PCI" src → 0
  - [ ] npx vitest run nos testes de voice-security → 0 failed
  - [ ] npx eslint src/pages/VoiceSecurity.tsx → 0 erros
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: /voice-security mostra o aviso de que o áudio não é alterado
  - [ ] Inventário atualizado: FP-113 → resolvido (E038)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E039 · Medir a meta do agente no período combinado e dizer qual é

- **Rastreio:** FP-090 (evidência na matriz)
- **Onda / ordem:** Onda 1 · depois de E026 · paralelizável com E036, E037, E038, E040, E041
- **Objetivo de negócio:** Meta e realizado falam do mesmo intervalo, escrito na tela.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D17 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** `agent_goals` não guarda período. O cartão compara a meta com todas as chamadas do Hello já feitas e a leitura para em 1000 linhas; com o tempo toda meta fica batida. As #948 e #981 consertaram a carga e tiraram as ligações antigas, sem tratar período. A nota A-285 prometia "do período".
- **Escopo, fazer:**
  1. Filtrar chamadas e resumos pelo período decidido (padrão: mês corrente, fuso America/Sao_Paulo), mantendo o filtro `origem_sistema` da #981.
  2. Escrever o período no cartão e nos rótulos do `GoalsConfigDialog.tsx` ("chamadas por mês").
  3. Ler por páginas acima de 1000 linhas e aplicar o mesmo período no comparativo do `/executive`.
- **Escopo, NÃO fazer:** Não criar coluna de período sem a decisão pedir mais de um.
- **Arquivos/objetos esperados:** `src/components/gamification/AgentGoalsProgress.tsx`; `src/components/ranking/GoalsConfigDialog.tsx`; `src/hooks/useExecutiveDashboard.ts`; `src/components/gamification/__tests__/AgentGoalsProgress.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Teste: chamada do mês anterior não conta no realizado.
  - [ ] Teste encontra o rótulo do período no cartão e no diálogo.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: O cartão de metas em produção mostra o período escrito.
  - [ ] Inventário atualizado: FP-090 → resolvido (E039)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit da PR; só front.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
