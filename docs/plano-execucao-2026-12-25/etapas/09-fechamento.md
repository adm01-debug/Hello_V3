# Fechamento

Objetivo: documentos verdadeiros, inventário fechado e relatório. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E191 · Corrigir em AGENTS.md e github-ci.md as frases que o código já desmente

- **Rastreio:** OBS-AGE-01, OBS-AGE-02, OBS-AGE-03, OBS-AGE-04, FP-023, ET-030, OBS-GCI-01, ET-252 (evidência na matriz)
- **Onda / ordem:** Fechamento · depois de E115, E116, E190 · paralelizável com nenhuma: fazer em sequência
- **Objetivo de negócio:** O próximo agente começa pelo estado real, sem repetir trabalho nem liberar merge vermelho.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - AGENTS.md diz: CI vermelho desde julho (:55), main sem proteção (:95), Estado = ESTADO_ATUAL.md (:27), 6 painéis falsos (:65), 207 migrations (:121), produção não verificada e CORS aberto (:127-130), 98 edges e 8 verify_jwt (:132). Hoje: usePhaseColors.ts corrigido, ruleset protecao-main (05-PROGRESSO.md:82), 100 edges, 104 verify_jwt, 410 migrations.
  - github-ci.md ainda diz 1 workflow (há 12), E2E quebrado (roda com banco fictício desde 27/12), auditoria de pacotes que não reprova e main sem proteção; o ledger (05-PROGRESSO.md:82) registra a regra protecao-main ativa. AGENTS.md repete "CI vermelho desde julho". bundle-budget.json traz _meta.pendente dizendo que index.js passa da meta.
- **Escopo, fazer:**
  1. Medir cada número no dia e gravar com data e comando ao lado.
  2. Apontar o estado vigente para docs/qa/07-ESTADO-APOS-PLANO.md e a branch contexto.
  3. Reescrever em github-ci.md a tabela de perímetro, "CI vermelho" e o quadro de gates pelos 12 workflows atuais.
  4. Conferir ruleset e delete_branch_on_merge pela API e registrar a resposta.
  5. Medir de novo pela API do GitHub: regras da main, exclusão de branch e resultado do último CI.
  6. Reescrever as tabelas de perímetro e de gates, com data e comando de cada valor.
  7. Corrigir em AGENTS.md os trechos sobre CI, proteção da main e número de edges.
  8. Apagar _meta.pendente do orçamento.
- **Escopo, NÃO fazer:** Não mudar regra do dono (postura, Git, segredos); não encolher os arquivos mais de 30%. Não mudar regra de trabalho do AGENTS.md, só fatos medidos. Não mexer nos limites do orçamento.
- **Arquivos/objetos esperados:** `AGENTS.md`; `docs/agentes/github-ci.md`; `scripts/bundle-budget.json`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `grep -nE "CI vermelho desde|não tem branch protection|98 diret|207$|serve produção é" AGENTS.md` → vazio
  - [ ] `node scripts/ci/check-claude-md-integrity.mjs` → rc 0
  - [ ] grep -nE "vermelho desde|usePhaseColors|Não pode passar" AGENTS.md docs/agentes/github-ci.md → 0 linhas
  - [ ] node scripts/ci/check-claude-md-integrity.mjs → OK
  - [ ] grep -c "pendente" scripts/bundle-budget.json → 0
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Inventário atualizado: OBS-AGE-01, OBS-AGE-02, OBS-AGE-03, OBS-AGE-04, OBS-GCI-01, ET-252 → resolvido (E191)
  - [ ] Inventário atualizado: FP-023 → parcial, fecha na E193; ET-030 → parcial, fecha na E193
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** git revert da PR. git revert da PR; nada muda no banco.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E192 · Atualizar os documentos de banco, edges, mapa e segurança

- **Rastreio:** OBS-AGE-05, FP-041, FP-083, OBS-BCO-01, OBS-SEG-01 (evidência na matriz)
- **Onda / ordem:** Fechamento · depois de E191 · paralelizável com nenhuma: fazer em sequência
- **Objetivo de negócio:** Quem mexe em banco e acesso lê o que existe hoje, com data e comando.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - edge-functions.md diz 98 pastas, 0 verify_jwt, check-dnc sem index.ts e falta de deno.json. banco.md diz .env versionado, 207 migrations e tabelas geo sem criação. mapa-repo.md cita src/__tests__/rls, 3 lockfiles e 19 scripts soltos. Medido em 31/12: 100 funções, 104 verify_jwt, deno.json, .env fora do Git, 410 migrations e 20260315143858 criando geo_*.
  - ADR 040, 041 e 042 incluem playbooks, tabela inexistente. ADR 017:19,40 e 038:15 dizem que o Supabase bloqueia senha vazada; o plano recusa com 402. banco.md:10,19 diz que não há acesso ao banco e que .env está no Git; :262 proíbe um CHECK que existe. seguranca-cliente.md:18 diz que a CSP só observa. .env.example:101-103 e 112-115 trazem EMAIL_WEBHOOK e BITRIX sem uso.
