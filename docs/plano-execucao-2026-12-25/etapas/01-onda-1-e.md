# Onda 1: Verdade na tela e para o cliente

Objetivo: a tela, o site e os alertas deixam de afirmar o que não aconteceu. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E040 · Mostrar "sem amostra" e nome honesto nos quadros de qualidade VoIP

- **Rastreio:** OBS-LED2-02, OBS-LED2-03 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E037, E038, E039, E041, E042
- **Objetivo de negócio:** Quadro sem medida não aparece como ruim, e o percentual não sugere causa que ninguém mediu.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D34 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** 
  - Sem amostra, os quadros executivos de qualidade mostram MOS 0.00 "Pobre", jitter 0 e failover 0.0%. "Troncos Ativos" e "Canais SIP em uso" usam o número de linhas históricas, não o de troncos ou canais em uso.
  - A nota A-390 registra que as ações contadas não alteram configuração alguma. O cartão mostra "Efetividade" comparando o MOS antes e depois de 2 horas, então mede coincidência.
- **Escopo, fazer:**
  1. Devolver nulo nas médias quando não há linha e mostrar "Sem amostra".
  2. Contar troncos distintos ativos; trocar "Canais em uso" pela contagem de chamadas ativas ou renomear para "Registros".
  3. Cobrir vazio e cheio em teste de componente.
  4. Trocar o rótulo conforme a decisão (padrão: "MOS melhorou após registro") e explicar a janela de 2 horas.
  5. Retirar a cor de aprovado ou reprovado desse número.
  6. Cobrir em teste o rótulo novo e o caso sem amostra.
- **Escopo, NÃO fazer:** Não recalcular MOS nem mudar coleta de métricas. Não mudar o cálculo da edge nem apagar histórico.
- **Arquivos/objetos esperados:** `src/components/executive/QualityTrunkDashboard.tsx`; `src/components/executive/RealtimeQualityDashboard.tsx`; `src/components/executive/__tests__/QualityTrunkDashboard.test.tsx` (novo); `src/components/network/RecommendationInsightsCard.tsx`; `src/components/network/__tests__/RecommendationInsightsCard.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Teste sem linhas encontra "Sem amostra" e não encontra "Pobre".
  - [ ] Teste com 3 linhas do mesmo tronco mostra 1 tronco ativo.
  - [ ] Teste encontra o rótulo novo e não encontra "Efetividade".
  - [ ] Teste sem amostra encontra "Sem amostras suficientes ainda".
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Em produção, os quadros de qualidade sem dado mostram "Sem amostra".
  - [ ] Em produção: O cartão em produção mostra o rótulo novo.
  - [ ] Inventário atualizado: OBS-LED2-02, OBS-LED2-03 → resolvido (E040)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit da PR; só front.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E041 · Tirar a verificação de voz da chamada e marcá-la como experimental

- **Rastreio:** ET-155, FP-171 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E039, E040, E042, E043, E044
- **Objetivo de negócio:** Ninguém acusa fraude nem confia num veredito sobre o cliente feito com a voz do atendente.
- **Tipo:** código-front + edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D11, D10 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** 
  - O botão na barra da chamada capta o microfone local e compara com a voz cadastrada do próprio usuário logado, e ainda grava sinal de fraude de "voz divergente". Não há decisão registrada sobre base legal para biometria do cliente e nenhuma voz foi cadastrada.
  - O ADR 014 descreve o perfil como 64 números estatísticos de frequência e diz que a precisão é limitada. verify-voice/handler.ts:69-86 grava fraud_signals com severidade medium ou high quando a semelhança fica abaixo de 85%. ActiveCallBar.tsx:65 oferece a verificação na chamada. voice_prints tem 0 linhas.
- **Escopo, fazer:**
  1. Remover o botão e o uso de `useLiveVoiceVerification` da `ActiveCallBar.tsx`.
  2. Deixar em `/voice-security` só o cadastro e teste da própria voz, com texto que diga isso.
  3. Remover o hook se ficar sem uso e registrar a decisão no ADR 014.
  4. Em verify-voice, parar de inserir em fraud_signals e devolver experimental: true
  5. Mostrar o selo Experimental em VoiceSecurity.tsx
  6. Pedir aceite da pessoa antes de cadastrar a voz, explicando para que serve
  7. Registrar a mudança no ADR 014
- **Escopo, NÃO fazer:** Não apagar tabelas nem a edge `verify-voice`; não criar captura do áudio do cliente. Não usar a voz para liberar ou negar acesso; não apagar sinais já gravados.
- **Arquivos/objetos esperados:** `src/components/calls/ActiveCallBar.tsx`; `src/hooks/useVoiceBiometrics.ts`; `src/pages/VoiceSecurity.tsx`; `docs/adr/014-voice-biometrics-fraud.md`; `supabase/functions/verify-voice/__tests__/sinal-de-fraude.test.ts` (novo); `supabase/functions/verify-voice/handler.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `grep -rn "useLiveVoiceVerification" src/components/calls` não devolve linha.
  - [ ] Teste da `ActiveCallBar` não encontra controle de verificação de voz.
  - [ ] ADR 014 traz data e a escolha feita.
  - [ ] deno test -A supabase/functions/verify-voice/ → caso de divergência não chama insert em fraud_signals
  - [ ] grep -c "Experimental" src/pages/VoiceSecurity.tsx → 1 ou mais
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: Durante uma chamada em produção, a barra não oferece verificação de voz.
  - [ ] Em produção: /voice-security mostra Experimental e o cadastro só começa após o aceite
  - [ ] Inventário atualizado: ET-155, FP-171 → resolvido (E041)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit da PR; só front e documento. git revert e republicar verify-voice.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E042 · Ligar o envio de feedback e tirar as chaves de aviso que não fazem nada

