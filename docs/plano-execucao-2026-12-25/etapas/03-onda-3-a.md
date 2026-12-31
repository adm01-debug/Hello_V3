# Onda 3: Avisos, rotinas e integrações que não rodam

Objetivo: alertas, metas e o envio ao Singu e ao Champions passam a acontecer sozinhos. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E069 · Dar ao detector de anomalias uma base que permita comparar

- **Rastreio:** FP-117 (evidência na matriz)
- **Onda / ordem:** Onda 3 · sem dependência direta · paralelizável com E070, E071, E072, E073, E074
- **Objetivo de negócio:** O alerta de queda de qualidade ou de volume passa a poder disparar.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** voip-anomaly-detector/index.ts:131 busca só 7 dias de base e compara o mesmo dia da semana e hora, que nunca se repetem nesse prazo. Em :163-164, o histórico de volume tem 1 elemento, e a regra exige 3 ou mais. A detecção de volume, MOS e jitter nunca encontra nada.
- **Escopo, fazer:**
  1. Ampliar a base para 28 dias e agrupar por data, dia da semana e hora.
  2. Montar o histórico de volume com um valor por data, incluindo zero nas datas sem chamada.
  3. Testar 4 semanas com volume 10 e atual 40 → anomalia; 2 semanas → 'dados insuficientes'.
- **Escopo, NÃO fazer:** Não reduzir o mínimo de 3 amostras.
- **Arquivos/objetos esperados:** `supabase/functions/voip-anomaly-detector/index.ts`; `supabase/functions/voip-anomaly-detector/__tests__/index.test.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `deno test -A supabase/functions/voip-anomaly-detector/` → 0 falhas, com o pico 40 contra 10 detectado.
  - [ ] No teste com 2 semanas de base → resposta 'dados insuficientes', sem anomalia.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: A resposta da função em produção informa quantas semanas de base usou.
  - [ ] Inventário atualizado: FP-117 → resolvido (E069)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main; o deploy-edge sobe a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E070 · Fazer Reconectar refazer o registro e sair do estado travado

- **Rastreio:** FP-146, OBS-PRG-04 (evidência na matriz)
- **Onda / ordem:** Onda 3 · sem dependência direta · paralelizável com E069, E071, E072, E073, E074
- **Objetivo de negócio:** O atendente volta a receber chamadas depois de uma queda, sem recarregar a página.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 'Reconectar SIP' (useSipCall.ts:80-88) derruba o motor e marca 'connecting', mas não chama `connect()`. Só /calls reconecta, por um efeito em UnifiedSoftphone.tsx:88-99. Mesmo assim useVoipAutoRemediation.ts grava a ação como aplicada. O livro (etapa 233) registra 'connecting' sem prazo para desistir.
- **Escopo, fazer:**
  1. Chamar `connect()` dentro de `reconnect` e devolver o resultado.
  2. Gravar 'applied' só depois do registro; em falha, gravar a falha e mostrar o motivo.
  3. Criar prazo de 20 s para 'connecting': passou, vira 'error' com botão de tentar de novo.
- **Escopo, NÃO fazer:** Não derrubar chamada ativa sem o clique do atendente.
- **Arquivos/objetos esperados:** `src/hooks/useSipCall.ts`; `src/hooks/useVoipAutoRemediation.ts`; `src/hooks/__tests__/useSipCall.coverage.test.tsx`; `src/hooks/__tests__/useVoipAutoRemediation.coverage.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `npx vitest run src/hooks/__tests__/useVoipAutoRemediation.coverage.test.tsx` → passa: falha de registro não grava 'applied'.
  - [ ] `npx vitest run src/hooks/__tests__/useSipCall.coverage.test.tsx` → passa: após 20 s em 'connecting', o estado é 'error'.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Reconectar termina em 'registrado' ou em erro em até 20 s, nunca em 'conectando' sem fim.
  - [ ] Inventário atualizado: FP-146, OBS-PRG-04 → resolvido (E070)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main; a Vercel republica a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E071 · Cadastrar os feriados móveis do ano com um clique

- **Rastreio:** FP-098 (evidência na matriz)
- **Onda / ordem:** Onda 3 · sem dependência direta · paralelizável com E069, E070, E072, E073, E074
- **Objetivo de negócio:** A equipe não liga para cliente na Sexta-feira Santa ou no Corpus Christi por falta de cadastro.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** `check_calling_hours` compara a data exata ou o feriado que se repete no mesmo dia. Carnaval, Sexta-feira Santa e Corpus Christi mudam todo ano e só vieram cadastrados para 2025 (seed 20260103145030). HolidaysManager.tsx exige cadastrar um por um.
- **Escopo, fazer:**
  1. Criar em src/lib o cálculo da Páscoa e das datas derivadas dela: Carnaval, Sexta-feira Santa e Corpus Christi.
  2. Em HolidaysManager, pôr o botão 'Adicionar feriados móveis de <ano>', que insere só os que faltam, com `recurring = false`.
  3. Avisar na tela quando o ano corrente ou o seguinte não tiver os móveis.
