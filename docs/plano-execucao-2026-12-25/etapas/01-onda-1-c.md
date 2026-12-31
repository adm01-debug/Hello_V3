# Onda 1: Verdade na tela e para o cliente

Objetivo: a tela, o site e os alertas deixam de afirmar o que não aconteceu. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E022 · Conferir a origem de cada número mostrado nas páginas

- **Rastreio:** OBS-LED2-01 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E019, E020, E021, E024, E025
- **Objetivo de negócio:** Saber, arquivo por arquivo, se todo número e selo de src/pages vem de fonte real.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A nota A-383 registra que a caça a dado fabricado foi feita por padrão de texto e que falta a leitura semântica de src/pages. Os 6 painéis citados no ESTADO_ATUAL já foram conferidos.
- **Escopo, fazer:**
  1. Listar todo número, selo, gráfico e lista exibido em `src/pages` e a consulta que o alimenta.
  2. Classificar cada um: real, zero por falta de dado, fixo no código ou calculado errado, com arquivo e linha.
  3. Registrar a tabela no `ESTADO_ATUAL.md`: se fixo ou errado, abrir correção com ID; se tudo real, fechar o item.
- **Escopo, NÃO fazer:** Não corrigir código nesta etapa nem repetir o que as etapas de painel desta onda já corrigem.
- **Arquivos/objetos esperados:** `ESTADO_ATUAL.md`; `src/pages/*`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] A tabela cobre 100% dos arquivos .tsx de `src/pages` (contagem do `find` igual à da tabela).
  - [ ] Cada linha "fixo" ou "errado" tem arquivo, linha e ID de correção.
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
  - [ ] Inventário atualizado: OBS-LED2-01 → resolvido (E022)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** Reverter o commit do documento.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E023 · Conferir a origem de cada número mostrado nos componentes

- **Rastreio:** OBS-LED2-02 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E020, E021, E024, E025, E026
- **Objetivo de negócio:** Saber, arquivo por arquivo, se todo número e selo de src/components vem de fonte real.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A nota A-383 registra que a caça a dado fabricado foi feita por padrão de texto e que falta a leitura semântica de src/components. A leitura parcial já achou painel inicial, executivo e qualidade VoIP.
- **Escopo, fazer:**
  1. Listar todo número, selo, gráfico e lista exibido em `src/components` e a consulta que o alimenta.
  2. Classificar cada um: real, zero por falta de dado, fixo no código ou calculado errado, com arquivo e linha.
  3. Registrar a tabela no `ESTADO_ATUAL.md`: se fixo ou errado, abrir correção com ID; se tudo real, fechar o item.
- **Escopo, NÃO fazer:** Não corrigir código nesta etapa nem repetir o que as etapas de painel desta onda já corrigem.
- **Arquivos/objetos esperados:** `ESTADO_ATUAL.md`; `src/components/*`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] A tabela cobre 100% dos arquivos .tsx de `src/components` (contagem do `find` igual à da tabela).
  - [ ] Cada linha "fixo" ou "errado" tem arquivo, linha e ID de correção.
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
  - [ ] Inventário atualizado: OBS-LED2-02 → parcial, fecha na E040
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** Reverter o commit do documento.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E024 · Preparar a correção das funções do painel inicial

- **Rastreio:** OBS-LED2-02 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E020, E021, E022, E023, E027
- **Objetivo de negócio:** `get_queue_stats` e `get_dashboard_stats` devolvem nulo sem dado e variação calculada.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Sem nenhuma chamada, `get_queue_stats` devolve nível de serviço 100; com chamadas, divide atendidas pelo total em vez de usar o limiar de espera. `get_dashboard_stats` devolve variação de duração e de taxa fixa em 0 "vs ontem" e corta o dia em UTC.
- **Escopo, fazer:**
  1. Partir da definição de produção (`pg_get_functiondef`), não da migration antiga `20260522144442`.
  2. Escrever migration e volta: nulo sem chamada, nível por `service_level_threshold_seconds`, variação contra ontem, dia de São Paulo, `origem_sistema is distinct from 'bitrix'`.
  3. Criar teste SQL com 0 chamadas, 1 dentro e 1 fora do limiar.
