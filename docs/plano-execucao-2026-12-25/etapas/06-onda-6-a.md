# Onda 6: Telefonia real de ponta a ponta

Objetivo: uma ligação sai, entra, grava, transfere e aparece certa nos painéis. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E144 · Usar o microfone escolhido e avisar quando a ligação pode ficar muda

- **Rastreio:** ET-077, OBS-TEL-02 (evidência na matriz)
- **Onda / ordem:** Onda 6 · sem dependência direta · paralelizável com E145, E146, E147, E148, E150
- **Objetivo de negócio:** O cliente ouve o fone certo, e o suporte descobre em segundos por que uma ligação ficou sem som.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - As chamadas SIP pedem `mediaConstraints: { audio: true }` (useSipCall.ts:317 e :366). As preferências de microfone e de filtro ficam em src/lib/audio/preferredDevices.ts e não são usadas ali.
  - turn-credentials devolve lista vazia quando `TURN_URL` e `TURN_SHARED_SECRET` não existem. src/lib/webrtc-config.ts segue sem retransmissão e só escreve no console. Em rede corporativa fechada, a chamada conecta e fica muda, sem aviso.
- **Escopo, fazer:**
  1. Trocar `audio: true` pelas restrições de `withAudioCapturePreferences` na saída e na recebida.
  2. Se o microfone salvo não existir mais, usar o padrão e avisar.
  3. Testar que as restrições enviadas ao JsSIP levam o dispositivo salvo.
  4. Expor em webrtc-config se há retransmissão disponível.
  5. Mostrar essa linha em /network-diagnostics: disponível, ausente ou falhou.
  6. Em chamada ativa sem áudio recebido por 8 s, avisar 'sem áudio: a rede pode estar bloqueando' com link ao diagnóstico.
- **Escopo, NÃO fazer:** Não pedir permissão de microfone ao abrir a página. Não bloquear a chamada por falta de retransmissão.
- **Arquivos/objetos esperados:** `src/hooks/useSipCall.ts`; `src/lib/audio/preferredDevices.ts`; `src/hooks/__tests__/useSipCall.coverage.test.tsx`; `src/lib/webrtc-config.ts`; `src/pages/NetworkDiagnostics.tsx`; `src/lib/__tests__/webrtc-config.test.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `grep -n 'audio: true' src/hooks/useSipCall.ts` → 0 linhas.
  - [ ] `npx vitest run src/hooks/__tests__/useSipCall.coverage.test.tsx` → passa, com microfone salvo e com microfone ausente.
  - [ ] `npx vitest run src/lib/__tests__/webrtc-config.test.ts` → passa, com lista vazia sinalizada como 'ausente'.
  - [ ] Teste de render do diagnóstico com lista vazia → texto 'ausente' visível.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Trocar o microfone nas configurações muda o dispositivo usado na ligação seguinte.
  - [ ] Em produção: O diagnóstico de rede mostra a situação da retransmissão de áudio.
  - [ ] Inventário atualizado: ET-077, OBS-TEL-02 → resolvido (E144)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main; a Vercel republica a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E145 · Mostrar atendente, tronco e título certos nas telas de qualidade de voz

- **Rastreio:** FP-075, FP-073 (evidência na matriz)
- **Onda / ordem:** Onda 6 · depois de E111 · paralelizável com E144, E146, E147, E148, E149
- **Objetivo de negócio:** O gestor sabe se a ligação ruim vem de uma pessoa ou de uma linha.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - pages/admin/VoiceQuality.tsx:50 devolve `trunk_name: null` fixo. O tronco pode vir de voip_trunk_usage_metrics por `call_session_id`; só admin lê `voip_trunks`. O nome do atendente já não é problema: desde a #978 o banco o preenche em call_quality_metrics pelo código, mesmo com a tela enviando nulo.
  - PredictiveDialer.tsx:28 e admin/VoiceQuality.tsx:22 escrevem `document.title` direto. As outras telas usam o hook `usePageTitle` (src/hooks/usePageTitle.ts), que aplica o padrão e restaura o título. O menu das duas telas já está certo.
- **Escopo, fazer:**
  1. Incluir `call_session_id` na consulta e buscar o tronco pelo uso registrado da sessão.
  2. Para supervisor, que não lê `voip_trunks`, mostrar "restrito a admin".
  3. Cobrir tronco presente, ausente e restrito em teste da tela.
  4. Trocar o `document.title` das duas telas por `usePageTitle`.
  5. Usar o mesmo nome que aparece no menu lateral (AppSidebar.tsx:121 e :126).
- **Escopo, NÃO fazer:** Não abrir a leitura de voip_trunks a outros papéis. Não mudar rotas nem permissões.
- **Arquivos/objetos esperados:** `src/pages/admin/VoiceQuality.tsx`; `src/pages/admin/__tests__/VoiceQuality.tronco.test.tsx` (novo); `src/pages/PredictiveDialer.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `grep -n 'trunk_name: null' src/pages/admin/VoiceQuality.tsx` → 0 linhas.
  - [ ] `npx vitest run src/pages/admin/__tests__/VoiceQuality.tronco.test.tsx` → 0 falhas, com os 3 casos.
  - [ ] `grep -n 'document.title' src/pages/PredictiveDialer.tsx src/pages/admin/VoiceQuality.tsx` → 0 linhas.
  - [ ] `bun run type-check` → 0 erros.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Depois de uma ligação, a tela de qualidade mostra o nome do tronco para o admin.
  - [ ] Em produção: A aba do navegador mostra o mesmo nome do menu nas duas telas.
  - [ ] Inventário atualizado: FP-075, FP-073 → resolvido (E145)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main; a Vercel republica a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E146 · Provar a IA pós-chamada com a primeira ligação nova do Hello gravada

