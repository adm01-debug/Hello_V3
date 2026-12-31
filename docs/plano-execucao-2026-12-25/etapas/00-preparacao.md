# Preparação

Objetivo: confirmar o ponto de partida. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E001 · Reconferir a `main`, as PRs abertas e o que mudou desde 31/12

- **Rastreio:** FP-164, ET-300
- **Onda / ordem:** Preparação · sem dependência direta · paralelizável com nenhuma: fazer em sequência
- **Objetivo de negócio:** ninguém refaz trabalho pronto nem mexe em arquivo de outra PR.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O plano foi conferido em `441e2bfe` (31/12). De 25 a 31/12 entraram 85 commits, que fecharam parte dos itens; o ritmo deve continuar. Em 31/12 às 01h20 (Brasília) havia uma PR aberta, a #921: o arquivo que ela traz ficou fora de propósito na #954, então o caminho é fechar sem merge. A #932 e a #957 foram fechadas sem merge minutos antes.
- **Escopo, fazer:**
  1. Rodar `git log --oneline 441e2bfe..origin/main` e cruzar os arquivos mudados com a coluna de arquivos das etapas ainda pendentes.
  2. Marcar no CSV, com `🔄`, cada etapa cujo arquivo mudou, e com `resolvido por terceiros` a que já foi feita, com o número da PR.
  3. Listar as PRs abertas e anotar quais etapas elas tocam.
- **Escopo, NÃO fazer:** não corrigir nada nesta etapa.
- **Arquivos/objetos esperados:** `plano_200_etapas.csv`
- **Checklist de conclusão:**
  - [ ] Saída de `git log --oneline 441e2bfe..origin/main | wc -l` anotada, com a data
  - [ ] Lista de PRs abertas anotada, com os arquivos de cada uma
  - [ ] Toda etapa pendente com arquivo alterado está marcada com `🔄` no CSV
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
- **Evidência a anexar no fechamento:** saída dos dois comandos e o commit do CSV.
- **Rollback:** reverter o commit do CSV.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E002 · Medir em produção quais migrations da `main` ainda não foram aplicadas

- **Rastreio:** ET-037, OBS-BTX-04, OBS-LED-01
- **Onda / ordem:** Preparação · depois de E001 · paralelizável com E003, E004, E005
- **Objetivo de negócio:** nenhuma etapa de banco parte de uma suposição sobre a produção.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A medição de 30/12 (`docs/BANCO-FORA-DO-AR.md`) achou objetos ausentes de 5 migrations: discagem decidida no banco, lead captado, indicadores 360, sessão revogada e, em parte, espelho de RH só para a gestão. `20261228100000` e `20261230230000` não aparecem nela. Só a primeira pertence a um item deste plano (ET-037, E048).
- **Escopo, fazer:**
  1. Repetir a medição por objeto (`to_regprocedure`, `pg_trigger`, `pg_policies`, `cron.job`), só com SELECT, para todas as migrations posteriores a 27/12.
  2. Montar a lista: aplicada, ausente, parcial.
  3. Levar a lista ao dono, para ele autorizar as que são de outro trabalho.
- **Escopo, NÃO fazer:** não aplicar nenhuma migration nesta etapa.
- **Arquivos/objetos esperados:** `docs/BANCO-FORA-DO-AR.md`; `supabase/migrations/`
- **Checklist de conclusão:**
  - [ ] Cada migration posterior a 27/12 tem estado aplicada, ausente ou parcial, com a consulta usada
  - [ ] `select to_regprocedure('public.pode_discar(text,timestamptz)')` → resultado anotado
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
- **Evidência a anexar no fechamento:** tabela com as consultas e as respostas.
- **Rollback:** nada muda em produção.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E003 · Conferir quais segredos existem no GitHub e no Supabase, só pelos nomes

- **Rastreio:** FP-163, OBS-BTX-02, OBS-TEL-02
- **Onda / ordem:** Preparação · depois de E001 · paralelizável com E002, E004, E005
- **Objetivo de negócio:** etapa que depende de uma chave não começa para parar no meio.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Várias etapas exigem segredo que a auditoria deu como ausente: remetente de e-mail (`RESEND_API_KEY`, `FROM_EMAIL`, `ADMIN_EMAIL`), `promo_eventos_hmac_singu` no Vault e `TURN_URL` com `TURN_SHARED_SECRET`.
- **Escopo, fazer:**
  1. Listar os nomes dos segredos das funções no projeto `cfmlmcdyjuotqobjapng` e os do repositório no GitHub.
  2. Listar os nomes no Vault: `select name from vault.secrets`.
  3. Anotar, por etapa, qual nome falta.
- **Escopo, NÃO fazer:** não ler, copiar nem imprimir valor de segredo.
- **Arquivos/objetos esperados:** nenhum arquivo do repositório muda
- **Checklist de conclusão:**
  - [ ] Tabela nome do segredo × existe (sim ou não), sem nenhum valor
  - [ ] Etapas que dependem de nome ausente marcadas no CSV
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
- **Evidência a anexar no fechamento:** a tabela de nomes.
- **Rollback:** nada muda em produção.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E004 · Provar que o agente lê deploys, variáveis e domínio do projeto hello-v3 na Vercel

