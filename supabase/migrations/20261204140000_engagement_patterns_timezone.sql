-- Etapa 116 — Fuso usado no calculo da "melhor hora para contatar".
--
-- `compute-best-time` calculava a hora com `getHours()` (UTC no Deno), 3 horas
-- a frente de Brasilia. A edge passou a agregar no fuso da operacao
-- (`OPERATION_TIME_ZONE`, padrao `America/Sao_Paulo`) e grava aqui qual fuso
-- usou, para a tela nao precisar adivinhar.
--
-- As linhas antigas ficam com `timezone` NULL de proposito: o `best_hour`
-- delas foi calculado em UTC e esta 3 horas adiantado. Marcar como NULL e o
-- que a tela usa para rotular o valor como desatualizado em vez de exibir
-- numero errado como se fosse certo.

ALTER TABLE public.contact_engagement_patterns
  ADD COLUMN IF NOT EXISTS timezone text;

COMMENT ON COLUMN public.contact_engagement_patterns.timezone IS
  'Fuso IANA usado no calculo de best_hour/hourly_distribution (etapa 116). NULL = valor antigo calculado em UTC, 3h adiantado no Brasil.';