- **Rastreio:** FP-088, FP-149 (evidência na matriz)
- **Onda / ordem:** Onda 6 · sem dependência direta · paralelizável com E144, E145, E147, E148, E149
- **Objetivo de negócio:** Saber se transcrição, momentos, nota automática e sentimento gravam de fato.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Há 43.268 ligações antigas no banco, mas elas não passam pela transcrição automática nem servem de prova. Ligação nova com áudio é transcrita por tarefa a cada 5 minutos, até US$ 15 por mês (#964, #972), e já casa trackers. Momentos só disparam no fim da chamada com texto ao vivo (`useCallSession.ts:181`).
- **Escopo, fazer:**
  1. Escolher 1 ligação do Hello gravada (`origem_sistema is distinct from 'bitrix'`) e anotar só o identificador.
  2. Conferir por leitura que `call_scorecards_valida_transicao` em produção já aceita rascunho no INSERT (#960; ⚠ aplicação não comprovada).
  3. Ler as linhas geradas em transcrição, momentos, scorecard, trackers e sentimento.
  4. Se faltar alguma, abrir correção com o registro da edge; se todas existirem, fechar FP-088 e FP-149.
- **Escopo, NÃO fazer:** Não criar chamada falsa nem inserir linha à mão; não copiar transcrição para o documento.
- **Arquivos/objetos esperados:** `supabase/functions/transcribe-recording/index.ts`; `supabase/functions/transcribe-recording/transcrever.ts`; `src/hooks/useCallSession.ts`; `src/components/ai/live-call/useLiveInsights.ts`; `ESTADO_ATUAL.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `ESTADO_ATUAL.md` traz contagem de linhas por tabela para a chamada escolhida.
  - [ ] FP-088 e FP-149 constam como fechados ou com ID de correção.
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
  - [ ] Inventário atualizado: FP-088, FP-149 → resolvido (E146)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** Reverter o commit do documento.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E147 · Preparar o campo do endereço por onde o navegador chega ao telefone

- **Rastreio:** OBS-TEL-01 (evidência na matriz)
- **Onda / ordem:** Onda 6 · sem dependência direta · paralelizável com E144, E145, E146
- **Objetivo de negócio:** O sistema poderá usar o endereço da ponte ou da central, sem mudar código a cada troca.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** D01 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** useSipCall.ts:188 monta sempre `wss://<servidor>:8089/ws`, porta que a FaleFacilVoip não abre (docs/agentes/telefonia-voip.md §6). Desde a #987 (29/12) a senha do tronco não vai ao navegador, então a conexão terá de passar por uma ponte ou central com endereço próprio. `voip_trunks` não tem onde guardar esse endereço.
- **Escopo, fazer:**
  1. Escrever a migration que cria `voip_trunks.ws_url`, texto opcional, com regra que só aceita `wss://`.
  2. Escrever a reversão e o teste SQL da regra.
  3. Documentar o campo em docs/agentes/telefonia-voip.md.
- **Escopo, NÃO fazer:** Não aplicar em produção nesta etapa: a PR fica aberta até a aprovação.
- **Arquivos/objetos esperados:** `supabase/migrations/*_voip_trunks_ws_url.sql` (novo); `supabase/tests/voip_trunks_ws_url_rls_test.sql` (novo); `docs/agentes/telefonia-voip.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Teste SQL → `ws://x` é recusado, `wss://x:8089/ws` é aceito e nulo é aceito.
  - [ ] Reversão rodada no banco de teste → a coluna deixa de existir, sem erro.
  - [ ] PR aberta com CI verde e SQL de volta; aprovação humana registrada (quem e quando) antes do merge
  - [ ] PR mergeada; nada aplicado em produção nesta etapa
  - [ ] Inventário atualizado: OBS-TEL-01 → parcial, fecha na E150
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** Fechar a PR; nada foi aplicado.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E148 · Aplicar o campo do endereço de conexão do tronco

- **Rastreio:** OBS-TEL-01 (evidência na matriz)
- **Onda / ordem:** Onda 6 · depois de E147 · paralelizável com E144, E145, E146
- **Objetivo de negócio:** O banco fica pronto para receber o endereço real de conexão.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** D01 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** A migration vem da etapa E147 e só acrescenta uma coluna opcional, sem mexer nas linhas existentes. Enquanto o campo estiver vazio, o softphone segue com o endereço montado em useSipCall.ts:188.
- **Escopo, fazer:**
  1. Com aprovação, fazer o merge e rodar o workflow `Aplicar migration (manual)`.
  2. Conferir a coluna em produção com SELECT em information_schema.
  3. Atualizar os tipos gerados do banco no repositório.
- **Escopo, NÃO fazer:** Não preencher o endereço ainda.
- **Arquivos/objetos esperados:** `src/integrations/supabase/types.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] `information_schema.columns` de `voip_trunks` com `ws_url` → 1 linha, `is_nullable = YES`.
  - [ ] `grep -c ws_url src/integrations/supabase/types.ts` → maior que 0.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Em produção: A tela de linhas VoIP continua abrindo e salvando como antes.
  - [ ] Inventário atualizado: OBS-TEL-01 → parcial, fecha na E150
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Rodar a reversão que remove a coluna vazia.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E149 · Registrar o ramal por uma ponte no servidor, sem senha no navegador

- **Rastreio:** OBS-TEL-01 (evidência na matriz)
- **Onda / ordem:** Onda 6 · depois de E148 · paralelizável com E145, E146
- **Objetivo de negócio:** O softphone volta a poder registrar o ramal, passo sem o qual nenhuma ligação acontece.
- **Tipo:** edge · **Risco:** R3 · **Esforço:** G · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** D01 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** Desde a #987 sip-config responde sem a senha e useSipCall.ts:166-171 para em 'Softphone indisponível nesta versão'. A ponte que o código cita, `sip-websocket`, não existe. A política do site (vercel.json:62, `connect-src`) também barra a conexão. As 100 vagas de função do Supabase estão ocupadas; se a ponte cabe em uma função está ⚠ confirmar.
- **Escopo, fazer:**
  1. Construir a ponte da decisão: central própria com acesso temporário por ramal, ou serviço que confere a sessão do usuário, lê a senha no cofre e registra no provedor.
  2. Fazer sip-config devolver `ws_url` e o acesso temporário; incluir `ws_url` em voip-trunks-manage e em VoipTrunkFormDrawer.
  3. Em useSipCall, trocar o aviso de indisponível por esse caminho.
  4. Acrescentar o host exato em `connect-src`, nas duas políticas de vercel.json e no guard.
- **Escopo, NÃO fazer:** Não voltar a mandar a senha do tronco ao navegador; não liberar `wss:` para qualquer domínio.
- **Arquivos/objetos esperados:** `supabase/functions/sip-config/handler.ts`; `supabase/functions/voip-trunks-manage/handler.ts`; `supabase/functions/_shared/numeric-body-schemas.ts`; `src/components/admin/voip/VoipTrunkFormDrawer.tsx`; `src/hooks/useSipCall.ts`; `vercel.json`; `scripts/ci/check-csp.mjs`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] `npx vitest run src/hooks/__tests__/useSipCall.coverage.test.tsx` → passa: sem senha e com `ws_url`, o motor usa esse endereço.
  - [ ] `deno test -A supabase/functions/sip-config/` → 0 falhas, com o caso que recusa senha em qualquer campo da resposta.
  - [ ] `node scripts/ci/check-csp.mjs` → saída 0, e `curl -sI https://hello-v3.vercel.app` → `connect-src` com o host da ponte.
  - [ ] Workflow `Prova do ramal` → "a resposta não traz a senha do tronco".
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: Com um ramal atribuído, o softphone não mostra mais "Softphone indisponível nesta versão".
  - [ ] Inventário atualizado: OBS-TEL-01 → parcial, fecha na E150
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main: o softphone volta a avisar que está indisponível.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
