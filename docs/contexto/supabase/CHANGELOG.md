# CHANGELOG do snapshot Supabase

Diff semântico gerado a cada coleta em que algo mudou.

## 2026-12-26 23:27 UTC

- **functions** alterado (9): `public.dp_ler_colaboradores()`, `public.get_user_agent_id()`, `public.get_user_agent_name()`, `public.get_user_role()`, `public.is_admin()`, `public.is_admin_or_supervisor()`, `public.publica_ligacao_registrada()`, `public.rh_espelho_registrar_sync(p_origem_max timestamp with time zone, p_total integer, p_erro text)`, `public.rh_espelho_sincronizar()`

## 2026-12-25 13:18 UTC

- **functions** adicionado (1): `public.publica_contato_registrado()`
- **functions** alterado (1): `public.eventos_publicar(p_tipo text, p_origem text, p_dados jsonb, p_ids jsonb, p_chave_unica text, p_versao integer)`
- **triggers** adicionado (1): `public.contacts.z_contato_registrado_publica`

## 2026-12-23 16:25 UTC

- **functions** alterado (2): `public.eventos_publicar(p_tipo text, p_origem text, p_dados jsonb, p_ids jsonb, p_chave_unica text, p_versao integer)`, `public.eventos_republicar_sem_destino(p_tipo text, p_limite integer)`

## 2026-12-22 18:18 UTC

- **functions** adicionado (3): `public.eventos_cron_valido(p_token text)`, `public.eventos_segredo_destino(p_nome text)`, `public.get_index_usage(p_limit integer)`
- **functions** alterado (6): `public.check_idle_indexes()`, `public.get_agent_quality_ranking(p_hours integer)`, `public.get_call_queues_overview()`, `public.get_contact_interaction_metrics(p_days integer)`, `public.hold_events_orfaos()`, `public.is_admin_user(_user_id uuid)`
- **indexes** adicionado (13): `public.idx_agent_status_history_agent_id`, `public.idx_ai_call_triage_created_by`, `public.idx_ai_call_triage_follow_up_callback_id`, `public.idx_bitrix_departments_parent_id`, `public.idx_cadence_step_runs_cadence_id`, `public.idx_cadence_step_runs_step_id`, `public.idx_call_park_orbits_moh_prompt_id`, `public.idx_call_scorecards_reviewer_id`, `public.idx_client_errors_resolved_by`, `public.idx_client_errors_user_id`, `public.idx_coaching_assignments_scorecard_id`, `public.idx_entity_versions_changed_by`, `public.idx_parked_calls_retrieved_by`
- **lints** removido (13): `fk_without_index:public.agent_status_history.agent_status_history_agent_id_fkey`, `fk_without_index:public.ai_call_triage.ai_call_triage_created_by_fkey`, `fk_without_index:public.ai_call_triage.ai_call_triage_follow_up_callback_id_fkey`, `fk_without_index:public.bitrix_departments.bitrix_departments_parent_id_fkey`, `fk_without_index:public.cadence_step_runs.cadence_step_runs_cadence_id_fkey`, `fk_without_index:public.cadence_step_runs.cadence_step_runs_step_id_fkey`, `fk_without_index:public.call_park_orbits.call_park_orbits_moh_prompt_id_fkey`, `fk_without_index:public.call_scorecards.call_scorecards_reviewer_id_fkey`, `fk_without_index:public.client_errors.client_errors_resolved_by_fkey`, `fk_without_index:public.client_errors.client_errors_user_id_fkey`, `fk_without_index:public.coaching_assignments.coaching_assignments_scorecard_id_fkey`, `fk_without_index:public.entity_versions.entity_versions_changed_by_fkey`, `fk_without_index:public.parked_calls.parked_calls_retrieved_by_fkey`
- **tabelas** alterado (1): `public.schema_migrations`
- **views** alterado (1): `public.migration_status`

## 2026-12-22 17:15 UTC

- Snapshot inicial.