- **Escopo, NÃO fazer:** Não aplicar em produção, não mudar nomes dos campos nem os grants existentes.
- **Arquivos/objetos esperados:** `supabase/migrations/*_painel_inicial_stats_reais.sql` (novo); `supabase/tests/painel_inicial_stats_rls_test.sql` (novo); `supabase/migrations/20260522144442_6afe1433-a0eb-47d9-a4ed-80dda371fc09.sql`; `supabase/voltas/*_painel_inicial_stats_reais.sql` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] O teste SQL com zero chamadas recebe `serviceLevelPercent` nulo.
  - [ ] O teste com 1 de 2 dentro do limiar recebe 50.
  - [ ] `node scripts/ci/check-migrations.mjs` termina com código 0.
  - [ ] Chamada de hoje com `origem_sistema = 'bitrix'` não muda nenhum campo no teste SQL.
  - [ ] PR aberta com CI verde e SQL de volta; aprovação humana registrada (quem e quando) antes do merge
  - [ ] PR mergeada; nada aplicado em produção nesta etapa
  - [ ] Inventário atualizado: OBS-LED2-02 → parcial, fecha na E040
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** Descartar a PR; nada foi aplicado.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E025 · Aplicar as funções corrigidas do painel inicial

- **Rastreio:** OBS-LED2-02 (evidência na matriz)
- **Onda / ordem:** Onda 1 · depois de E024 · paralelizável com E022, E023, E026, E027, E028
- **Objetivo de negócio:** As duas funções corrigidas valem em produção.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A preparação deixou migration e teste prontos. A tela atual lê `serviceLevelPercent ?? 0`, então nulo aparece como 0% até a etapa da tela; aplicar perto da publicação do front.
- **Escopo, fazer:**
  1. Guardar o `pg_get_functiondef` das duas funções antes de aplicar.
  2. Aplicar pelo workflow `Aplicar migration (manual)` a partir da main, que recusa outro ramo.
  3. Executar as duas funções e conferir os campos devolvidos.
- **Escopo, NÃO fazer:** Não alterar tabelas nem dados de chamadas.
- **Arquivos/objetos esperados:** `supabase/migrations/*_painel_inicial_stats_reais.sql` (criado na E024); `.github/workflows/migrations.yml`; `supabase/voltas/*_painel_inicial_stats_reais.sql` (criado na E024)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] A versão da migration consta em `supabase_migrations.schema_migrations`.
  - [ ] `select get_queue_stats()` num dia sem chamada devolve `serviceLevelPercent` nulo.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Em produção: Workflow `Aplicar migration (manual)` com o arquivo desta migration e releitura do banco `cfmlmcdyjuotqobjapng`.
  - [ ] Inventário atualizado: OBS-LED2-02 → parcial, fecha na E040
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Rodar a volta escrita na preparação, com a definição guardada.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E026 · Mostrar "sem dado" no painel inicial e no executivo em vez de 0% ou 100%

- **Rastreio:** OBS-LED2-02 (evidência na matriz)
- **Onda / ordem:** Onda 1 · depois de E024 · paralelizável com E023, E025, E027, E028, E029
- **Objetivo de negócio:** Dia sem chamada ou sem avaliação aparece vazio, e os gráficos respeitam o período escolhido.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - `QueueStatus.tsx` mostra `serviceLevelPercent ?? 0` com barra de progresso, e `Index.tsx` passa variação sempre presente aos cartões. A taxa de atendimento de 0% num dia vazio ainda pinta o cartão de vermelho piscando.
  - Em `/executive`, com período "hoje" o gráfico de 7 dias zera os 6 dias anteriores, o sentimento soma todos os resumos sem filtro e a tendência só vale em mês ou tudo. Dia ou agente sem avaliação vira nota 0 e "0.0/10", também na evolução do ranking.
- **Escopo, fazer:**
  1. Tratar nulo em `QueueStatus.tsx` como "Sem chamadas hoje", sem barra.
  2. Em `Index.tsx`, omitir a variação quando vier nula e não alertar taxa quando `totalCallsToday` for 0.
  3. Ajustar o tipo em `useDashboardData.ts` e cobrir os dois casos em teste.
  4. Buscar os últimos 14 dias à parte para gráfico e tendência, e filtrar sentimento pelas sessões do período.
  5. Devolver nulo quando não há avaliação em `useExecutiveDashboard.ts` e `useAgentRanking.ts`.
  6. Mostrar "Sem avaliações" em `KPICards.tsx` e buraco na linha de `PerformanceEvolutionChart.tsx`.