- **Rastreio:** FP-182 (evidência na matriz)
- **Onda / ordem:** Preparação · sem dependência direta · paralelizável com E002, E003, E005
- **Objetivo de negócio:** Toda etapa futura passa a confirmar sozinha se a mudança entrou no ar.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O acesso existe desde 31/12: o conector lê o projeto. O que ele mostra é o problema: a última publicação `READY` do site é de 27/12 às 18h48 (`c5475a47`, #970). Todo merge depois dela aparece `BLOCKED`, até `903401b0`: são 55 commits na `main` entre as duas, 21 deles com mudança de tela ou de configuração do site. Gifts, Estoki e Champions, no mesmo time, publicam normalmente. A API não diz o motivo do bloqueio (⚠ confirmar no painel). docs/agentes/lovable-deploy.md:33-49 registra um bloqueio parecido em novembro, por autor de commit.
- **Escopo, fazer:**
  1. Abrir no painel da Vercel o último deploy `BLOCKED` do projeto prj_i2sRUaJ5ORrWDPyhzdyZZkiRkDC8 e transcrever o motivo.
  2. Comparar com um projeto do mesmo time que publica: conexão com o GitHub, autor do commit e proteção de deploy.
  3. Levar ao dono a causa e o conserto. Com o sim dele, destravar e publicar a `main`.
  4. Registrar em trilha-de-producao.md a data, o commit no ar e como repetir a consulta.
- **Escopo, NÃO fazer:** Não trocar o autor do commit para passar pelo bloqueio; não mudar variável, domínio nem proteção sem o sim do dono; não anotar valor de variável.
- **Arquivos/objetos esperados:** `docs/agentes/trilha-de-producao.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Motivo do bloqueio transcrito, com o id do deploy
  - [ ] Último deploy de produção `READY`, com SHA igual ao de `git rev-parse origin/main`
  - [ ] trilha-de-producao.md → seção "Acesso do agente" com data, comando e resultado
  - [ ] Enquanto isto não fechar, nenhuma etapa que pede deploy `READY` pode ser marcada como concluída
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
  - [ ] Inventário atualizado: FP-182 → resolvido (E004)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** git revert da PR de documento.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E005 · Conferir em produção horário de discagem, roteamento, habilidades e limite de linhas

- **Rastreio:** OBS-PRG-01, FP-011, FP-027, FP-028 (evidência na matriz)
- **Onda / ordem:** Preparação · sem dependência direta · paralelizável com E002, E003, E004
- **Objetivo de negócio:** Evita que a empresa inteira fique sem conseguir ligar por falta de um cadastro.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - O livro de progresso marca o A-297 como NÃO VERIFICADO: bloqueio real de lista e janela de horário. O inventário de 28/12 mostra `calling_hours_config` com 2 linhas e `holidays` com 14; falta saber se há linha ativa e se o horário é o da empresa. Sem linha ativa, `check_calling_hours` recusa toda discagem.
  - O motor `_shared/routing-rules.ts` (A-294) e as habilidades (A-295) foram entregues, mas `routing_rules` tem 0 linhas (28/12). A capacidade soma `max_channels` dos troncos ativos; com 1 tronco real de 1 canal, o valor esperado é 1.
- **Escopo, fazer:**
  1. Ler `select count(*) filter (where is_active) from calling_hours_config`.
  2. Se der 0 → pedir ao dono o horário e cadastrar pela tela de compliance; se houver linha → anotar os horários.
  3. Chamar `check_calling_hours` dentro e fora da janela e registrar as respostas no livro de progresso.
  4. Contar `routing_rules` e `agent_skills` com SELECT.
  5. Se 0 regras → pedir ao gestor que crie uma pela tela e uma conversa de teste a use; se houver → ler as últimas aplicações.
  6. Abrir o resumo executivo de VoIP e comparar `capacity.cap` com a soma dos troncos ativos.
- **Escopo, NÃO fazer:** Não inserir horário por SQL nem discar para cliente real. Não criar regra por SQL nem redistribuir conversas reais.
- **Arquivos/objetos esperados:** `docs/qa/05-PROGRESSO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Consulta à tabela → número de linhas ativas anotado, maior que 0 ao fim da etapa.
  - [ ] `check_calling_hours` → verdadeiro em horário comercial e falso às 23h, com as duas respostas no livro.
  - [ ] `capacity.cap` da tela = `select sum(max_channels) from voip_trunks where is_active` (os dois números anotados).
  - [ ] Conversa de teste → atendente igual ao da regra, com o id da conversa no livro.
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
  - [ ] Em produção: Discagem em horário comercial não é recusada com o motivo de horário.
  - [ ] Em produção: Conversa que cumpre a regra de teste cai no atendente previsto.
  - [ ] Inventário atualizado: OBS-PRG-01, FP-011, FP-028 → resolvido (E005)
  - [ ] Inventário atualizado: FP-027 → parcial, fecha na E164
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Desfazer pela tela o horário cadastrado. Desativar pela tela a regra de teste.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