- **Rastreio:** FP-061 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E039, E040, E041, E043, E044
- **Objetivo de negócio:** Todo controle de Configurações tem efeito real.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D23 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** As 4 chaves de aviso gravam `user_preferences.notify_*`, que nenhum outro código lê; o que vale está em `/notifications`, na tabela `notification_preferences`. O cartão "Enviar Feedback" não tem ação e `betaProgram` é estado sem tela.
- **Escopo, fazer:**
  1. Trocar as 4 chaves por um atalho para `/notifications`, ou apontá-las para `notification_preferences`.
  2. Dar ação ao "Enviar Feedback" conforme a decisão, com aviso de sucesso só após resposta real.
  3. Remover o estado `betaProgram` da tela.
- **Escopo, NÃO fazer:** Não apagar colunas de `user_preferences` nesta etapa.
- **Arquivos/objetos esperados:** `src/pages/Settings.tsx`; `src/hooks/useNotificationPreferences.ts`; `src/components/notification-center/PreferencesPanel.tsx`; `src/pages/__tests__/Settings.duploClique.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `grep -n "notify_incoming_calls\|betaProgram" src/pages/Settings.tsx` não devolve linha.
  - [ ] Teste clica em "Enviar Feedback" e confirma o envio ou a mensagem de erro.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Um feedback de teste enviado em produção chega ao destino decidido.
  - [ ] Inventário atualizado: FP-061 → resolvido (E042)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit da PR; só front.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E043 · Alinhar as páginas públicas ao que existe em WhatsApp, IA, integrações e telefonia

- **Rastreio:** OBS-PUB-03, ET-280, OBS-PUB-02, OBS-3CX-01 (evidência na matriz)
- **Onda / ordem:** Onda 1 · depois de E035 · paralelizável com E038, E039, E040, E041, E042
- **Objetivo de negócio:** O site deixa de vender canal, integração e recurso de telefonia que o sistema ainda não entrega.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D05 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** 
  - Marketplace.tsx:40-47 marca WhatsApp como Roadmap ("nenhum provedor conectado"), mas Pricing.tsx:32,65, Landing.tsx:39-43,149,167 e VsThreeCPlus.tsx:25 vendem como incluído. Landing.tsx:32 anuncia spy, sussurro e barge-in (FP-007), :53 áudio de espera por fila (FP-051) e :133 API para HubSpot, RD e Pipedrive (sem código em src/ ou functions).
  - Marketplace.tsx:81-87 anuncia "Google Gemini ... via Lovable AI Gateway"; o chat usa DeepSeek (_shared/ai-gateway.ts:6-9). O cartão ElevenLabs (:73-79) diz Beta com transcrição e sentimento, mas src/lib/elevenlabs-stub.ts:19-28 nunca conecta. A linha 162 promete que 80% dos pedidos entram no roadmap em 30 dias.
  - VsThreeCPlus.tsx:21 e Landing.tsx:53 vendem 'Áudio de espera personalizado por fila'. Landing.tsx:32 promete 3 modos de escuta, e a página cita transferência assistida. O comparativo 3CX (§5) registra que música, escuta com áudio e consulta antes de transferir ainda não existem.
- **Escopo, fazer:**
  1. Trocar WhatsApp por "em breve" nas três páginas, com o mesmo texto do Marketplace.
  2. Tirar de Landing.tsx:32, :53 e :133 escuta, áudio por fila e as três integrações, ou marcar "em breve".
  3. Passar as células da tabela de planos e do comparativo desses recursos de "sim" para "em breve".
  4. Incluir os casos no teste de promessas.
  5. Trocar o cartão gemini por "IA de conversa" com DeepSeek para texto, sem citar a Lovable.
  6. Passar ElevenLabs para status roadmap e descrever só o que existe.
  7. Trocar a frase dos 80% por um convite de contato sem prazo.
  8. Cobrir os três textos em teste.
  9. Trocar as frases pelo que funciona: áudio tocado manualmente na chamada, sussurro por texto e transferência direta.
  10. Pôr escuta com áudio e música por fila como 'em preparação', sem data.
  11. Conferir as mesmas frases nas outras páginas de src/pages/marketing/.
- **Escopo, NÃO fazer:** Não apagar telas do sistema; quando FP-007 ou FP-051 forem entregues, o texto volta na PR deles. Não trocar o provedor de IA nem mexer em elevenlabs-stub.ts nesta PR. 
- **Arquivos/objetos esperados:** `src/pages/marketing/Pricing.tsx`; `src/pages/marketing/Landing.tsx`; `src/pages/marketing/VsThreeCPlus.tsx`; `src/pages/marketing/__tests__/promessas.test.tsx` (criado na E035); `src/pages/Marketplace.tsx`; `src/pages/__tests__/Marketplace.promessas.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `grep -nE "HubSpot|Pipedrive" src/pages/marketing/Landing.tsx` → vazio
  - [ ] `npx vitest run src/pages/marketing` → 0 falhas, com um caso exigindo "em breve" ao lado de WhatsApp em /pricing
  - [ ] `grep -nE "Gemini|Lovable|80%" src/pages/Marketplace.tsx` → vazio
  - [ ] `npx vitest run src/pages/__tests__/Marketplace.promessas.test.tsx` → 0 falhas
  - [ ] `grep -rnE 'espera personalizado por fila|3 modos de escuta|Transferência assistida' src/pages/marketing` → 0 linhas.
  - [ ] `bun run type-check` → 0 erros.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: /pricing mostra WhatsApp como "em breve", igual a /marketplace
  - [ ] Em produção: /marketplace não mostra "Lovable" e ElevenLabs aparece como Roadmap
  - [ ] Em produção: A página de comparação publicada não afirma música de espera por fila.
  - [ ] Inventário atualizado: OBS-PUB-03, OBS-PUB-02, OBS-3CX-01 → resolvido (E043)
  - [ ] Inventário atualizado: ET-280 → parcial, fecha na E045
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert da PR. Reverter o commit na main; a Vercel republica a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E044 · Guardar a fonte de cada linha do comparativo com a 3C Plus e tirar o que não tem prova