- **Escopo, NÃO fazer:** Não mexer em ordem, tamanho ou estilo dos cartões. Não mudar o conjunto de períodos nem a fórmula das médias.
- **Arquivos/objetos esperados:** `src/components/dashboard/QueueStatus.tsx`; `src/pages/Index.tsx`; `src/hooks/useDashboardData.ts`; `src/hooks/__tests__/useDashboardData.coverage.test.tsx`; `src/hooks/useExecutiveDashboard.ts`; `src/hooks/useAgentRanking.ts`; `src/components/executive/KPICards.tsx`; `src/components/ranking/PerformanceEvolutionChart.tsx`; `src/hooks/__tests__/useExecutiveDashboard.coverage.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Teste com `serviceLevelPercent: null` encontra "Sem chamadas hoje" e não encontra "%".
  - [ ] Teste com variação nula não encontra "vs ontem".
  - [ ] Teste com período "hoje" e chamada ontem mostra a chamada de ontem no gráfico.
  - [ ] Teste sem avaliações recebe média nula e a tela mostra "Sem avaliações".
  - [ ] Teste com resumo fora do período não conta no sentimento.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: No painel inicial de produção, num dia sem chamada, não aparece 100% nem cartão vermelho.
  - [ ] Em produção: Em `/executive` de produção, sem avaliações, não aparece "0.0/10".
  - [ ] Inventário atualizado: OBS-LED2-02 → parcial, fecha na E040
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit da PR; só front.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E027 · Devolver o histórico diário de status pela edge pública de saúde

- **Rastreio:** OBS-EST-06 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E023, E024, E025, E026, E030
- **Objetivo de negócio:** `health-check` entrega o agregado diário que o visitante precisa, sem abrir função do banco.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A rota `/status` é pública e lê `status_trunk_daily` e `status_webhook_daily`, que hoje só aceitam usuário logado. O visitante vê erro. A edge `health-check` já responde sem login e roda com permissão de servidor.
- **Escopo, fazer:**
  1. Incluir em `health-check` um bloco `daily` com data e percentual por componente, lido das duas funções.
  2. Expor só agregados: nada de nome de tronco, host ou mensagem de erro.
  3. Cobrir com teste Deno: dia com medida, dia sem medida (nulo) e falha da leitura.
- **Escopo, NÃO fazer:** Não devolver execução das funções ao papel anônimo.
- **Arquivos/objetos esperados:** `supabase/functions/health-check/index.ts`; `supabase/functions/health-check/__tests__/daily_test.ts` (novo); `supabase/migrations/20261204011000_status_diario_publico.sql`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `deno test -A supabase/functions/health-check/` passa com os 3 casos.
  - [ ] Dia sem medida sai como `null`, nunca 100 nem 0.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: Log do `deploy-edge.yml` lista `health-check` entre os alvos publicados.
  - [ ] Inventário atualizado: OBS-EST-06 → parcial, fecha na E028
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit; a edge anterior é republicada pelo workflow.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E028 · Fazer a página de status usar a edge e dizer a verdade sobre medição

- **Rastreio:** OBS-EST-06 (evidência na matriz)
- **Onda / ordem:** Onda 1 · depois de E027 · paralelizável com E025, E026, E029, E030, E031
- **Objetivo de negócio:** Visitante vê status e histórico; queda de tronco aparece mesmo sem dado de webhook.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Com webhooks sem amostra, a tela mostra "Sem medição" mesmo com tronco abaixo do alvo, e escreve "sem incidentes" nos dias em que nada foi medido.
- **Escopo, fazer:**
  1. Ler o bloco `daily` do `health-check` em vez das duas funções do banco.
  2. Calcular o geral pelo pior componente medido e listar à parte os sem medição.
  3. Trocar "sem incidentes" por "sem medição" nos dias nulos.
- **Escopo, NÃO fazer:** Não exigir login na rota nem mostrar detalhe interno de tronco.
- **Arquivos/objetos esperados:** `src/pages/Status.tsx`; `src/hooks/useHealthCheck.ts`; `src/pages/__tests__/Status.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Teste com tronco degradado e webhooks nulos mostra "Degradado".
  - [ ] Teste com dia nulo não encontra "sem incidentes".
  - [ ] `grep -n "status_trunk_daily" src/pages/Status.tsx` não devolve linha.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Janela anônima em https://hello-v3.vercel.app/status mostra o histórico sem erro.
  - [ ] Inventário atualizado: OBS-EST-06 → resolvido (E028)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit da PR; só front.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E029 · Medir a meta de webhooks nos envios reais e não pintar vazio de verde

