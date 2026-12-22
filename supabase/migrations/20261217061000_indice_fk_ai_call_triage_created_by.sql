-- Fecha a unica FK de public.* que continua sem indice de cobertura.
--
-- A entrega 20261213220000_indices_fk_sem_cobertura.sql criou 12 indices, entre
-- eles ai_call_triage(follow_up_callback_id) -- e deixou de fora
-- ai_call_triage(created_by), que tambem e FK. Medido em 2026-12-17 num Postgres
-- descartavel com as 374 migrations do repositorio aplicadas: a consulta de FK
-- sem indice de cobertura devolve exatamente uma linha,
-- ai_call_triage_created_by_fkey.
--
-- A lint de producao (docs/contexto/supabase/lints.md, coleta de 2026-12-17)
-- ainda lista as 12 anteriores porque a 20261213220000 esta mergeada e ainda nao
-- foi aplicada no banco; nao ha nada a refazer para elas.
--
-- Sem indice, DELETE/UPDATE em user_profiles precisa varrer ai_call_triage
-- inteira para validar a FK.
create index concurrently if not exists idx_ai_call_triage_created_by
  on public.ai_call_triage (created_by);