- **Escopo, fazer:**
  1. Refazer cada tabela de contagem com o comando na mesma linha e a data do dia.
  2. Remover as seções sobre arquivos que não existem mais.
  3. Trocar "sem acesso ao banco" pela leitura de inventario/estado/banco.json e do retrato na branch contexto.
  4. Acrescentar nota datada nos 5 ADRs, sem reescrever a decisão original
  5. Atualizar em banco.md: acesso por migrations.yml e inventário semanal, .env fora do Git, CHECK em resource_type e a fila do CRM sem Bitrix
  6. Corrigir a linha da CSP em seguranca-cliente.md
  7. Remover de .env.example as 3 variáveis órfãs, se check-env-example.mjs aceitar
- **Escopo, NÃO fazer:** Não mexer nas seções de contrato de banco nem nas regras de 27/12 (o que se guarda, teste em produção, publicação, teto de IA). Não apagar ADR nem histórico de medição; só marcar o que mudou.
- **Arquivos/objetos esperados:** `docs/agentes/edge-functions.md`; `docs/agentes/banco.md`; `docs/agentes/mapa-repo.md`; `docs/adr/017-security-hardening-and-roadmap-10-10.md`; `docs/adr/038-onda-23-rls-hardening-hibp.md`; `docs/adr/040-onda-26-locking-expandido.md`; `docs/adr/042-onda-28-blindagem-concorrencia.md`; `docs/agentes/seguranca-cliente.md`; `.env.example`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] caminhos da coluna Onde do "Mapa rápido", fora a linha riscada, passam em `test -e` → 0 ausentes
  - [ ] `grep -nE "207 arquivos|três lockfiles|__tests__/rls" docs/agentes/*.md` → vazio
  - [ ] `node scripts/ci/check-claude-md-integrity.mjs` → rc 0
  - [ ] grep -c "Report-Only" docs/agentes/seguranca-cliente.md → 0 ou só como sensor ao lado da bloqueante
  - [ ] grep -rn "BITRIX_\|EMAIL_WEBHOOK" .env.example → 0
  - [ ] node scripts/ci/check-env-example.mjs e check-claude-md-integrity.mjs → saem 0
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Inventário atualizado: OBS-AGE-05, FP-041, FP-083, OBS-BCO-01, OBS-SEG-01 → resolvido (E192)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E193 · Atualizar os documentos de integrações, IA e publicação