- **Rastreio:** OBS-SLO-01, OBS-SLO-02 (evidência na matriz)
- **Onda / ordem:** Onda 1 · depois de E027 · paralelizável com E026, E028, E030, E031, E032
- **Objetivo de negócio:** Taxa de erro e p95 saem dos envios do servidor; sem amostra aparece "sem amostra".
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O `health-check` lê `webhook_flush_metrics`, que só o navegador grava e está vazia em produção. Os envios de hoje passam por `outbox_entregas` e pela edge `eventos-despachante`. Percentil de lista vazia vira 0 ms e o cartão do `/admin/slo` fica verde.
- **Escopo, fazer:**
  1. Na janela, contar entregas e falhas de `outbox_entregas`; duração = `entregue_em` menos `reservado_em` (⚠ confirmar se o envio limpa `reservado_em`).
  2. Devolver `p95_latency_ms` nulo sem amostra e tratar nulo no `SloDashboard.tsx`.
  3. Atualizar a fonte no `SLI_SLO.md` e cobrir vazio, sucesso e falha em teste Deno.
- **Escopo, NÃO fazer:** Não mudar os alvos de SLO nem o despacho de eventos.
- **Arquivos/objetos esperados:** `supabase/functions/health-check/index.ts`; `supabase/functions/health-check/__tests__/slo-targets_test.ts`; `src/pages/admin/SloDashboard.tsx`; `docs/observabilidade/SLI_SLO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Teste sem envios devolve erro e p95 nulos.
  - [ ] Teste com 1 falha em 10 devolve 10% de erro.
  - [ ] `grep -n "webhook_flush_metrics" supabase/functions/health-check/index.ts` não devolve linha.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: Log do `deploy-edge.yml` lista `health-check` entre os alvos publicados. `/admin/slo` mostra tentativas reais.
  - [ ] Inventário atualizado: OBS-SLO-01, OBS-SLO-02 → resolvido (E029)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit; a edge anterior é republicada.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E030 · Fazer a aba "Performance Agentes" respeitar o período do relatório

- **Rastreio:** FP-060 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E027, E028, E029, E031, E032
- **Objetivo de negócio:** Tabela e gráfico por agente usam o mesmo período do filtro.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O filtro de período vale para as outras abas, mas a de agentes chama `get_agent_performance` (`Reports.tsx:70`), que não recebe data e soma todas as chamadas do Hello. Ligação antiga e arquivada já ficam fora dela. A exportação saiu da tela de propósito (#989).
- **Escopo, fazer:**
  1. Agregar por agente a partir das chamadas do período em `useDashboardData.ts` (`useReportStats`), incluindo `agent_name`.
  2. Ler por páginas, já que a API corta em 1000 linhas.
  3. Usar esse resultado na tabela e no gráfico; o gestor vê só a própria equipe, como nas regras de `call_sessions`.
- **Escopo, NÃO fazer:** Não alterar a função do banco nem trazer de volta botão de exportar (regra E163).
- **Arquivos/objetos esperados:** `src/pages/Reports.tsx`; `src/hooks/useDashboardData.ts`; `src/hooks/__tests__/useDashboardData.reportPeriod.test.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Teste: chamada fora do período não entra na soma do agente.
  - [ ] Teste com 1001 chamadas soma 1001.
  - [ ] `grep -n "get_agent_performance" src/pages/Reports.tsx` não devolve linha.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Em `/reports`, trocar de "7 dias" para "30 dias" muda a aba de agentes ou mostra vazio coerente.
  - [ ] Inventário atualizado: FP-060 → resolvido (E030)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit da PR; só front.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E031 · Somar todas as contas e negócios nos totais, não só a página carregada

- **Rastreio:** ET-237 (evidência na matriz)
- **Onda / ordem:** Onda 1 · sem dependência direta · paralelizável com E028, E029, E030, E032, E033
- **Objetivo de negócio:** Total, risco, receita e previsão valem para o conjunto filtrado inteiro.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Os cartões de resumo somam os 50 itens já carregados e um aviso explica isso. Quem lê o pipeline ou a receita vê um número menor que o real. O projeto já tem leitura paginada em `exportacao-paginada.ts`.
- **Escopo, fazer:**
  1. Criar leitura só das colunas dos totais, por páginas, com os mesmos filtros da lista.
  2. Trocar a origem dos cartões em `Accounts.tsx` e `Deals.tsx` e remover o aviso.
  3. Mostrar carregando ou erro no cartão, nunca soma parcial.
- **Escopo, NÃO fazer:** Não aumentar o tamanho da página da lista.
- **Arquivos/objetos esperados:** `src/pages/Accounts.tsx`; `src/pages/Deals.tsx`; `src/hooks/useAccounts.ts`; `src/hooks/useDeals.ts`; `src/lib/exportacao-paginada.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Teste com 51 contas mostra total 51 nos cartões.
  - [ ] Teste com falha na segunda página mostra erro, não soma parcial.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Em `/deals`, o total do pipeline confere com `select sum(...)` de leitura com o mesmo filtro.
  - [ ] Inventário atualizado: ET-237 → resolvido (E031)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit da PR; só front.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
