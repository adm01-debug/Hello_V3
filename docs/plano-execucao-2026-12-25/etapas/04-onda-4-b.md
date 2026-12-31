# Onda 4: Ligar ou remover o que ficou solto

Objetivo: some o que não faz nada, sobram vagas de função e o que está pronto passa a ser usado. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E095 · Ligar a aba Erros da Observabilidade aos erros gravados no banco

- **Rastreio:** FP-057 (evidência na matriz)
- **Onda / ordem:** Onda 4 · sem dependência direta · paralelizável com E092, E093, E094, E096, E097
- **Objetivo de negócio:** A aba mostra os erros de todos os usuários, não só os da aba aberta.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O relator de erros já grava em `client_errors` (cerca de 5,2 mil linhas) e a tela `/admin/client-errors` já lê. A aba Erros de `/observability` usa `getErrorReports`, que zera a cada recarga. A nota A-389 dizia faltar tabela; ela existe.
- **Escopo, fazer:**
  1. Trocar `getErrorReports` por `useClientErrors` e `useClientErrorStats` na aba.
  2. Mostrar total em 24 horas, abertos e atalho para `/admin/client-errors`.
  3. Tratar carregando, erro de leitura e lista vazia como estados distintos.
- **Escopo, NÃO fazer:** Não criar tabela nem duplicar a tela de administração.
- **Arquivos/objetos esperados:** `src/components/observability/ErrorsTab.tsx`; `src/pages/ObservabilityDashboard.tsx`; `src/hooks/useClientErrors.ts`; `src/hooks/__tests__/useClientErrors.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `grep -rn "getErrorReports" src/pages src/components` não devolve linha.
  - [ ] Teste com 2 erros do banco mostra os 2 após recarregar.
  - [ ] Teste com falha de leitura mostra mensagem de erro, não "nenhum erro".
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Total da aba em produção confere com a contagem de `client_errors` em 24 horas.
  - [ ] Inventário atualizado: FP-057 → resolvido (E095)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit da PR; só front.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E096 · Preparar a função que resume os Web Vitals gravados

- **Rastreio:** FP-072 (evidência na matriz)
- **Onda / ordem:** Onda 4 · sem dependência direta · paralelizável com E092, E093, E094, E095, E099
- **Objetivo de negócio:** Existe leitura agregada (p75 por métrica e rota) de `performance_metrics`.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** `useTelemetry` grava em `performance_metrics` (cerca de 96,8 mil linhas, 35,6 MB) e nada lê. Trazer linhas cruas ao navegador estouraria o limite de 1000 da API.
- **Escopo, fazer:**
  1. Escrever função que recebe dias e devolve métrica, p75 e amostras, com `SECURITY INVOKER` para valer a política existente.
  2. Limitar o intervalo (máximo 30 dias) e checar o plano com `EXPLAIN`.
  3. Teste SQL: administrador recebe p75 certo, agente recebe zero linhas, anônimo não executa.
- **Escopo, NÃO fazer:** Não aplicar em produção nem apagar medições: a regra do dono é guardar tudo.
- **Arquivos/objetos esperados:** `supabase/migrations/*_web_vitals_resumo.sql` (novo); `supabase/tests/web_vitals_resumo_rls_test.sql` (novo); `src/hooks/telemetry/useTelemetry.ts`; `supabase/voltas/*_web_vitals_resumo.sql` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Teste SQL com 4 valores conhecidos recebe o p75 esperado.
  - [ ] Teste confirma recusa para anônimo.
  - [ ] `EXPLAIN` de 7 dias colado na PR.
  - [ ] PR aberta com CI verde e SQL de volta; aprovação humana registrada (quem e quando) antes do merge
  - [ ] PR mergeada; nada aplicado em produção nesta etapa
  - [ ] Inventário atualizado: FP-072 → parcial, fecha na E098
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** Descartar a PR; nada foi aplicado.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E097 · Aplicar em produção a função de resumo dos Web Vitals

- **Rastreio:** FP-072 (evidência na matriz)
- **Onda / ordem:** Onda 4 · depois de E096 · paralelizável com E093, E094, E095, E099, E100
- **Objetivo de negócio:** A função responde em produção para administrador e supervisor.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Função nova, sem mudar tabela nem dado. Depende só da preparação.
- **Escopo, fazer:**
  1. Aplicar pelo workflow `Aplicar migration (manual)` a partir da main, que recusa outro ramo.
  2. Executar com 7 dias e medir o tempo.
  3. Regenerar os tipos do front.
- **Escopo, NÃO fazer:** Não criar índice sem o plano mostrar necessidade.
- **Arquivos/objetos esperados:** `supabase/migrations/*_web_vitals_resumo.sql` (criado na E096); `.github/workflows/migrations.yml`; `src/integrations/supabase/types.ts`; `supabase/voltas/*_web_vitals_resumo.sql` (criado na E096)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] A função consta em `pg_proc` e devolve linhas para 7 dias.
  - [ ] `has_function_privilege` para `anon` devolve falso.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Em produção: Workflow `Aplicar migration (manual)` com o arquivo desta migration e releitura do banco `cfmlmcdyjuotqobjapng`.
  - [ ] Inventário atualizado: FP-072 → parcial, fecha na E098
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** `DROP FUNCTION` por migration; nenhum dado muda.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E098 · Mostrar na aba Vitals o que foi gravado e remover o coletor duplicado

- **Rastreio:** FP-072 (evidência na matriz)
- **Onda / ordem:** Onda 4 · depois de E097 · paralelizável com E094, E095, E099, E100, E101
- **Objetivo de negócio:** A aba mostra p75 real dos usuários, com um só coletor.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** `VitalsTab.tsx` usa `src/lib/web-vitals.ts`, iniciado em `main.tsx`, que mede só a aba aberta. `useTelemetry` já mede e grava as mesmas métricas.
- **Escopo, fazer:**
  1. Criar leitura da função de resumo e usar na aba, com número de amostras e período.
  2. Remover `initWebVitals`, `web-vitals.ts` e `useWebVitals.ts` se ficarem sem uso.
  3. Mostrar "Sem medições no período" quando vier vazio.
- **Escopo, NÃO fazer:** Não remover o `useTelemetry` nem mudar sua taxa de gravação.
- **Arquivos/objetos esperados:** `src/components/observability/VitalsTab.tsx`; `src/lib/web-vitals.ts`; `src/hooks/useWebVitals.ts`; `src/main.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `grep -rn "initWebVitals" src` não devolve linha.
  - [ ] Teste mostra p75 e amostras vindos da função.
  - [ ] Teste vazio encontra "Sem medições no período".
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: p75 mostrado em `/observability` confere com a função executada por leitura.
  - [ ] Inventário atualizado: FP-072 → resolvido (E098)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit da PR; só front.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E099 · Usar só o interpretador local no comando de voz

- **Rastreio:** FP-065 (evidência na matriz)
- **Onda / ordem:** Onda 4 · sem dependência direta · paralelizável com E096, E097, E098, E100, E101
- **Objetivo de negócio:** O comando de voz age sem pagar uma chamada de IA cujo resultado é ignorado.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O diálogo decide a ação com `parseVoiceIntent` no navegador; a chamada à edge `voice-command` (código em `handler.ts`) só rende um texto na tela e gasta IA. As #956 e #1013 deram reserva de provedor e limite de uso, mas o resultado segue ignorado. A edge não tem outro consumidor.
- **Escopo, fazer:**
  1. Trocar a chamada em `useVoiceCommand.ts` pelo resultado de `parseVoiceIntent`.
  2. Ajustar `ActiveCallDisplay.tsx` para executar ou dizer "comando não reconhecido".
  3. Apagar a pasta `voice-command`, o bloco no `config.toml` e o `VoiceCommandBodySchema`; regenerar o catálogo com `gerar-catalogo-edges.mjs`.
- **Escopo, NÃO fazer:** Não mudar a lista de comandos reconhecidos.
- **Arquivos/objetos esperados:** `src/hooks/useVoiceCommand.ts`; `src/components/voice/voice-intent.ts`; `src/components/calls/softphone/ActiveCallDisplay.tsx`; `supabase/functions/voice-command/index.ts`; `supabase/functions/voice-command/handler.ts`; `supabase/functions/_shared/ai-body-schemas.ts`; `scripts/inventario/gerar-catalogo-edges.mjs`; `supabase/config.toml`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `grep -rn "voice-command" src supabase/functions supabase/config.toml` não devolve chamada nem bloco.
  - [ ] Teste: "desligar" dispara a ação e frase desconhecida mostra aviso.
  - [ ] `node scripts/inventario/gerar-catalogo-edges.mjs --check` termina com código 0.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: Comando de voz em produção age sem requisição a `voice-command`.
  - [ ] Inventário atualizado: FP-065 → parcial, fecha na E105
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit; a edge publicada continua no ar até a próxima etapa da cadeia.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E100 · Salvar o plano do Coaching Copilot como tarefas de coaching

- **Rastreio:** FP-064 (evidência na matriz)
- **Onda / ordem:** Onda 4 · depois de E032 · paralelizável com E097, E098, E099, E101, E102
- **Objetivo de negócio:** O plano gerado continua disponível depois de sair da tela.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O cartão gera o plano com IA e guarda só no estado da tela; ao sair, some e gerar de novo custa outra chamada. A tabela `coaching_assignments` e o `useCoachingAssignments.create` já existem e servem.
- **Escopo, fazer:**
  1. Acrescentar "Salvar como tarefas": uma linha por item, com título, descrição, prioridade e prazo.
  2. Impedir gravação dupla do mesmo plano.
  3. Mostrar as tarefas já salvas do agente no cartão.
- **Escopo, NÃO fazer:** Não salvar sozinho sem o clique do supervisor nem criar tabela.
- **Arquivos/objetos esperados:** `src/components/coaching/CoachingCopilotCard.tsx`; `src/hooks/useCoachingAssignments.ts`; `src/hooks/__tests__/useCoachingAssignments.coverage.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Teste: salvar um plano de 3 itens chama a gravação 3 vezes e desabilita o botão.
  - [ ] Teste com erro de gravação mantém o plano na tela e mostra a falha.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Plano salvo em produção reaparece após recarregar a página.
  - [ ] Inventário atualizado: FP-064 → resolvido (E100)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit da PR; tarefas salvas ficam no banco.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E101 · Conferir os vetores da base de conhecimento e liberar a busca semântica ao agente

- **Rastreio:** FP-013 (evidência na matriz)
- **Onda / ordem:** Onda 4 · sem dependência direta · paralelizável com E098, E099, E100, E103, E104
- **Objetivo de negócio:** O agente acha o artigo pelo sentido e continua sem poder reindexar.
- **Tipo:** verificação + edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - A indexação usa só `OPENROUTER_API_KEY` (`embed-kb-article/index.ts`), sem a reserva de provedor que a #956 deu a quatro funções de chat. O tamanho da tabela (320 kB para cerca de 20 artigos, retrato de 25/12) sugere vetores ausentes. Só leitura no banco confirma.
  - `embed-kb-article` exige supervisor também para a busca por texto, então o agente cai calado na busca por palavra. A mesma edge faz as duas coisas.
- **Escopo, fazer:**
  1. Rodar por leitura: total de publicados e `count(*) filter (where embedding is null)`.
  2. Ler os registros da edge `embed-kb-article` dos últimos 30 dias.
  3. Se há nulos ou erro de chave, anotar o provedor a usar na etapa que indexa os artigos; se não, registrar que a base está indexada.
  4. Separar a autorização: gerar vetor da consulta para qualquer logado; indexar artigo só supervisor ou administrador.
  5. Manter o limite de uso que a edge já aplica, também para o agente.
  6. No front, dizer "busca por palavra" quando a semântica falhar.
- **Escopo, NÃO fazer:** Não reindexar nem ler valor de chave. Não expor artigos não publicados ao agente.
- **Arquivos/objetos esperados:** `supabase/functions/embed-kb-article/index.ts`; `ESTADO_ATUAL.md`; `supabase/functions/embed-kb-article/__tests__/*`; `src/hooks/useKnowledgeBase.ts`; `src/pages/__tests__/Knowledge.semantic.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `ESTADO_ATUAL.md` traz total, nulos e data da leitura.
  - [ ] A situação do provedor consta como "responde" ou "falha", com data do registro.
  - [ ] Teste Deno: agente busca (200) e agente indexa (403).
  - [ ] Teste do front mostra o aviso quando a edge falha.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: Log do `deploy-edge.yml` lista `embed-kb-article` entre os alvos publicados.
  - [ ] Inventário atualizado: FP-013 → parcial, fecha na E102
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit do documento. Reverter o commit; a edge anterior é republicada.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E102 · Renovar o vetor do artigo ao publicar ou editar

- **Rastreio:** FP-013 (evidência na matriz)
- **Onda / ordem:** Onda 4 · depois de E101 · paralelizável com E099, E100, E103, E104, E105
- **Objetivo de negócio:** Artigo editado passa a ser achado pelo conteúdo novo.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** `useUpsertArticle` grava o artigo e não toca no vetor; só o botão de reindexar preenche os que estão nulos, então texto editado mantém o vetor antigo.
- **Escopo, fazer:**
  1. Após salvar artigo publicado com título ou texto alterado, chamar a indexação daquele artigo.
  2. Se a indexação falhar, manter o artigo salvo e avisar "busca semântica pendente".
  3. Cobrir criação, edição de texto e edição só de etiqueta.
- **Escopo, NÃO fazer:** Não bloquear o salvamento por falha de IA nem criar gatilho no banco.
- **Arquivos/objetos esperados:** `src/hooks/useKnowledgeBase.ts`; `src/pages/Knowledge.tsx`; `src/hooks/__tests__/useKnowledgeBase.coverage.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Teste: mudar o texto chama a indexação uma vez.
  - [ ] Teste: mudar só etiqueta não chama.
  - [ ] Teste com falha mantém o artigo salvo e mostra a pendência.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Artigo editado em produção fica com vetor novo (leitura da linha).
  - [ ] Inventário atualizado: FP-013 → parcial (E102); o resto está adiado (seção 8 do plano)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit da PR; só front.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