- **Escopo, NÃO fazer:** Não incluir feriado estadual ou municipal sem o dono informar.
- **Arquivos/objetos esperados:** `src/lib/feriados-moveis.ts` (novo); `src/lib/__tests__/feriados-moveis.test.ts` (novo); `src/components/compliance/HolidaysManager.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `npx vitest run src/lib/__tests__/feriados-moveis.test.ts` → Sexta-feira Santa: 2025-04-18, 2026-04-03 e 2027-03-26.
  - [ ] Clicar duas vezes no botão, em teste de componente → a segunda vez não insere linha.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: A tela de feriados lista Sexta-feira Santa de 2027 em 26/03 depois do clique.
  - [ ] Inventário atualizado: FP-098 → resolvido (E071)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main; a Vercel republica a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E072 · Preparar a rotina que libera chamada estacionada vencida

- **Rastreio:** FP-052 (evidência na matriz)
- **Onda / ordem:** Onda 3 · sem dependência direta · paralelizável com E069, E070, E071, E074, E075
- **Objetivo de negócio:** Vaga de estacionamento não fica presa porque ninguém apertou um botão.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** CallPark.tsx tem o botão 'Liberar vencidas', que chama `expire_parked_calls()`. O inventário de 28/12 lista 33 rotinas e nenhuma faz isso. Se ninguém abre a tela, a chamada vencida segue ocupando a vaga.
- **Escopo, fazer:**
  1. Escrever a migration que agenda `expire_parked_calls()` a cada minuto no pg_cron, sem criar agendamento duplicado.
  2. Escrever a reversão com `cron.unschedule`.
  3. Criar teste SQL: vaga vencida é liberada, vaga válida fica.
- **Escopo, NÃO fazer:** Não aplicar em produção nesta etapa: a PR fica aberta até a aprovação.
- **Arquivos/objetos esperados:** `supabase/migrations/*_expirar_estacionadas_cron.sql` (novo); `supabase/tests/expirar_estacionadas_rls_test.sql` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Teste SQL na esteira → 0 exceções, com 1 vaga liberada e 1 mantida.
  - [ ] Aplicar a migration duas vezes no banco de teste → 1 só linha em `cron.job` com esse nome.
  - [ ] PR aberta com CI verde e SQL de volta; aprovação humana registrada (quem e quando) antes do merge
  - [ ] PR mergeada; nada aplicado em produção nesta etapa
  - [ ] Inventário atualizado: FP-052 → parcial, fecha na E164
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** Fechar a PR; nada foi aplicado.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E073 · Aplicar a rotina de vencimento e conferir a execução

- **Rastreio:** FP-052 (evidência na matriz)
- **Onda / ordem:** Onda 3 · depois de E072 · paralelizável com E070, E071, E074, E075, E076
- **Objetivo de negócio:** As vagas de estacionamento passam a se liberar sozinhas em produção.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A migration e a reversão vêm prontas da etapa E072. O retrato lista as rotinas ativas do pg_cron e não mostra nenhuma para `expire_parked_calls`. O botão manual da tela pode continuar.
- **Escopo, fazer:**
  1. Com aprovação, fazer o merge e rodar o workflow `Aplicar migration (manual)`.
  2. Esperar 5 minutos e ler `cron.job_run_details` dessa rotina.
  3. Trocar o texto da tela para dizer que o vencimento é automático.
- **Escopo, NÃO fazer:** Não mudar o prazo de vencimento já configurado.
- **Arquivos/objetos esperados:** `src/pages/CallPark.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] `select status from cron.job_run_details` da rotina, 5 últimas → todas `succeeded`.
  - [ ] `select count(*) from cron.job` com o nome da rotina → 1.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Chamada estacionada vencida some da lista em até 1 minuto, sem clique.
  - [ ] Inventário atualizado: FP-052 → parcial, fecha na E164
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Rodar a reversão com `cron.unschedule`.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E074 · Provar que a ligação encerrada no Hello chega ao Champions

- **Rastreio:** OBS-BTX-01 (evidência na matriz)
- **Onda / ordem:** Onda 3 · depois de E006 · paralelizável com E071, E072, E073, E075, E076
- **Objetivo de negócio:** Confirma que o histórico de ligação chega ao Champions depois da saída do Bitrix.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O gatilho z_ligacao_registrada_publica e o segredo do Champions estão em produção e o kit 0.23.0 entrou na #942. No retrato do banco de 25/12, outbox, outbox_entregas e evento_publicacao_falha tinham 0 linhas: nenhuma entrega real foi vista. As 43.268 ligações antigas do Bitrix ficam fora do barramento de propósito (20261227011000) e não servem de prova.
- **Escopo, fazer:**
  1. Ler evento_destinos (nome, ativo, tipos) e a visão evento_fila_saude, só com SELECT.
  2. Após a primeira ligação real encerrada (origem_sistema diferente de 'bitrix'), ler outbox_entregas do champions e registrar o resultado em docs/estado/integracoes.md.
  3. Se 'entregue' → fechar. Se 401 → abrir achado do segredo. Se 422 → o Champions está com kit antigo: pedir a atualização lá. Se destino ausente → abrir PR de migration.
- **Escopo, NÃO fazer:** Não inserir ligação falsa em produção e não reenviar evento em massa.
- **Arquivos/objetos esperados:** `docs/estado/integracoes.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] select nome, ativo from evento_destinos where nome='champions' → 1 linha com ativo=true
  - [ ] select status from outbox_entregas where destino='champions' order by entregue_em desc limit 1 → 'entregue', ou o erro anotado no documento
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
  - [ ] Em produção: Depois de uma ligação real, outbox_entregas do champions fica com status 'entregue'.
  - [ ] Inventário atualizado: OBS-BTX-01 → resolvido (E074)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Nada a reverter: só leitura e uma nota em documento.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E075 · Preparar a migration que liga o Singu como destino das ligações e dos leads

- **Rastreio:** OBS-BTX-02 (evidência na matriz)
- **Onda / ordem:** Onda 3 · sem dependência direta · paralelizável com E072, E073, E074, E077, E078
- **Objetivo de negócio:** Deixa pronto o caminho para a ligação aparecer no cadastro mestre do cliente.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A 20261221201000 cadastra o destino singu desligado e a 20261230153000 acrescenta lead.captado aos tipos dele (faltava em produção na medição de 30/12). Faltam o Singu saber gravar os dois eventos e o segredo promo_eventos_hmac_singu nos dois lados: em 30/12 ele não existia no Vault do Hello (cabeçalho da 20261230120000).
- **Escopo, fazer:**
  1. Conferir no repo Singu_V2 se o eventos-inbox dele grava ligacao.registrada e lead.captado e está publicado; anotar a prova na PR.
  2. Escrever migration que só faz ativo=true se o segredo do singu existir no Vault e os 2 tipos estiverem no destino; senão, levanta exceção.
  3. Estender barramento_eventos_rls_test.sql: com os dois destinos ativos, uma ligação gera 2 entregas. Pôr o rollback no cabeçalho.
- **Escopo, NÃO fazer:** Não aplicar a migration e não gravar segredo em arquivo.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_barramento_destino_singu_ativar.sql` (novo); `supabase/tests/barramento_eventos_rls_test.sql`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] node scripts/ci/check-migrations.mjs → sem erro
  - [ ] bash scripts/ci/run-rls-tests.sh em banco descartável → barramento_eventos_rls_test verde
  - [ ] Aplicar em banco descartável sem o segredo → a migration falha com a mensagem do segredo ausente
  - [ ] PR aberta com CI verde e SQL de volta; aprovação humana registrada (quem e quando) antes do merge
  - [ ] PR mergeada; nada aplicado em produção nesta etapa
  - [ ] Inventário atualizado: OBS-BTX-02 → parcial, fecha na E076
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** Fechar a PR sem merge; nada foi aplicado.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E076 · Cadastrar o segredo e ligar o Singu como destino das ligações

- **Rastreio:** OBS-BTX-02 (evidência na matriz)
- **Onda / ordem:** Onda 3 · depois de E075 · paralelizável com E072, E073, E074, E077, E078
- **Objetivo de negócio:** Toda ligação encerrada passa a aparecer também no histórico do contato no Singu.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A migration de ativação está pronta e exige o segredo promo_eventos_hmac_singu no Vault do Hello e no Singu. Ligação que saiu só para o Champions antes disso não volta para a fila (aviso na 20261221201000). O gatilho de lead (20261230153000) não separa ligação antiga do Bitrix: carga feita depois dele geraria lead de número antigo.
- **Escopo, fazer:**
  1. Gerar o segredo e gravar no Vault do Hello e no Singu, sem expor o valor em PR, log ou conversa.
  2. Antes de ligar, contar os eventos retidos por tipo e quantos lead.captado vêm de ligação com origem_sistema='bitrix'; mostrar ao dono e não reenviar os antigos.
  3. Rodar o workflow 'Aplicar migration (manual)': dry-run, depois aplicar.
  4. Decidir com o dono se vale reenviar a janela de ligações e leads retidos.
- **Escopo, NÃO fazer:** Não rodar reenvio em massa sem contagem e aprovação.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_barramento_destino_singu_ativar.sql` ⚠ criado na etapa E075
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] select nome, ativo from evento_destinos order by nome → champions=true e singu=true
  - [ ] select count(*) from vault.secrets where name='promo_eventos_hmac_singu' → 1
  - [ ] select pendentes, com_erro, mortos from evento_fila_saude where destino='singu' → 0 mortos após a primeira ligação
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Em produção: Após uma ligação real, outbox_entregas tem linha 'entregue' para singu e para champions.
  - [ ] Inventário atualizado: OBS-BTX-02 → resolvido (E076)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** update evento_destinos set ativo=false where nome='singu'.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E077 · Definir com o Singu a busca de contato e os campos do contato novo

- **Rastreio:** OBS-BTX-04, OBS-BTX-05 (evidência na matriz)
- **Onda / ordem:** Onda 3 · sem dependência direta · paralelizável com E073, E074, E075, E076, E080
- **Objetivo de negócio:** Evita construir a troca de contatos em cima de um formato que o Singu recusa.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O dono do cadastro é o Singu (DD-03) e o kit 0.23.0 define o envio: porta de entrada publica lead.captado, não contato.criado (contratos.gerado.ts:1260). O código do Hello já faz isso na ligação de número desconhecido (#1008, #1014, #1018). Falta dizer que canal e campos usar no contato cadastrado à mão e como o Hello busca contato no Singu.
- **Escopo, fazer:**
  1. Ler no Singu_V2 (só leitura) o eventos-inbox, a triagem de cadastro e se existe busca de contato por telefone para outro sistema.
  2. Escrever docs/estado/contrato-contatos-singu.md: campos do lead.captado para contato manual (canal, telefone, nome, e-mail, empresa), busca por telefone, autenticação e dono de cada campo.
  3. Se a busca não existir no Singu, abrir o pedido no repositório dele e citar o link no documento.
- **Escopo, NÃO fazer:** Não alterar código do Singu nem ligar o destino singu nesta etapa.
- **Arquivos/objetos esperados:** `docs/estado/contrato-contatos-singu.md` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] test -f docs/estado/contrato-contatos-singu.md → existe e traz as seções Envio, Busca, Autenticação e Dono do campo
  - [ ] Cada afirmação sobre o Singu no documento cita arquivo:linha do repo Singu_V2
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Inventário atualizado: OBS-BTX-04 → parcial, fecha na E079; OBS-BTX-05 → parcial, fecha na E160
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** Apagar o documento.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E078 · Trocar o aviso de contato novo para o formato que o Singu aceita

- **Rastreio:** OBS-BTX-04 (evidência na matriz)
- **Onda / ordem:** Onda 3 · depois de E077 · paralelizável com E074, E075, E076, E080, E081
- **Objetivo de negócio:** Contato cadastrado no Hello poderá chegar ao cadastro mestre sem ser recusado.
- **Tipo:** banco · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** publica_contato_registrado está em produção (medição de 30/12) e publica contato.criado com hello_contact_id. No kit esse tipo é do Singu, exige singu_contato_id e não aceita outro id (contratos.gerado.ts:1232). O tipo certo é lead.captado (linha 1260). A 20261230230000 (#1020) protege a função contra falha do barramento, sem mudar o que ela publica.
- **Escopo, fazer:**
  1. Criar migration posterior que publica lead.captado com lead_captado_id igual ao id do contato e os campos do documento de contrato, mantendo o begin/exception da 20261230230000.
  2. Criar teste SQL: contato com telefone de 10 dígitos ou mais gera 1 evento válido; sem telefone, nenhum; edição não gera segundo evento; barramento fora do ar não derruba o contato.
  3. Conferir o exemplo do evento com validarContrato em teste Deno. Pôr o rollback no cabeçalho.
- **Escopo, NÃO fazer:** Não editar migration já mergeada e não aplicar em produção.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_contato_novo_formato_singu.sql` (novo); `supabase/tests/contato_registrado_barramento_rls_test.sql` (novo); `supabase/migrations/20261230230000_barramento_nao_derruba_gravacao.sql`; `supabase/tests/barramento_nao_derruba_gravacao_test.sql`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] bash scripts/ci/run-rls-tests.sh em banco descartável → contato_registrado_barramento_rls_test verde
  - [ ] deno test -A supabase/functions/_shared/promo-tarefas/ → 0 falhas
  - [ ] node scripts/ci/check-migrations.mjs → sem erro
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Inventário atualizado: OBS-BTX-04 → parcial, fecha na E079
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** Fechar a PR sem merge; nada foi aplicado.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