- **Rastreio:** OBS-PUB-01, OBS-PUB-06, ET-280 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E039, E040, E041, E042, E045
- **Objetivo de negócio:** Reduz o risco de contestação por afirmar em público o que um concorrente não tem.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D05 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** VsThreeCPlus.tsx:16-61 diz recurso a recurso o que a 3C Plus não oferece e soma "recursos exclusivos" (:71, :92). A única fonte é a frase da linha 146 (site 3cplusnow.com, novembro/2026), sem link por linha. A linha 55 ainda vende "Auto-remediation de trunks", que a decisão D-02 já trocou nas outras páginas.
- **Escopo, fazer:**
  1. Criar docs/qa/comparativo-3cplus-fontes.md com recurso, URL pública, data da consulta e o que ela diz.
  2. Linha sem fonte: trocar o X do concorrente por "não informado".
  3. Trocar a linha 55 por "Remediação de tronco sugerida na tela" e remover o contador de exclusivos.
- **Escopo, NÃO fazer:** Não afirmar ausência no concorrente por falta de informação; não copiar texto ou logotipo deles.
- **Arquivos/objetos esperados:** `src/pages/marketing/VsThreeCPlus.tsx`; `docs/qa/comparativo-3cplus-fontes.md` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] cada linha com competitor false em VsThreeCPlus.tsx tem URL e data no documento de fontes → contagem igual
  - [ ] `grep -nE "Auto-remediation|recursos exclusivos" src/pages/marketing/VsThreeCPlus.tsx` → vazio
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: /vs/3cplus sem o selo de "recursos exclusivos"
  - [ ] Inventário atualizado: OBS-PUB-01, OBS-PUB-06 → resolvido (E044)
  - [ ] Inventário atualizado: ET-280 → parcial, fecha na E045
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E045 · Fazer o botão Agendar demo levar a um contato que alguém responde

