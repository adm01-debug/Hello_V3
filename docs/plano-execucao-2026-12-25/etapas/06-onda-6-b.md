# Onda 6: Telefonia real de ponta a ponta

Objetivo: uma ligação sai, entra, grava, transfere e aparece certa nos painéis. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E150 · Ligar um ramal ao tronco e provar o registro no navegador

- **Rastreio:** OBS-TEL-01 (evidência na matriz)
- **Onda / ordem:** Onda 6 · depois de E070, E149 · paralelizável com E144, E145, E146, E151
- **Objetivo de negócio:** Primeira prova de que um atendente consegue ficar disponível para falar pelo sistema.
- **Tipo:** verificação · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D01 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** O inventário de 28/12 mostra `agent_trunk_assignments` com 0 linhas e 1 atendente: nenhum ramal tem tronco, e sip-config responde 'Nenhum trunk atribuído'. A aba Pessoas de /admin/extensions (#1023) liga login, ramal e pessoa; se a migration dela (20261227012000) está em produção é ⚠ confirmar.
- **Escopo, fazer:**
  1. Em /admin/extensions, ligar o login de teste a 1 ramal (aba Pessoas), atribuir o tronco a ele e preencher o endereço de conexão.
  2. Abrir /calls com esse usuário e esperar o registro.
  3. Se registrar → anotar hora e ramal no livro; se falhar → anotar código e motivo do SIP e abrir a correção.
- **Escopo, NÃO fazer:** Não atribuir tronco à equipe inteira nem expor a senha em print ou log.
- **Arquivos/objetos esperados:** `docs/qa/05-PROGRESSO.md`; `docs/agentes/telefonia-voip.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `select count(*) from agent_trunk_assignments` → 1.
  - [ ] Softphone mostra 'Registrado' por 10 minutos seguidos, com hora anotada no livro.
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
  - [ ] Em produção: Usuário de teste em /calls aparece registrado.
  - [ ] Inventário atualizado: OBS-TEL-01 → resolvido (E150)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Remover pela tela a atribuição do ramal de teste.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E151 · Medir a saúde do tronco pelo caminho que o softphone usa

- **Rastreio:** FP-118, OBS-TEL-03 (evidência na matriz)
- **Onda / ordem:** Onda 6 · depois de E149 · paralelizável com E150, E152, E153, E154, E155
- **Objetivo de negócio:** O alerta de linha fora do ar passa a significar algo, em vez de ficar sempre em alerta.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** voip-trunks-healthcheck manda OPTIONS por TCP ou TLS. O servidor só responde em UDP, que a edge não usa, então o tronco fica sempre `degraded` (A-359; assim também em 28/12). Para `wss`, sip-health.ts:28 tenta a porta 5061 e não abre WebSocket. A rotina roda a cada 5 minutos com sucesso.
- **Escopo, fazer:**
  1. Quando houver `ws_url`, abrir WebSocket com o protocolo `sip`, enviar OPTIONS e medir a resposta.
  2. Para tronco só UDP, gravar 'não medido daqui' em vez de `degraded`.
  3. Mostrar esse estado na tela de linhas e não gerar alerta com ele.
- **Escopo, NÃO fazer:** Não marcar como saudável o que não foi medido.
- **Arquivos/objetos esperados:** `supabase/functions/voip-trunks-healthcheck/sip-health.ts`; `supabase/functions/voip-trunks-healthcheck/index.ts`; `supabase/functions/voip-trunks-healthcheck/sip-health_test.ts`; `src/pages/admin/VoipTrunksAdmin.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `deno test -A supabase/functions/voip-trunks-healthcheck/` → 0 falhas, com WebSocket que responde, que recusa e tronco UDP.
  - [ ] Após 2 execuções da rotina → o tronco UDP não gera alerta novo.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: A tela de linhas mostra 'não medido' ou a latência real, nunca `degraded` fixo.
  - [ ] Inventário atualizado: FP-118, OBS-TEL-03 → resolvido (E151)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main; o deploy-edge sobe a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E152 · Provar uma ligação de saída completa, com qualidade medida

- **Rastreio:** ET-058, FP-094, FP-183, OBS-PRG-03 (evidência na matriz)
- **Onda / ordem:** Onda 6 · depois de E009, E010, E150 · paralelizável com E144, E145, E146, E151
- **Objetivo de negócio:** Confirma que a empresa consegue vender e atender por telefone dentro do sistema.
- **Tipo:** verificação · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Mudo e espera chegando ao áudio (A-287), codec medido na chamada (A-341) e efetividade por sessão (#808) estão entregues, mas nunca foram vistos numa ligação real. `call_quality_metrics` tem 0 linhas no inventário de 28/12.
- **Escopo, fazer:**
  1. Ligar do ramal de teste para um celular da empresa; falar, usar mudo e espera, e o celular desligar.
  2. Ler a linha em call_sessions e a métrica em call_quality_metrics.
  3. Se tudo bater → marcar VERIFICADO no livro; se algo falhar → anotar qual campo e reabrir só esse item.
- **Escopo, NÃO fazer:** Não ligar para cliente.
- **Arquivos/objetos esperados:** `docs/qa/05-PROGRESSO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Linha em `call_sessions` → `completed`, `ended_at` preenchido e duração com erro de até 3 s.
  - [ ] `call_quality_metrics` da sessão → 1 linha com MOS não nulo.
  - [ ] Celular não ouve a voz com mudo ligado: sim ou não, anotado.
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
  - [ ] Em produção: Ligação de teste aparece no histórico com duração e codec medidos.
  - [ ] Inventário atualizado: ET-058, FP-094, FP-183, OBS-PRG-03 → resolvido (E152)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Nada a desfazer; a linha de teste fica identificada no livro.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E153 · Provar uma chamada recebida atendida e uma perdida

- **Rastreio:** OBS-FIO-02 (evidência na matriz)
- **Onda / ordem:** Onda 6 · depois de E009, E150 · paralelizável com E144, E145, E146, E151, E156
- **Objetivo de negócio:** Confirma que ligação de cliente entra, toca e, se ninguém atende, vira retorno pendente.
- **Tipo:** verificação · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O fio de entrada (docs/qa/08, §6) registra que nenhuma chamada real passou desde 22/11. `call_sessions` tem 0 linhas em 28/12. O aviso de toque e o botão Atender ficam na tela do discador (PhoneDialer.tsx:73 e :110-117). Ligação de número sem contato vira lead no Singu (#1008, #1018).
- **Escopo, fazer:**
  1. Cadastrar o celular da empresa em Contatos, ligar dele para o número com o ramal registrado e atender.
  2. Repetir sem atender e esperar cair.
  3. Conferir em call_sessions as duas linhas e, na tela de perdidas, a segunda.
  4. Repetir o toque com o atendente em /inbox; se não tocar, abrir a correção.
- **Escopo, NÃO fazer:** Não usar número de cliente, nem número sem contato (cria lead no Singu), nem apagar as linhas geradas.
- **Arquivos/objetos esperados:** `docs/qa/08-FIO-ENTRADA-TELEFONIA.md`; `docs/qa/05-PROGRESSO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `call_sessions` com `direction = 'inbound'` nos últimos 15 min → 2 linhas: 1 `completed` e 1 `missed`.
  - [ ] Resultado do toque fora da tela do discador anotado: toca ou não toca.
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
  - [ ] Em produção: A chamada perdida de teste aparece na lista de retornos.
  - [ ] Inventário atualizado: OBS-FIO-02 → resolvido (E153)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Nada a desfazer; as linhas ficam identificadas no livro.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E154 · Provar gravação com os dois lados e transferência real

- **Rastreio:** FP-010, ET-073 (evidência na matriz)
- **Onda / ordem:** Onda 6 · depois de E011, E013, E152 · paralelizável com E144, E145, E146, E151, E156
- **Objetivo de negócio:** Garante que a gravação serve como prova e que o cliente transferido chega ao destino.
- **Tipo:** verificação · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A mixagem dos dois lados existe em useCallRecording.ts:42-71, mas nenhuma gravação foi salva com chamada real. O áudio só se ouve pela função ouvir-gravacao, que registra a escuta. A transferência por REFER (A-314) está marcada como NÃO VERIFICADA; a operadora pode recusar o comando.
- **Escopo, fazer:**
  1. Gravar uma ligação de teste em que cada lado diz uma frase combinada; ouvir o arquivo.
  2. Transferir outra ligação de teste para um segundo celular da empresa.
  3. Se a operadora recusar o REFER → registrar o código e levar o caso ao contrato da central.
- **Escopo, NÃO fazer:** Não gravar conversa de cliente no teste nem apagar a gravação depois.
- **Arquivos/objetos esperados:** `docs/qa/05-PROGRESSO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `call_recordings` da sessão → 1 linha com duração maior que 0, e as duas frases audíveis no arquivo.
  - [ ] Transferência → segundo celular toca e fala com o primeiro, ou código de recusa anotado.
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
  - [ ] Em produção: Gravação de teste toca na tela de gravações com as duas vozes.
  - [ ] Inventário atualizado: FP-010 → resolvido (E154)
  - [ ] Inventário atualizado: ET-073 → parcial (E154); o resto está adiado (seção 8 do plano)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Gravação não se apaga: arquivar a ligação de teste com motivo, por `ligacao_arquivar`.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E155 · Provar o discador automático com uma campanha de 3 números próprios

- **Rastreio:** OBS-PRG-02 (evidência na matriz)
- **Onda / ordem:** Onda 6 · depois de E005, E058, E152 · paralelizável com E144, E145, E146, E151, E156
- **Objetivo de negócio:** Evita descobrir defeito do discador já com a lista de clientes na linha.
- **Tipo:** verificação · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** As etapas 078 e 079 entregaram a reserva única do contato e o ciclo do discador, mas o livro diz que ele nunca rodou com chamada real. A reserva é `claim_next_dialer_contact`; a tela é PredictiveDialer.
- **Escopo, fazer:**
  1. Criar campanha de teste com 3 números da empresa: um atende, um não atende e um está ocupado.
  2. Rodar com 1 atendente e ler dialer_queue e call_sessions.
  3. Se os 3 resultados baterem → VERIFICADO; se não → anotar o resultado trocado e abrir a correção.
- **Escopo, NÃO fazer:** Não usar lista de clientes nem mais de 1 canal.
- **Arquivos/objetos esperados:** `docs/qa/05-PROGRESSO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `dialer_queue` da campanha → 3 linhas, cada uma com `attempts = 1` e o resultado certo.
  - [ ] `call_sessions` da campanha → 3 linhas, nenhuma com `ended_at` nulo.
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
  - [ ] Em produção: A campanha de teste termina com 1 atendida e 2 não atendidas no painel.
  - [ ] Inventário atualizado: OBS-PRG-02 → resolvido (E155)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Pausar e arquivar a campanha de teste.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E156 · Tocar a música cadastrada quando o atendente põe o cliente em espera

- **Rastreio:** FP-051 (evidência na matriz)
- **Onda / ordem:** Onda 6 · depois de E152 · paralelizável com E146, E151, E153, E154, E155
- **Objetivo de negócio:** O cliente em espera ouve música e não desliga achando que a ligação caiu.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** src/lib/call-audio.ts injeta áudio na chamada, mas só pelo botão manual em QueueAudioLibrary.tsx. `call_queues.moh_prompt_id` existe e nada o lê durante a espera. `queue_audio_prompts` está vazia. Com o hold do SIP ligado, o envio de áudio pode parar (⚠ confirmar na chamada real).
- **Escopo, fazer:**
  1. Com música padrão ativa, fazer a espera silenciar o microfone, cortar o retorno ao atendente e tocar em repetição, sem hold do SIP.
  2. Ao retomar, parar a música e devolver o microfone.
  3. Sem música cadastrada, manter a espera atual.
- **Escopo, NÃO fazer:** Não incluir música sem licença: o arquivo é o dono quem envia.
- **Arquivos/objetos esperados:** `src/lib/call-audio.ts`; `src/hooks/useCallMediaInjection.ts`; `src/contexts/SipContext.tsx`; `src/hooks/__tests__/useCallMediaInjection.test.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `npx vitest run src/hooks/__tests__/useCallMediaInjection.test.ts src/lib/__tests__/call-audio.test.ts` → passa: espera inicia e retomar para a música.
  - [ ] `npx vitest run src/contexts/__tests__/SipContext.test.tsx` → passa: sem música cadastrada, usa hold do SIP.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Em ligação de teste posta em espera, o celular ouve a música cadastrada.
  - [ ] Inventário atualizado: FP-051 → parcial (E156); o resto está adiado (seção 8 do plano)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main; a Vercel republica a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E157 · Verificar a onda 6: painéis contra o banco com as primeiras ligações do Hello

- **Rastreio:** FP-179
- **Onda / ordem:** Onda 6 · depois de E144 a E156 · fecha a onda, não corre em paralelo
- **Objetivo de negócio:** cada número principal bate com a consulta direta no mesmo período.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** As 43.268 ligações do sistema anterior (2019 a 25/12/2026) estão em `call_sessions`, mas ranking, metas e relatórios não as contam. Sem ligação do Hello, painel certo e errado mostram o mesmo zero. As telas que leem a tabela seguem a equipe de quem entrou; as funções do painel inicial somam a empresa.
- **Escopo, fazer:**
  1. Com pelo menos 20 ligações do Hello, entrar como administrador e anotar os números de início, executivo, relatórios, fila e ranking.
  2. Rodar por leitura a consulta equivalente, no mesmo período e fuso, com `origem_sistema is distinct from 'bitrix'`.
  3. Se divergir, abrir correção com a diferença; se bater, fechar FP-179.
- **Escopo, NÃO fazer:** Não popular demonstração em produção nem usar ligação antiga para encher painel.
- **Arquivos/objetos esperados:** `src/pages/Index.tsx`; `src/hooks/useExecutiveDashboard.ts`; `src/pages/Reports.tsx`; `ESTADO_ATUAL.md`
- **Checklist de conclusão:**
  - [ ] Tabela painel, número da tela, número do SQL e diferença no `ESTADO_ATUAL.md`.
  - [ ] Toda diferença maior que zero tem ID de correção.
  - [ ] `select count(*) from call_sessions where origem_sistema is distinct from 'bitrix' and status='completed'` → 20 ou mais
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
  - [ ] Inventário atualizado: FP-179 → resolvido (E157)
- **Evidência a anexar no fechamento:** saída de cada comando, consulta ou requisição.
- **Rollback:** nada muda em produção.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