- **Rastreio:** OBS-BTX-10, OBS-INT-01, OBS-FPC-01, FP-023, ET-030 (evidência na matriz)
- **Onda / ordem:** Fechamento · depois de E103, E190 · paralelizável com nenhuma: fazer em sequência
- **Objetivo de negócio:** Ninguém procura Bitrix, Gemini ou publicação pela Lovable que já não existem.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - Depois da #923 e da #908 ainda citam Bitrix ou e-mail de entrada como ativos: .env.example:101-103 e 112-115, banco.md:315, mapa-repo.md:164, edge-functions.md:96, README.md:1-3 e integracoes.md §3. funcionalidades-planejadas.md §2 e LEVANTA §2 dão Inbox e Fax como entregues, sem envio nem provedor.
  - README.md:18,74, telefonia-voip.md:13, edge-functions.md:95 e _regras-de-negocio.md (R7, R8) dizem IA pela Lovable com LOVABLE_API_KEY. O código usa DeepSeek, com OpenRouter de reserva (_shared/ai-chat.ts, #956), e OpenRouter na busca semântica. O README ainda se chama Bitrix Call Connect e cita variável errada (:59).
  - lovable-deploy.md abre dizendo que a trilha de produção é NÃO VERIFICADO (:5-6) e adiante prova que é a Vercel. Afirma ainda que não há vercel.json, que só existe ci.yml, que nenhuma rotina publica funções, que o CORS aceita qualquer *.lovable.app e que há 3 lockfiles. Tudo isso mudou (vercel.json, deploy-edge.yml, cors.ts:4-16, bun.lock único).
- **Escopo, fazer:**
  1. Tirar do .env.example BITRIX_WEBHOOK_URL e as variáveis de email-inbound; corrigir os 3 docs de docs/agentes.
  2. Atualizar integracoes.md, funcionalidades-planejadas.md §2 e LEVANTA §2 com o estado real de cada canal.
  3. Marcar bitrix-mapeamento-champions-singu.md como histórico, com data e link da #923, e ajustar README e SYSTEM_FEATURES.md.
  4. Corrigir os quatro documentos com DEEPSEEK_API_KEY e OPENROUTER_API_KEY a ordem de reserva e o teto diário.
  5. No README, tirar Bitrix24, Lovable, SIP.js e VITE_SUPABASE_ANON_KEY; usar o nome Hello V3, jssip e VITE_SUPABASE_PUBLISHABLE_KEY.
  6. Apontar .env.example como lista oficial de segredos.
  7. Pôr no topo a resposta de trilha-de-producao.md e deixar um único dono do fato, com link no outro.
  8. Remover ou mover para "Histórico" as seções de bloqueio por autor, CORS, fallback de reset, 23 funções com LOVABLE_API_KEY e lockfiles.
  9. Descrever a publicação de funções por deploy-edge.yml, o disparo manual e o teto de 100.
- **Escopo, NÃO fazer:** Não reescrever docs/qa nem docs/audits; não tirar o que telefonia-voip.md diz das ligações antigas do Bitrix, que é atual. Não alterar código nem nome de segredo; não reescrever ADR antigo aqui. Não apagar o histórico do bloqueio 402 de dezembro; não reduzir o arquivo abaixo de 50% do tamanho.
- **Arquivos/objetos esperados:** `.env.example`; `README.md`; `SYSTEM_FEATURES.md`; `docs/agentes/banco.md`; `docs/agentes/mapa-repo.md`; `docs/agentes/edge-functions.md`; `docs/estado/integracoes.md`; `docs/estado/funcionalidades-planejadas.md`; `docs/LEVANTA_FUNCIONALIDADES_SISTEMA.md`; `docs/bitrix-mapeamento-champions-singu.md`; `docs/agentes/telefonia-voip.md`; `docs/pendencias/_regras-de-negocio.md`; `docs/agentes/lovable-deploy.md`; `docs/agentes/trilha-de-producao.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] grep -in 'bitrix\|EMAIL_WEBHOOK_SECRET\|EMAIL_INBOUND' .env.example → 0 linhas
  - [ ] node scripts/ci/check-env-example.mjs → sem erro
  - [ ] grep -rn 'useBitrix\|BITRIX_WEBHOOK_URL' docs/agentes → 0 linhas
  - [ ] `grep -rn "LOVABLE_API_KEY" README.md docs/agentes/telefonia-voip.md docs/agentes/edge-functions.md docs/pendencias/_regras-de-negocio.md` → vazio
  - [ ] `grep -nE "Bitrix|SIP.js|ANON_KEY" README.md` → vazio
  - [ ] `grep -nE "NÃO VERIFICADO|bun.lockb|LOVABLE_API_KEY" docs/agentes/lovable-deploy.md` fora da seção Histórico → vazio
  - [ ] `node scripts/ci/check-claude-md-integrity.mjs` → rc 0
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Inventário atualizado: OBS-BTX-10, OBS-INT-01, OBS-FPC-01, FP-023, ET-030 → resolvido (E193)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** Reverter o commit. git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E194 · Carimbar como histórico os documentos e ADRs superados

- **Rastreio:** FP-031, FP-032, FP-033, FP-037, FP-124, OBS-PEN-01, FP-042, OBS-LOV-01, ET-300 (evidência na matriz)
- **Onda / ordem:** Fechamento · depois de E190 · paralelizável com nenhuma: fazer em sequência
- **Objetivo de negócio:** Documento velho deixa de ser lido como estado atual.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - docs/prod-readiness.md (13/11) dá OK a tudo e traz 94 rotas, 96 funções, 7 rotinas. docs/estado (agosto) aponta tela apagada em /admin/security-audit e NotificationBell. docs/pendencias diz banco inacessível, LDAP de fachada (hoje chama a função ldap-sync), WIRING-02 descartado e troca WIRING-04 com 06. Nenhum tem o aviso que ESTADO_ATUAL.md já tem.
  - mem/features/onda-3-quality-10-10.md:3,15 e a última linha de mem/index.md dizem que as funções autenticam com getUser e que getClaims não existe; 5 funções usam getClaims (ex.: voip-sla-report, data-lake-flush). .lovable/plan.md abre com 8 telas quebradas que já foram corrigidas (TopicDetection.tsx:47).
  - docs/adr/README.md lista 52 decisões como aceitas e só avisa no rodapé que isso não quer dizer em vigor. Contrariam o código de hoje: 001 (Lovable Cloud), 005 (CORS para qualquer *.lovable.app), 008, 009, 012 e 035 (IA Gemini via Lovable), 018 (getClaims inexistente, :47) e 046 (senha do tronco em XOR, :16).
- **Escopo, fazer:**
  1. Pôr no topo dos arquivos o aviso padrão: HISTÓRICO, data, ponteiro para docs/qa/07-ESTADO-APOS-PLANO.md.
  2. Corrigir a troca WIRING-04/06, o "DESCARTADO" do WIRING-02 em _ordem.md e as linhas da rota /admin/security-audit.
  3. Trocar NotificationBell por UnifiedNotificationDropdown em docs/estado.
  4. Reescrever a regra: requireUser/requireRole de _shared/auth.ts é o padrão; getClaims é aceito e onde é usado.
  5. Pôr em mem/index.md e .lovable/plan.md o aviso de histórico com ponteiro para o estado vigente.
  6. Trocar "Lovable Cloud" por Supabase no bloco Core de mem/index.md.
  7. Em cada um dos 8 temas, acrescentar no topo "Superado em parte por", com o arquivo que vale hoje.
  8. Trocar a coluna Status do índice para refletir isso.
  9. Renumerar nada: anotar no índice qual dos dois ADR-012 é qual.
- **Escopo, NÃO fazer:** Não apagar arquivo nem refazer as tabelas; hooks-dormentes.md é gerado por script e fica fora. Não trocar getClaims por getUser no código; não apagar memórias. Não reescrever o texto histórico nem criar ADR-045.
- **Arquivos/objetos esperados:** `docs/prod-readiness.md`; `docs/estado/*.md`; `docs/pendencias/*.md`; `mem/index.md`; `mem/features/onda-3-quality-10-10.md`; `.lovable/plan.md`; `docs/adr/README.md`; `docs/adr/001-supabase-cloud-backend.md`; `docs/adr/005-edge-function-cors-validation.md`; `docs/adr/018-onda-3-refactor-rls-tracing.md`; `docs/adr/046-onda-32-sip-config-healthcheck.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `grep -L "HISTÓRICO" docs/prod-readiness.md docs/estado/*.md docs/pendencias/*.md` → só docs/estado/hooks-dormentes.md
  - [ ] `grep -rn "NotificationBell" docs/estado` → vazio
  - [ ] `grep -rn "NÃO getClaims\|NÃO `getClaims`" mem` → vazio
  - [ ] `head -3 .lovable/plan.md mem/index.md | grep -c HISTÓRICO` → 2
  - [ ] `grep -l "Superado em parte" docs/adr/0*.md | wc -l` → 9 (001, 005, 008, 009, os dois 012, 018, 035, 046)
  - [ ] cada "Superado em parte" cita um caminho que passa em `test -e` → 0 ausentes
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Inventário atualizado: FP-031, FP-032, FP-033, FP-037, FP-124, OBS-PEN-01, FP-042, OBS-LOV-01 → resolvido (E194)
  - [ ] Inventário atualizado: ET-300 → parcial, fecha na E196
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E195 · Registrar as regras de negócio e fechar a tabela de decisões do dono

- **Rastreio:** FP-100, OBS-DEC-01 (evidência na matriz)
- **Onda / ordem:** Fechamento · depois de E190 · paralelizável com nenhuma: fazer em sequência
- **Objetivo de negócio:** Decisão já tomada não é perguntada de novo.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D21 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** 
  - docs/contexto/regras/manual/ só tem README e modelo em branco; a seção A do documento gerado sai vazia. Parte das respostas já existe: papéis e rotas (mapa-repo.md, A-292), meta de 99,9%, horário e feriado (banco.md), abandono no denominador (src/lib/metrics/queue.ts:38-54), IA só no modelo barato (ai-gateway.ts:8), quem ouve gravação e guardar tudo (docs/agentes, 26 e 27/12).
  - 05-PROGRESSO.md:658-678 tem 19 perguntas, 16 sem resposta. O código já resolveu 030 (Vercel), 068 (0 linhas), 077 (Beta saiu), 091 (viewer não é oferecido), 100 (SIP), 103 (abandono entra), 142 (não liga sem lista), 154 (automático após 60 s), 177 (sugestão), 255 (sua regra: nada expira, #889 e #970) e 293. Seguem com você: 001, 037, 040, 155 e 280.
- **Escopo, fazer:**
  1. Criar regras.md a partir do modelo, preenchendo as seções 2 a 8 só com regra que tem fonte, citada ao lado.
  2. Listar na seção 9 as perguntas da decisão de regras de negócio.
  3. Rodar o gerador e conferir a seção A.
  4. Preencher as resolvidas com resposta, data e arquivo:linha ou número da etapa.
  5. Marcar 001, 037, 040, 155 e 280 como "aguardando o dono", com link para a decisão neste plano.
  6. Registrar que 091 e 103 foram escolha técnica e podem ser revistas pelo dono.
- **Escopo, NÃO fazer:** Não inventar regra; não editar os arquivos gerados em docs/contexto/regras. Não escrever resposta em nome do dono: dizer "resolvido no código".
- **Arquivos/objetos esperados:** `docs/contexto/regras/manual/regras.md` (novo); `docs/qa/05-PROGRESSO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] toda regra das seções 2 a 8 tem caminho de fonte que passa em `test -e` → 0 sem fonte
  - [ ] `git show origin/contexto:docs/contexto/regras/07-REGRAS-DE-NEGOCIO.md` após a rodada → seção A com o conteúdo de regras.md
  - [ ] linhas da tabela com resposta vazia → 0
  - [ ] linhas marcadas "aguardando o dono" → 5, salvo resposta nova do dono
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Inventário atualizado: FP-100, OBS-DEC-01 → resolvido (E195)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E196 · Refazer a medição do sistema e deixar um único documento de estado, com data e comando

- **Rastreio:** ET-300, ET-258 (evidência na matriz)
- **Onda / ordem:** Fechamento · depois de E190, E191, E194 · paralelizável com nenhuma: fazer em sequência
- **Objetivo de negócio:** Você passa a ter um retrato confiável do que funciona, no lugar de dois vencidos.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 07-ESTADO-APOS-PLANO.md (05/12) e 07-REMENSURO-ESTADO.md (04/12) dizem 101 chamadas e 315 a 336 migrations; hoje o repositório tem 410, o inventário de 28/12 conta 0 chamadas e docs/contratos/indicadores-360/hello.md já conta 43.268 antigas. O fechamento da onda 6 deixou sem medir as consultas por minuto do painel de fila e os re-renders do softphone.
- **Escopo, fazer:**
  1. Medir banco, código, testes, funções publicadas e rotinas, com o comando ao lado de cada número.
  2. No navegador, medir por 5 min as consultas de /queue-dashboard e os re-renders do softphone parado.
  3. Regravar 07-ESTADO-APOS-PLANO.md e carimbar 07-REMENSURO-ESTADO.md como histórico.
  4. Listar o que ficou aberto deste plano.
- **Escopo, NÃO fazer:** Não copiar número de documento antigo; o que não foi medido fica escrito como "não medido" e por quê.
- **Arquivos/objetos esperados:** `docs/qa/07-ESTADO-APOS-PLANO.md`; `docs/qa/07-REMENSURO-ESTADO.md`; `docs/qa/06-ONDA6-FECHAMENTO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] toda linha de tabela em 07-ESTADO-APOS-PLANO.md tem a coluna Comando preenchida → 0 vazias
  - [ ] 06-ONDA6-FECHAMENTO.md → consultas/min e re-renders com número e data, sem "não medido"
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
  - [ ] Inventário atualizado: ET-300, ET-258 → resolvido (E196)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E197 · Mini-auditoria das telas e funções tocadas pelo plano

- **Rastreio:** todos os IDs fechados em etapas de front e edge (matriz)
- **Onda / ordem:** Fechamento · depois de E196 · paralelizável com E198
- **Objetivo de negócio:** nada do que foi fechado voltou a quebrar.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O plano toca telas e funções em ondas longas, com vários agentes ao mesmo tempo. Uma correção de uma onda pode ter sido desfeita por outra.
- **Escopo, fazer:**
  1. Para cada ID fechado de tipo código-front ou edge, repetir o primeiro comando do checklist da etapa que o fechou.
  2. Anotar os que falham e reabrir o ID com a saída.
- **Escopo, NÃO fazer:** não auditar item fora deste plano.
- **Arquivos/objetos esperados:** `matriz_rastreabilidade.md`; `plano_200_etapas.csv`
- **Checklist de conclusão:**
  - [ ] 100% dos IDs fechados de front e edge têm resultado novo anotado
  - [ ] IDs com falha → reabertos no inventário, com a saída
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
- **Evidência a anexar no fechamento:** lista ID × comando × resultado.
- **Rollback:** nada muda em produção.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E198 · Mini-auditoria do banco, das rotinas e da publicação

- **Rastreio:** todos os IDs fechados em etapas de banco, infra e CI (matriz)
- **Onda / ordem:** Fechamento · depois de E196 · paralelizável com E197
- **Objetivo de negócio:** o que está em produção é o que o repositório diz.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Em 30/12 havia migration mergeada e ausente em produção e função no ar com código de dias antes.
- **Escopo, fazer:**
  1. Para cada migration deste plano, consultar o objeto criado em produção, não o registro de versões.
  2. Comparar funções publicadas com a `main`, por data de publicação.
  3. Ler as 3 últimas execuções de cada rotina criada.
- **Escopo, NÃO fazer:** não aplicar nem publicar nada aqui; divergência reabre a etapa de origem.
- **Arquivos/objetos esperados:** `supabase/migrations/`; `inventario/estado/banco.json`
- **Checklist de conclusão:**
  - [ ] Migrations do plano sem objeto em produção → 0, ou reabertas
  - [ ] Funções atrasadas em relação à `main` → 0, ou reabertas
  - [ ] Rotinas do plano com última execução `succeeded` → 100%, ou reabertas
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
- **Evidência a anexar no fechamento:** consultas e respostas.
- **Rollback:** nada muda em produção.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E199 · Reconciliar o inventário: todo ID resolvido, bloqueado ou descartado com motivo

- **Rastreio:** todos os IDs da matriz
- **Onda / ordem:** Fechamento · depois de E197 e E198 · paralelizável com nenhuma: fazer em sequência
- **Objetivo de negócio:** o dono sabe o que ficou pronto e o que ainda depende dele.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A auditoria de 05/12 marca o estado item a item e ainda é a referência dos agentes.
- **Escopo, fazer:**
  1. Trocar o estado de cada linha da matriz por resolvido (Exxx), bloqueado (Dxx) ou descartado (motivo).
  2. Levar o mesmo estado para `docs/audits/auditoria-pendencias-2026-12-05.md`.
  3. Listar os itens adiados do apêndice e dizer quais já podem começar.
- **Escopo, NÃO fazer:** não fechar ID sem a evidência da etapa.
- **Arquivos/objetos esperados:** `matriz_rastreabilidade.md`; `docs/audits/auditoria-pendencias-2026-12-05.md`
- **Checklist de conclusão:**
  - [ ] Linhas da matriz com estado diferente de resolvido, bloqueado ou descartado → 0
  - [ ] PR mergeada na `main` com CI verde
- **Evidência a anexar no fechamento:** link da PR e a contagem por estado.
- **Rollback:** reverter a PR de documentos.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E200 · Entregar o relatório final de cobertura ao dono

- **Rastreio:** todos os IDs da matriz
- **Onda / ordem:** Fechamento · depois de E199 · paralelizável com nenhuma: fazer em sequência
- **Objetivo de negócio:** uma página diz o que mudou no negócio e o que falta decidir.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O dono decide negócio, não código: o relatório é para ele.
- **Escopo, fazer:**
  1. Escrever `RELATORIO_FINAL.md` nesta pasta, com até 1 página: por onda, o que mudou para quem usa.
  2. Incluir números: itens resolvidos, bloqueados, descartados, etapas R3 aplicadas.
  3. Listar as decisões ainda sem resposta e o que cada uma segura.
- **Escopo, NÃO fazer:** não declarar pronto o que está bloqueado.
- **Arquivos/objetos esperados:** `RELATORIO_FINAL.md` (novo)
- **Checklist de conclusão:**
  - [ ] Soma de resolvidos, bloqueados e descartados = total de IDs da matriz
  - [ ] PR mergeada na `main` com CI verde
- **Evidência a anexar no fechamento:** link da PR.
- **Rollback:** reverter a PR de documentos.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