- **Rastreio:** OBS-PUB-05, ET-280 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E039, E040, E041, E042, E044
- **Objetivo de negócio:** Quem pede demonstração deixa de cair em uma página sem saída.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D18 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** Os botões "Agendar demo" de MarketingLayout.tsx, Pricing e Landing levam a /landing#demo (Landing.tsx:360-380), que só tem links para /register e /pricing. O passo 1 da página promete formulário e retorno em 24 h úteis (Landing.tsx, seção Implantação). Não há formulário, telefone ou e-mail.
- **Escopo, fazer:**
  1. Aplicar o canal escolhido na decisão (WhatsApp comercial, e-mail ou formulário) na seção #demo.
  2. Ajustar o texto "Agende sua demo pelo formulário. Retorno em até 24h úteis" ao canal real.
  3. Teste: clicar em Agendar demo leva ao destino escolhido.
- **Escopo, NÃO fazer:** Não criar tabela nova nem gravar dado de visitante sem a decisão.
- **Arquivos/objetos esperados:** `src/pages/marketing/Landing.tsx`; `src/pages/marketing/MarketingLayout.tsx`; `src/pages/marketing/__tests__/demo.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `npx vitest run src/pages/marketing/__tests__/demo.test.tsx` → passa e confere o href do canal
  - [ ] `grep -n "pelo formulário" src/pages/marketing/Landing.tsx` → vazio, salvo se a decisão for formulário
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: No celular, Agendar demo abre o canal escolhido
  - [ ] Inventário atualizado: OBS-PUB-05, ET-280 → resolvido (E045)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E046 · Verificar a onda 1 em produção: telas, site público, painéis e alertas

- **Rastreio:** IDs fechados na onda 1 (44, ver matriz)
- **Onda / ordem:** Onda 1 · depois de E006 a E045 · fecha a onda, não corre em paralelo
- **Objetivo de negócio:** provar que a tela, o site e os alertas deixam de afirmar o que não aconteceu.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A onda 1 vai da E006 à E045. "Mergeado" não prova que está no ar: a medição de 30/12 achou migrations mergeadas e ausentes em produção.
- **Escopo, fazer:**
  1. Conferir no CSV se todas as etapas da onda estão concluídas ou bloqueadas com motivo.
  2. Executar, só com leitura e contas de teste, cada item do checklist abaixo e colar a saída.
  3. Se um falhar, reabrir a etapa que o entregou, com a saída; não corrigir aqui.
- **Escopo, NÃO fazer:** não corrigir código nem banco nesta etapa.
- **Arquivos/objetos esperados:** `plano_200_etapas.csv`; `docs/qa/05-PROGRESSO.md`
- **Checklist de conclusão:**
  - [ ] As frases retiradas não voltaram: `grep -rnE "Pesquisa enviada|Fax enviado|Você entrou na chamada|99,95%" src --include=*.tsx` → 0 fora de testes
  - [ ] GET https://hello-v3.vercel.app/landing e /pricing → 200, sem "99,95%" e sem depoimento no HTML renderizado
  - [ ] /status aberta sem login → mostra o histórico, sem erro 401 no console
  - [ ] `select get_queue_stats()` em dia sem chamada → `serviceLevelPercent` nulo
  - [ ] `select count(*) from call_alerts where created_at > <data da aplicação>` → 0 alerta de nível de serviço em hora sem chamada
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
- **Evidência a anexar no fechamento:** saída de cada comando, consulta ou requisição.
- **Rollback:** nada muda em produção.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
