-- Indices para as 12 chaves estrangeiras de public que nao tinham indice de cobertura.
--
-- Evidencia (producao, medido em 2026-12-13 via Management API):
--   select c.conname, cl.relname, ... from pg_constraint c join pg_class cl ...
--   where c.contype = 'f' and not exists (select 1 from pg_index i
--     where i.indrelid = c.conrelid and i.indkey::int2[] @> c.conkey);   -- 12 linhas
--
-- Por que importa:
--   - Postgres nao cria indice para o lado filho da FK. Sem ele, cada DELETE/UPDATE no pai
--     faz varredura completa da tabela filha para checar a referencia (e o `on delete cascade`
--     fica O(n) por linha removida).
--   - `client_errors` e o caso concreto hoje: 4.867 linhas, 6.976 kB, 231 varreduras sequenciais.
--     As demais estao pequenas, mas sao tabelas de historico/fila que so crescem.
--
-- Custo: 12 indices em tabelas pequenas (a maior com 4.867 linhas) -- criacao instantanea e
-- nenhum impacto de escrita perceptivel. Nao ha DROP nem alteracao de constraint aqui.

create index if not exists idx_agent_status_history_agent_id
  on public.agent_status_history (agent_id);

create index if not exists idx_ai_call_triage_follow_up_callback_id
  on public.ai_call_triage (follow_up_callback_id);

create index if not exists idx_bitrix_departments_parent_id
  on public.bitrix_departments (parent_id);

create index if not exists idx_cadence_step_runs_cadence_id
  on public.cadence_step_runs (cadence_id);

create index if not exists idx_cadence_step_runs_step_id
  on public.cadence_step_runs (step_id);

create index if not exists idx_call_park_orbits_moh_prompt_id
  on public.call_park_orbits (moh_prompt_id);

create index if not exists idx_call_scorecards_reviewer_id
  on public.call_scorecards (reviewer_id);

create index if not exists idx_client_errors_resolved_by
  on public.client_errors (resolved_by);

create index if not exists idx_client_errors_user_id
  on public.client_errors (user_id);

create index if not exists idx_coaching_assignments_scorecard_id
  on public.coaching_assignments (scorecard_id);

create index if not exists idx_entity_versions_changed_by
  on public.entity_versions (changed_by);

create index if not exists idx_parked_calls_retrieved_by
  on public.parked_calls (retrieved_by);
