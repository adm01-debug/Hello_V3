# 10 · ACESSO E SEGURANÇA — quem pode o quê

> Gerado automaticamente por AI Context Sync v1.3.2 · commit `3d978a1140` · branch `main` · 2027-01-01 09:36 UTC
> Não edite à mão — regras humanas vão em `manual/`.

## Perfis / roles identificados

`admin`, `agent`, `customer`, `default`, `denied`, `granted`, `profile`, `role`, `string`, `supervisor`, `user`, `viewer`

- Tabelas de perfil/permissão: `user_roles`, `permissions`, `role_permissions`, `call_queue_members`, `ring_group_members`
- Colunas de perfil: `user_profiles.role` (string not null), `user_roles.role` (public.app_role NOT NULL DEFAULT 'agent'), `role_permissions.role` (app_role NOT NULL), `gravacao_escutas.papel` (text), `acesso_papeis.papel` (text not null), `tarefa_papeis_vagos.papel` (text not null)
- Claims do JWT usados em políticas/funções: `email`, `role`
- Funções usadas dentro de políticas RLS (a regra real está no corpo delas — veja `06`): `acesso_meu_colaborador_id`, `acesso_meu_time_id`, `can_access_agent_data`, `get_user_agent_id`, `get_user_agent_name`, `get_user_role`, `gravacao_atendentes_visiveis`, `gravacao_papel`, `gravacao_ve_todas`, `has_role`, `is_active_agent`, `is_admin`, `is_admin_or_supervisor`, `is_admin_user`, `is_own_call_session`, `is_supervisor`, `ligacao_ouvivel`, `logins_visiveis`, `pessoa_visivel`, `tarefas_meu_colaborador_id`, `tarefas_pode`, `tarefas_pode_na_tarefa`, `tarefas_pode_ver_quadro`

## Matriz tabela × operação → quem pode (derivada das políticas RLS)

| Tabela | RLS | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|---|
| `_c` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `_r` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `_s` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `account_journey_history` | enabled | authenticated: is_admin_or_supervisor()<br>authenticated: EXISTS ( SELECT 1 FROM public.accounts a WHERE a.id = account_journey_history.account_id AND a.csm_agent_name = get_user_agen | authenticated: is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.accounts a WHERE a.id = account_journey_history.account_id AND a.cs | — | — |
| `account_lockouts` | enabled | authenticated: is_admin_or_supervisor() | public: false | public: false | public: false |
| `accounts` | enabled | authenticated: is_admin_or_supervisor()<br>authenticated: csm_agent_name = get_user_agent_name() | authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor()<br>authenticated: csm_agent_name = get_user_agent_name() | authenticated: is_admin_or_supervisor() |
| `acesso_auditoria` | enabled | authenticated: false | — | — | — |
| `acesso_delegacao` | enabled | authenticated: para_colaborador = public.acesso_meu_colaborador_id() or de_colaborador = public.acesso_meu_colaborador_id() | — | — | — |
| `acesso_papeis` | enabled | authenticated: colaborador_id = public.acesso_meu_colaborador_id() | — | — | — |
| `acesso_usuario` | enabled | authenticated: user_id = auth.uid() or auth_user_id = auth.uid()<br>authenticated: time_id is not null and time_id = public.acesso_meu_time_id() | — | authenticated: user_id = auth.uid() or auth_user_id = auth.uid() | — |
| `active_sessions` | enabled | public: auth.uid() = user_id<br>public: public.has_role(auth.uid(), 'admin') | public: auth.uid() = user_id | public: auth.uid() = user_id | public: auth.uid() = user_id |
| `agendador_historico` | enabled | — | — | — | — |
| `agent_badges` | enabled | public: true<br>public: auth.uid() IS NOT NULL<br>public: public.is_admin_or_supervisor() | public: true<br>public: public.is_admin_or_supervisor() | public: public.is_admin_or_supervisor() | public: true<br>public: public.is_admin_or_supervisor() |
| `agent_devices` | enabled | public: is_admin_or_supervisor()<br>public: agent_name = get_user_agent_name() | public: is_admin_or_supervisor()<br>public: agent_name = get_user_agent_name() | public: is_admin_or_supervisor()<br>public: agent_name = get_user_agent_name() | public: is_admin_or_supervisor()<br>public: agent_name = get_user_agent_name() |
| `agent_goals` | enabled | public: true<br>public: auth.uid() IS NOT NULL<br>public: public.is_admin_or_supervisor() | public: true<br>public: public.is_admin_or_supervisor() | public: true<br>public: public.is_admin_or_supervisor() | public: public.is_admin_or_supervisor() |
| `agent_ring_settings` | enabled | public: is_admin_or_supervisor()<br>public: agent_name = get_user_agent_name() | public: is_admin_or_supervisor()<br>public: agent_name = get_user_agent_name() | public: is_admin_or_supervisor()<br>public: agent_name = get_user_agent_name() | public: is_admin_or_supervisor() |
| `agent_shifts` | enabled | authenticated: is_admin_or_supervisor() OR get_user_agent_name() = agent_name<br>authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() |
| `agent_skills` | enabled | authenticated: is_admin_or_supervisor()<br>authenticated: auth.uid() IS NOT NULL | authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() |
| `agent_status_history` | enabled | authenticated: is_admin_or_supervisor() OR get_user_agent_name() = agent_name | — | — | — |
| `agent_trunk_assignments` | enabled | authenticated: public.is_admin_user(auth.uid())<br>authenticated: agent_id = public.get_user_agent_id() | authenticated: public.is_admin_user(auth.uid()) | authenticated: public.is_admin_user(auth.uid()) | authenticated: public.is_admin_user(auth.uid()) |
| `agent_weekly_stats` | enabled | public: true<br>public: public.is_admin_or_supervisor()<br>public: is_admin_or_supervisor() OR agent_id = get_user_agent_id() | public: true<br>public: public.is_admin_or_supervisor() | public: true<br>public: public.is_admin_or_supervisor() | public: public.is_admin_or_supervisor() |
| `agents` | enabled | public: true<br>public: public.is_admin_or_supervisor()<br>public: is_admin_or_supervisor() OR id = get_user_agent_id()<br>public: auth.uid() IS NOT NULL | public: true<br>public: public.is_admin_or_supervisor() | public: true<br>public: public.is_admin_or_supervisor() | public: public.is_admin_or_supervisor() |
| `ai_call_triage` | enabled | authenticated: created_by = auth.uid() OR is_admin_or_supervisor() | authenticated: created_by = auth.uid() | authenticated: created_by = auth.uid() | — |
| `audit_logs` | enabled | public: get_user_role() = 'admin' | authenticated: false | — | authenticated: false |
| `badges` | enabled | public: true<br>public: auth.uid() IS NOT NULL<br>public: public.get_user_role() = 'admin' | public: true<br>public: public.get_user_role() = 'admin' | public: public.get_user_role() = 'admin' | public: public.get_user_role() = 'admin' |
| `barge_in_sessions` | enabled | public: true<br>public: public.is_admin_or_supervisor()<br>authenticated: is_admin_or_supervisor() OR supervisor_name = get_user_agent_name() OR agent_name = get_user_agent_name() | public: true<br>public: public.is_admin_or_supervisor() | public: true<br>public: public.is_admin_or_supervisor() | public: true<br>public: public.is_admin_or_supervisor() |
| `battle_card_triggers` | não encontrado | public: auth.uid() IS NOT NULL<br>authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() |
| `battle_cards` | não encontrado | public: auth.uid() IS NOT NULL AND is_active = true OR is_admin_or_supervisor()<br>authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() |
| `bitrix_departments` | enabled | public: EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin') | public: EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin') | public: EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin') | public: EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin') |
| `bitrix_users` | enabled | authenticated: (select public.is_admin()) | authenticated: (select public.is_admin()) | authenticated: (select public.is_admin()) | authenticated: (select public.is_admin()) |
| `blocked_access_logs` | enabled | public: get_user_role() = 'admin' | authenticated: is_admin_or_supervisor() | — | — |
| `bot_conversations` | enabled | public: is_admin_or_supervisor()<br>public: EXISTS ( SELECT 1 FROM public.conversations c WHERE c.id = bot_conversations.conversation_id AND c.assigned_agent_name = get_user_ag | public: is_admin_or_supervisor() | — | — |
| `cadence_enrollments` | enabled | public: agent_name = get_user_agent_name() OR is_admin_or_supervisor()<br>public: is_admin_or_supervisor() | public: is_admin_or_supervisor()<br>public: auth.uid() IS NOT NULL AND (is_admin_or_supervisor() OR agent_name = get_user_agent_name()) | public: agent_name = get_user_agent_name() OR is_admin_or_supervisor()<br>public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `cadence_step_runs` | enabled | authenticated: is_admin_or_supervisor() or exists ( select 1 from public.cadence_enrollments e where e.id = cadence_step_runs.enrollment_id  | — | — | — |
| `cadence_steps` | enabled | public: auth.uid() IS NOT NULL<br>public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `cadences` | enabled | public: auth.uid() IS NOT NULL<br>public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `call_alerts` | enabled | public: true<br>authenticated: is_admin_or_supervisor() OR call_session_id IN ( SELECT id FROM public.call_sessions WHERE agent_name = get_user_agent_name() | public: true<br>authenticated: is_admin_or_supervisor() | public: true<br>authenticated: is_admin_or_supervisor()<br>authenticated: call_session_id IN ( SELECT id FROM public.call_sessions WHERE agent_name = get_user_agent_name() ) | public: public.is_admin_or_supervisor() |
| `call_analyses` | enabled | public: public.is_admin_or_supervisor()<br>public: is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = call_session_id AND cs.agent_name = get_use | public: public.is_admin_or_supervisor()<br>public: is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = call_session_id AND cs.agent_name = get_use | public: public.is_admin_or_supervisor() | public: public.is_admin_or_supervisor() |
| `call_control_audit_logs` | enabled | authenticated: public.is_admin()<br>public: is_admin_or_supervisor() OR source = (auth.jwt() ->> 'email')<br>authenticated: (select public.is_admin_or_supervisor())<br>authenticated: event_type <> 'table_modification' or coalesce(details ->> 'table', '') not in ('audit_logs', 'security_alerts', 'call_contro | authenticated: public.is_admin()<br>authenticated: public.is_admin_or_supervisor() OR (source = ((SELECT auth.jwt()) ->> 'email')) OR (source = ((SELECT auth.uid()))::text) | authenticated: public.is_admin() | authenticated: public.is_admin() |
| `call_flows` | enabled | public: is_admin_or_supervisor()<br>authenticated: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `call_key_moments` | não encontrado | public: is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = call_key_moments.call_session_id AND can_ac | authenticated: is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = call_key_moments.call_session_id AND | sem RLS | authenticated: is_admin_or_supervisor() |
| `call_park_orbits` | enabled | authenticated: true | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() |
| `call_playlists` | enabled | authenticated: is_admin_or_supervisor() OR owner_agent_name = get_user_agent_name() OR (is_shared = true AND get_user_agent_name() = ANY (sh | authenticated: is_admin_or_supervisor() OR owner_agent_name = get_user_agent_name() | public: owner_agent_name = get_user_agent_name() OR is_admin_or_supervisor() | public: owner_agent_name = get_user_agent_name() OR is_admin_or_supervisor() |
| `call_quality_metrics` | enabled | public: public.is_admin_or_supervisor() OR public.get_user_agent_name() = agent_name<br>authenticated: public.is_admin()<br>public: is_admin() OR is_supervisor() OR (agent_name = get_user_agent_name()) | public: public.is_admin_or_supervisor() OR public.get_user_agent_name() = agent_name OR agent_name IS NULL<br>authenticated: public.is_admin() | public: public.is_admin_or_supervisor() OR public.get_user_agent_name() = agent_name<br>authenticated: public.is_admin() | public: public.is_admin_or_supervisor()<br>authenticated: public.is_admin() |
| `call_queue_members` | enabled | authenticated: true<br>authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() |
| `call_queues` | enabled | authenticated: true<br>authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() |
| `call_recordings` | enabled | public: true<br>authenticated: (select public.gravacao_ve_todas()) or atendente_ref = any (array(select public.gravacao_atendentes_visiveis())) | public: true<br>authenticated: public.is_admin_or_supervisor() or exists ( select 1 from public.call_sessions cs where cs.id = call_recordings.call_session_ | — | public: true |
| `call_records` | enabled | authenticated: public.is_admin_or_supervisor()<br>authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() |
| `call_scorecards` | enabled | public: agent_name = get_user_agent_name() OR is_admin_or_supervisor()<br>public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `call_sessions` | enabled | authenticated: public.is_admin()<br>public: is_admin_or_supervisor() OR agent_name = get_user_agent_name()<br>authenticated: origem_sistema is distinct from 'bitrix'<br>authenticated: arquivada_em is null<br>authenticated: (select public.gravacao_ve_todas()) or atendente_ref in (select public.gravacao_atendentes_visiveis()) or criada_por in (sele | authenticated: is_admin_or_supervisor() OR is_active_agent(agent_name)<br>authenticated: public.is_admin()<br>authenticated: origem_sistema is distinct from 'bitrix'<br>authenticated: (select public.gravacao_ve_todas()) or atendente_ref in (select public.gravacao_atendentes_visiveis()) or criada_por in (sele | public: is_admin_or_supervisor() OR agent_name = get_user_agent_name()<br>authenticated: public.is_admin()<br>authenticated: origem_sistema is distinct from 'bitrix'<br>authenticated: (select public.gravacao_ve_todas()) or atendente_ref in (select public.gravacao_atendentes_visiveis()) or criada_por in (sele | authenticated: public.is_admin()<br>authenticated: (select public.gravacao_ve_todas()) or atendente_ref in (select public.gravacao_atendentes_visiveis()) or criada_por in (sele |
| `call_summaries` | enabled | public: public.is_admin_or_supervisor()<br>public: is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = call_session_id AND cs.agent_name = get_use | public: public.is_admin_or_supervisor()<br>public: is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = call_session_id AND cs.agent_name = get_use | public: public.is_admin_or_supervisor() | public: public.is_admin_or_supervisor() |
| `call_transcriptions` | enabled | public: public.is_admin_or_supervisor()<br>public: is_admin_or_supervisor() OR (EXISTS ( SELECT 1 FROM call_sessions cs WHERE cs.id = call_transcriptions.call_session_id AND cs.agent_<br>authenticated: case when gravacao_id is not null then exists (select 1 from public.call_recordings r where r.id = call_transcriptions.gravac<br>authenticated: gravacao_id is not null and exists (select 1 from public.call_recordings r where r.id = call_transcriptions.gravacao_id)<br>authenticated: gravacao_id is not null or (select public.gravacao_ve_todas()) or exists ( select 1 from public.call_sessions cs where cs.id  | public: public.is_admin_or_supervisor()<br>public: is_admin_or_supervisor() OR (EXISTS ( SELECT 1 FROM call_sessions cs WHERE cs.id = call_transcriptions.call_session_id AND cs.agent_<br>authenticated: gravacao_id is null<br>authenticated: gravacao_id is not null or (select public.gravacao_ve_todas()) or exists ( select 1 from public.call_sessions cs where cs.id  | public: public.is_admin_or_supervisor()<br>authenticated: gravacao_id is null and exists ( select 1 from public.call_sessions cs where cs.id = call_transcriptions.call_session_id and <br>authenticated: gravacao_id is not null or (select public.gravacao_ve_todas()) or exists ( select 1 from public.call_sessions cs where cs.id  | public: public.is_admin_or_supervisor()<br>authenticated: gravacao_id is not null or (select public.gravacao_ve_todas()) or exists ( select 1 from public.call_sessions cs where cs.id  |
| `call_transcripts_searchable` | não encontrado | public: is_admin_or_supervisor() OR can_access_agent_data(agent_name) | authenticated: is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = call_transcripts_searchable.call_ses | authenticated: is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = call_transcripts_searchable.call_ses | sem RLS |
| `call_translations` | enabled | public: is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = call_translations.call_session_id AND can_a | authenticated: is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = call_translations.call_session_id AN | — | authenticated: is_admin_or_supervisor() |
| `calling_hours_config` | enabled | public: auth.uid() IS NOT NULL<br>public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `chat_sessions` | enabled | public: is_admin_or_supervisor()<br>public: conversation_id IS NOT NULL AND EXISTS ( SELECT 1 FROM public.conversations c WHERE c.id = chat_sessions.conversation_id AND c.assig<br>public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `chave_mestra_alvo` | enabled | — | — | — | — |
| `chave_mestra_registro` | enabled | — | — | — | — |
| `churn_risk_signals` | enabled | authenticated: is_admin_or_supervisor()<br>authenticated: EXISTS ( SELECT 1 FROM public.accounts a WHERE a.id = churn_risk_signals.account_id AND a.csm_agent_name = get_user_agent_nam | authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor()<br>authenticated: EXISTS ( SELECT 1 FROM public.accounts a WHERE a.id = churn_risk_signals.account_id AND a.csm_agent_name = get_user_agent_nam | authenticated: is_admin_or_supervisor() |
| `client_errors` | enabled | authenticated: public.is_admin_or_supervisor() | authenticated: (SELECT auth.uid()) = user_id | authenticated: public.is_admin_or_supervisor() | — |
| `coaching_assignments` | enabled | authenticated: is_admin_or_supervisor() OR get_user_agent_name() = agent_name | authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() OR get_user_agent_name() = agent_name | authenticated: is_admin_or_supervisor() |
| `coaching_recommendations` | enabled | public: true<br>public: is_admin_or_supervisor() OR agent_id = get_user_agent_id() | public: true<br>public: public.is_admin_or_supervisor() | public: true<br>public: is_admin_or_supervisor() OR agent_id = get_user_agent_id() | public: true<br>public: public.is_admin_or_supervisor() |
| `coaching_timestamps` | não encontrado | public: is_admin_or_supervisor() OR can_access_agent_data(agent_name) | authenticated: is_admin_or_supervisor() | sem RLS | public: is_admin_or_supervisor() |
| `compliance_rules` | enabled | public: auth.uid() IS NOT NULL<br>public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `compliance_settings` | enabled | public: auth.uid() IS NOT NULL<br>public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `consent_history` | enabled | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | — | — |
| `consent_records` | enabled | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_user(auth.uid()) |
| `contact_alerts` | enabled | public: true<br>public: is_admin_or_supervisor() | public: true<br>authenticated: is_admin_or_supervisor() | public: true<br>public: is_admin_or_supervisor() | public: true<br>public: public.is_admin_or_supervisor() |
| `contact_engagement_patterns` | enabled | public: auth.uid() IS NOT NULL<br>public: is_admin_user(auth.uid()) | public: is_admin_user(auth.uid()) | public: is_admin_user(auth.uid()) | public: is_admin_user(auth.uid()) |
| `contact_interactions` | enabled | public: true<br>authenticated: public.is_admin_or_supervisor()<br>authenticated: public.is_admin_or_supervisor() or (agent_name = public.get_user_agent_name() and public.is_active_agent(agent_name)) | public: true<br>authenticated: public.is_admin_or_supervisor()<br>authenticated: public.is_admin_or_supervisor() or public.is_active_agent(agent_name) | public: true<br>authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() |
| `contacts` | enabled | public: true<br>public: is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.contact_interactions ci WHERE ci.contact_id = contacts.id AND ci.agent_nam | public: true<br>public: is_admin_or_supervisor() | public: true<br>public: is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.contact_interactions ci WHERE ci.contact_id = contacts.id AND ci.agent_nam | public: true<br>public: public.is_admin_or_supervisor() |
| `contratos_produzidos` | enabled | — | — | — | — |
| `conversation_messages` | enabled | public: is_admin_or_supervisor()<br>public: EXISTS ( SELECT 1 FROM public.conversations c WHERE c.id = conversation_messages.conversation_id AND c.assigned_agent_name = get_use<br>public: is_admin_or_supervisor()<br>public: EXISTS ( SELECT 1 FROM public.conversations c WHERE c.id = conversation_id AND c.assigned_agent_name = ( SELECT full_name FROM publi | public: is_admin_or_supervisor()<br>public: is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.conversations c WHERE c.id = conversation_messages.conversation_id AND c.a | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `conversations` | enabled | public: is_admin_or_supervisor()<br>public: assigned_agent_name = get_user_agent_name()<br>public: is_admin_or_supervisor()<br>public: auth.uid() = id OR EXISTS ( SELECT 1 FROM public.user_profiles WHERE id = auth.uid() AND role IN ('admin', 'supervisor') ) | public: is_admin_or_supervisor() | public: is_admin_or_supervisor()<br>public: assigned_agent_name = get_user_agent_name() | public: is_admin_or_supervisor() |
| `crm_field_suggestions` | enabled | authenticated: public.is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() |
| `crm_sync_queue` | enabled | public: is_admin_or_supervisor()<br>authenticated: requested_by = auth.uid() | authenticated: public.is_admin_or_supervisor()<br>authenticated: requested_by = auth.uid() | authenticated: public.is_admin_or_supervisor() | — |
| `cultural_hints` | enabled | public: auth.uid() IS NOT NULL<br>public: is_admin_user(auth.uid()) | public: is_admin_user(auth.uid()) | public: is_admin_user(auth.uid()) | public: is_admin_user(auth.uid()) |
| `customer_journey_stages` | enabled | authenticated: is_admin_or_supervisor()<br>authenticated: auth.uid() IS NOT NULL | authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() |
| `dashboard_goals` | enabled | public: auth.uid() IS NOT NULL<br>public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `data_lake_exports` | enabled | authenticated: public.is_admin() | authenticated: public.is_admin() | authenticated: public.is_admin() | authenticated: public.is_admin() |
| `deal_pipeline_snapshots` | enabled | authenticated: public.is_admin_or_supervisor() | — | — | — |
| `deal_revenue_snapshots` | enabled | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() |
| `deals` | enabled | public: is_admin_or_supervisor()<br>public: owner_agent_name = get_user_agent_name() OR is_admin_or_supervisor() | public: is_admin_or_supervisor()<br>public: auth.uid() IS NOT NULL AND ( is_admin_or_supervisor() OR owner_agent_name IS NULL OR owner_agent_name = get_user_agent_name() ) | public: is_admin_or_supervisor()<br>public: owner_agent_name = get_user_agent_name() | public: is_admin_or_supervisor() |
| `dialer_campaigns` | enabled | public: true<br>public: auth.uid() IS NOT NULL<br>public: public.is_admin_or_supervisor() | public: true<br>public: public.is_admin_or_supervisor() | public: true<br>public: public.is_admin_or_supervisor() | public: true<br>public: public.is_admin_or_supervisor() |
| `dialer_favorites` | enabled | authenticated: auth.uid() = user_id | authenticated: auth.uid() = user_id | authenticated: auth.uid() = user_id | authenticated: auth.uid() = user_id |
| `dialer_queue` | enabled | public: true<br>public: public.is_admin_or_supervisor()<br>public: is_admin_or_supervisor() OR assigned_agent = get_user_agent_name() | public: true<br>public: public.is_admin_or_supervisor() | public: true<br>public: public.is_admin_or_supervisor()<br>public: is_admin_or_supervisor() OR assigned_agent = get_user_agent_name() | public: true<br>public: public.is_admin_or_supervisor() |
| `dnc_import_logs` | enabled | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | — | — |
| `dnc_list` | enabled | public: auth.uid() IS NOT NULL<br>public: is_admin_or_supervisor()<br>authenticated: (select public.gravacao_papel()) is not null | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `email_tickets` | enabled | public: is_admin_or_supervisor()<br>public: EXISTS ( SELECT 1 FROM public.conversations c WHERE c.id = email_tickets.conversation_id AND c.assigned_agent_name = get_user_agent_<br>public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `entity_versions` | enabled | authenticated: auth.uid() IS NOT NULL | authenticated: auth.uid() = changed_by | — | — |
| `esperado_col` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `esperado_idx` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `esperado_pol` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `evento_destinos` | enabled | — | — | — | — |
| `evento_inbox` | enabled | — | — | — | — |
| `evento_inbox_erros` | enabled | — | — | — | — |
| `evento_publicacao_falha` | enabled | — | — | — | — |
| `financial_impact_daily` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `fraud_signals` | enabled | public: is_admin_or_supervisor()<br>public: agent_name = get_user_agent_name()<br>public: is_admin_user(auth.uid()) | public: is_admin_user(auth.uid()) | public: is_admin_user(auth.uid()) | public: is_admin_user(auth.uid()) |
| `gate_ctx` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `geo_access_logs` | enabled | — | authenticated: is_admin_or_supervisor() | — | authenticated: is_admin_or_supervisor() |
| `geo_restrictions` | enabled | authenticated: auth.uid() IS NOT NULL | — | — | — |
| `geo_settings` | enabled | authenticated: is_admin_or_supervisor() | — | — | — |
| `goal_violations` | enabled | public: auth.uid() IS NOT NULL<br>public: is_admin_or_supervisor() | public: is_admin_or_supervisor()<br>authenticated: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `gravacao_escutas` | enabled | authenticated: (select public.is_admin()) or usuario_id = (select auth.uid()) | — | — | — |
| `gravacao_transcricoes` | enabled | authenticated: exists (select 1 from public.call_recordings r where r.id = gravacao_transcricoes.gravacao_id) | — | — | — |
| `gravacoes_lista` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `hold_alert_settings` | enabled | public: true<br>public: auth.uid() IS NOT NULL<br>public: public.is_admin_or_supervisor() | public: true<br>public: public.is_admin_or_supervisor() | public: true<br>public: public.is_admin_or_supervisor() | public: public.is_admin_or_supervisor() |
| `hold_events` | enabled | public: true<br>authenticated: is_admin_or_supervisor() OR agent_name = get_user_agent_name()<br>authenticated: public.is_admin()<br>authenticated: public.is_own_call_session(call_session_id) OR public.is_admin_or_supervisor() OR agent_name = public.get_user_agent_name() | public: true<br>authenticated: is_admin_or_supervisor()<br>authenticated: public.is_admin()<br>authenticated: public.is_own_call_session(call_session_id) | public: true<br>authenticated: is_admin_or_supervisor()<br>authenticated: public.is_admin()<br>authenticated: public.is_own_call_session(call_session_id) | public: public.is_admin_or_supervisor()<br>authenticated: public.is_admin() |
| `holidays` | enabled | public: auth.uid() IS NOT NULL<br>public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `hot_desking_stations` | enabled | public: is_admin_or_supervisor()<br>public: auth.uid() IS NOT NULL | public: is_admin_or_supervisor() | public: is_admin_or_supervisor()<br>public: is_admin_or_supervisor() OR current_user_name = (SELECT full_name FROM public.user_profiles WHERE id = auth.uid()) | public: is_admin_or_supervisor() |
| `ia_uso_diario` | enabled | authenticated: (select public.is_admin()) | — | — | — |
| `index_drop_audit` | enabled | authenticated: public.is_admin() | — | — | — |
| `index_usage` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `ip_whitelist` | enabled | public: get_user_role() = 'admin'<br>public: get_user_role() = 'admin' | public: get_user_role() = 'admin' | public: get_user_role() = 'admin' | public: get_user_role() = 'admin' |
| `kb_article_history` | enabled | public: is_admin_or_supervisor() | — | — | — |
| `kb_article_views` | enabled | public: is_admin_or_supervisor()<br>authenticated: viewer_id = auth.uid() | authenticated: viewer_type = 'agent' AND viewer_id = (SELECT auth.uid()) | — | — |
| `kb_articles` | enabled | public: auth.uid() IS NOT NULL AND status = 'published'<br>public: is_admin_or_supervisor()<br>public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `kb_categories` | enabled | public: auth.uid() IS NOT NULL AND is_published = true<br>public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `learning_completions` | enabled | authenticated: is_admin_or_supervisor() OR get_user_agent_name() = agent_name | authenticated: get_user_agent_name() = agent_name OR is_admin_or_supervisor() | authenticated: public.get_user_agent_name() = agent_name | authenticated: is_admin_or_supervisor() |
| `learning_modules` | enabled | authenticated: is_active OR is_admin_or_supervisor()<br>authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() |
| `live_assist_signals` | enabled | public: is_admin_or_supervisor() OR agent_name = get_user_agent_name() | authenticated: is_admin_or_supervisor() | public: is_admin_or_supervisor() OR agent_name = get_user_agent_name() | authenticated: is_admin_or_supervisor() |
| `live_sentiment_snapshots` | não encontrado | public: is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = live_sentiment_snapshots.call_session_id AN | authenticated: is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = live_sentiment_snapshots.call_sessio | sem RLS | sem RLS |
| `login_attempts` | enabled | authenticated: is_admin_or_supervisor() | public: false | authenticated: false | authenticated: false |
| `manager_alerts` | enabled | public: is_admin_or_supervisor() | public: is_admin_or_supervisor()<br>public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `meeting_summaries` | enabled | public: public.is_admin_or_supervisor()<br>public: EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = meeting_summaries.call_session_id AND cs.agent_name = public.get_user_a<br>authenticated: public.ligacao_ouvivel(call_session_id)<br>authenticated: public.ligacao_ouvivel(call_session_id) | public: EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = meeting_summaries.call_session_id AND cs.agent_name = public.get_user_a<br>authenticated: is_admin_or_supervisor()<br>authenticated: public.ligacao_ouvivel(call_session_id) | public: public.is_admin_or_supervisor()<br>public: EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = meeting_summaries.call_session_id AND cs.agent_name = public.get_user_a<br>authenticated: public.ligacao_ouvivel(call_session_id) | public: public.is_admin_user(auth.uid())<br>authenticated: public.ligacao_ouvivel(call_session_id) |
| `migration_rollbacks` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `migration_status` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `notification_preferences` | enabled | authenticated: auth.uid() = user_id | authenticated: auth.uid() = user_id | authenticated: auth.uid() = user_id | — |
| `notifications` | enabled | authenticated: auth.uid() = user_id | authenticated: auth.uid() = user_id | authenticated: auth.uid() = user_id | authenticated: auth.uid() = user_id |
| `number_porting_requests` | enabled | public: is_admin_or_supervisor()<br>public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `objection_library` | enabled | public: auth.uid() IS NOT NULL<br>public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `optimistic_lock_conflicts` | enabled | authenticated: public.is_admin_or_supervisor() | optimistic_lock_writer: table_name IS NOT NULL AND record_id IS NOT NULL AND attempted_at IS NOT NULL | — | — |
| `outbox` | enabled | — | — | — | — |
| `outbox_entregas` | enabled | — | — | — | — |
| `parked_calls` | enabled | authenticated: true<br>authenticated: (status = 'parked' and (select public.gravacao_papel()) is not null) or public.pessoa_visivel(parked_by::text) or public.pess | authenticated: parked_by = auth.uid() AND status = 'parked'<br>authenticated: (status = 'parked' and (select public.gravacao_papel()) is not null) or public.pessoa_visivel(parked_by::text) or public.pess | authenticated: status = 'parked' OR public.is_admin_or_supervisor()<br>authenticated: (status = 'parked' and (select public.gravacao_papel()) is not null) or public.pessoa_visivel(parked_by::text) or public.pess | authenticated: (status = 'parked' and (select public.gravacao_papel()) is not null) or public.pessoa_visivel(parked_by::text) or public.pess |
| `password_reset_requests` | enabled | public: is_admin_or_supervisor()<br>public: auth.uid() = user_id | public: is_admin_or_supervisor()<br>authenticated: auth.uid() = user_id | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `performance_metrics` | enabled | public: is_admin_or_supervisor() | public: auth.uid() = user_id | — | — |
| `permissions` | enabled | public: auth.uid() IS NOT NULL<br>public: public.has_role(auth.uid(), 'admin') | public: public.has_role(auth.uid(), 'admin') | public: public.has_role(auth.uid(), 'admin') | public: public.has_role(auth.uid(), 'admin') |
| `playlist_items` | enabled | public: EXISTS (SELECT 1 FROM public.call_playlists p WHERE p.id = playlist_id AND (is_admin_or_supervisor() OR p.owner_agent_name = get_use<br>public: EXISTS (SELECT 1 FROM public.call_playlists p WHERE p.id = playlist_id AND (p.owner_agent_name = get_user_agent_name() OR is_admin_o | public: EXISTS (SELECT 1 FROM public.call_playlists p WHERE p.id = playlist_id AND (p.owner_agent_name = get_user_agent_name() OR is_admin_o | public: EXISTS (SELECT 1 FROM public.call_playlists p WHERE p.id = playlist_id AND (p.owner_agent_name = get_user_agent_name() OR is_admin_o | public: EXISTS (SELECT 1 FROM public.call_playlists p WHERE p.id = playlist_id AND (p.owner_agent_name = get_user_agent_name() OR is_admin_o |
| `queue_audio_prompts` | enabled | authenticated: true<br>authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() |
| `queue_items` | enabled | authenticated: public.is_admin_or_supervisor()<br>authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() |
| `queue_metrics_settings` | enabled | public: is_admin_or_supervisor()<br>public: auth.uid() IS NOT NULL | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `queue_skill_requirements` | enabled | authenticated: auth.uid() IS NOT NULL<br>authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() |
| `rate_limit_alerts` | enabled | public: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() | public: public.has_role(auth.uid(), 'admin') | — |
| `rate_limit_logs` | enabled | public: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() | authenticated: public.is_admin() | — |
| `rate_limit_settings` | enabled | public: public.has_role(auth.uid(), 'admin')<br>public: has_role(auth.uid(), 'admin') | public: public.has_role(auth.uid(), 'admin') | public: public.has_role(auth.uid(), 'admin') | public: public.has_role(auth.uid(), 'admin') |
| `redaction_log` | enabled | public: is_admin_user(auth.uid()) | — | — | — |
| `regras_tarefa` | enabled | authenticated: public.tarefas_meu_colaborador_id() is not null | — | — | — |
| `renewals` | enabled | authenticated: is_admin_or_supervisor()<br>authenticated: owner_agent_name = get_user_agent_name() OR EXISTS ( SELECT 1 FROM public.accounts a WHERE a.id = renewals.account_id AND a.c | authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor()<br>authenticated: owner_agent_name = get_user_agent_name() | authenticated: is_admin_or_supervisor() |
| `retencao_execucoes` | enabled | authenticated: exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin') | — | — | — |
| `rh_colaboradores_espelho` | enabled | authenticated: true | — | — | — |
| `rh_colaboradores_espelho_estado` | enabled | authenticated: true | — | — | — |
| `ring_group_members` | enabled | authenticated: true<br>authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() |
| `ring_groups` | enabled | authenticated: true<br>authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() |
| `rls_audit_logs` | enabled | authenticated: EXISTS ( SELECT 1 FROM public.user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role = 'admin' ) | — | — | — |
| `role_permissions` | enabled | public: auth.uid() IS NOT NULL<br>public: public.has_role(auth.uid(), 'admin') | public: public.has_role(auth.uid(), 'admin') | public: public.has_role(auth.uid(), 'admin') | public: public.has_role(auth.uid(), 'admin') |
| `routing_rules` | enabled | public: is_admin_or_supervisor()<br>public: is_admin_user(auth.uid()) | public: is_admin_user(auth.uid()) | public: is_admin_user(auth.uid()) | public: is_admin_user(auth.uid()) |
| `saved_filters` | enabled | public: auth.uid() = user_id | public: auth.uid() = user_id | public: auth.uid() = user_id | public: auth.uid() = user_id |
| `scheduled_callbacks` | enabled | public: true<br>public: is_admin_or_supervisor() OR assigned_agent = get_user_agent_name() | public: true<br>public: is_admin_or_supervisor() | public: true<br>public: is_admin_or_supervisor() OR assigned_agent = get_user_agent_name() OR created_by = get_user_agent_name() | public: true<br>public: public.is_admin_or_supervisor() |
| `schema_migrations` | enabled | — | — | — | — |
| `scorecard_criteria` | enabled | public: auth.uid() IS NOT NULL<br>public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `scorecard_responses` | enabled | public: EXISTS (SELECT 1 FROM public.call_scorecards cs WHERE cs.id = scorecard_id AND (cs.agent_name = get_user_agent_name() OR is_admin_or<br>public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `scorecard_templates` | enabled | public: auth.uid() IS NOT NULL<br>public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `security_alerts` | enabled | public: get_user_role() = 'admin' | authenticated: get_user_role() = 'admin' | public: get_user_role() = 'admin' | — |
| `shift_swap_suggestions` | enabled | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() | authenticated: public.is_admin_or_supervisor() |
| `shift_templates` | enabled | authenticated: is_admin_or_supervisor()<br>authenticated: auth.uid() IS NOT NULL | authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() |
| `skills` | enabled | authenticated: is_admin_or_supervisor()<br>authenticated: auth.uid() IS NOT NULL | authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() |
| `sla_policies` | enabled | public: auth.uid() IS NOT NULL<br>public: is_admin_user(auth.uid()) | public: is_admin_user(auth.uid()) | public: is_admin_user(auth.uid()) | public: is_admin_user(auth.uid()) |
| `success_plan_milestones` | enabled | authenticated: EXISTS ( SELECT 1 FROM public.success_plans sp WHERE sp.id = success_plan_milestones.success_plan_id AND ( is_admin_or_superv<br>authenticated: is_admin_or_supervisor()<br>authenticated: EXISTS ( SELECT 1 FROM public.success_plans sp WHERE sp.id = success_plan_milestones.success_plan_id AND sp.owner_agent_name  | authenticated: is_admin_or_supervisor()<br>authenticated: EXISTS ( SELECT 1 FROM public.success_plans sp WHERE sp.id = success_plan_milestones.success_plan_id AND sp.owner_agent_name  | authenticated: is_admin_or_supervisor()<br>authenticated: EXISTS ( SELECT 1 FROM public.success_plans sp WHERE sp.id = success_plan_milestones.success_plan_id AND sp.owner_agent_name  | authenticated: is_admin_or_supervisor()<br>authenticated: EXISTS ( SELECT 1 FROM public.success_plans sp WHERE sp.id = success_plan_milestones.success_plan_id AND sp.owner_agent_name  |
| `success_plans` | enabled | authenticated: is_admin_or_supervisor()<br>authenticated: owner_agent_name = get_user_agent_name() OR EXISTS ( SELECT 1 FROM public.accounts a WHERE a.id = success_plans.account_id AN | authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor()<br>authenticated: owner_agent_name = get_user_agent_name() | authenticated: is_admin_or_supervisor() |
| `supabase_migrations.schema_migrations` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `survey_responses` | enabled | authenticated: is_admin_or_supervisor()<br>authenticated: EXISTS ( SELECT 1 FROM public.accounts a WHERE a.id = survey_responses.account_id AND a.csm_agent_name = get_user_agent_name( | authenticated: is_admin_or_supervisor() OR account_id IS NULL OR EXISTS ( SELECT 1 FROM public.accounts a WHERE a.id = survey_responses.acco<br>authenticated: is_admin_or_supervisor() | — | — |
| `surveys` | enabled | authenticated: is_active = true OR is_admin_or_supervisor()<br>authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() |
| `system_settings` | enabled | public: auth.role() = 'authenticated'<br>public: EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin') | public: EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin') | public: EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin') | public: EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin') |
| `t_ids` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `tarefa_anexos` | enabled | authenticated: public.tarefas_pode_na_tarefa('ler', tarefa_id) | authenticated: enviado_por_id = public.tarefas_meu_colaborador_id() and public.tarefas_pode_na_tarefa('editar', tarefa_id) | — | — |
| `tarefa_carteira` | enabled | — | — | — | — |
| `tarefa_checklist` | enabled | authenticated: public.tarefas_pode_na_tarefa('ler', tarefa_id) | authenticated: public.tarefas_pode_na_tarefa('editar', tarefa_id) | authenticated: public.tarefas_pode_na_tarefa('editar', tarefa_id) | — |
| `tarefa_colunas` | enabled | authenticated: public.tarefas_pode_ver_quadro(quadro_id) | — | — | — |
| `tarefa_comentarios` | enabled | authenticated: public.tarefas_pode_na_tarefa('ler', tarefa_id) | authenticated: autor_tipo = 'pessoa' and robo_id is null and autor_id = public.tarefas_meu_colaborador_id() and public.tarefas_pode_na_taref | — | — |
| `tarefa_config` | enabled | authenticated: public.tarefas_meu_colaborador_id() is not null | — | — | — |
| `tarefa_eventos` | enabled | authenticated: public.tarefas_pode_na_tarefa('ler', tarefa_id) | — | — | — |
| `tarefa_feriados` | enabled | authenticated: removido_em is null | — | — | — |
| `tarefa_ferias` | enabled | — | — | — | — |
| `tarefa_inbox` | enabled | — | — | — | — |
| `tarefa_modelos_aviso` | enabled | authenticated: public.tarefas_meu_colaborador_id() is not null | — | — | — |
| `tarefa_motivos_cancelamento` | enabled | authenticated: case when quadro_id is null then public.tarefas_meu_colaborador_id() is not null else public.tarefas_pode_ver_quadro(quadro_i | — | — | — |
| `tarefa_papeis_vagos` | enabled | — | — | — | — |
| `tarefa_quadros` | enabled | authenticated: public.tarefas_pode_ver_quadro(id) | — | — | — |
| `tarefa_robo_execucoes` | enabled | authenticated: exists (select 1 from public.tarefa_robos r where r.id = robo_id) | — | — | — |
| `tarefa_robo_passos` | enabled | authenticated: exists (select 1 from public.tarefa_robo_execucoes e where e.id = execucao_id) | — | — | — |
| `tarefa_robo_versoes` | enabled | authenticated: exists (select 1 from public.tarefa_robos r where r.id = robo_id) | — | — | — |
| `tarefa_robos` | enabled | authenticated: quadro_id is not null and public.tarefas_pode_ver_quadro(quadro_id) | — | — | — |
| `tarefa_rodizio_posicao` | enabled | — | — | — | — |
| `tarefa_times_dp` | enabled | authenticated: public.tarefas_meu_colaborador_id() is not null | — | — | — |
| `tarefas` | enabled | authenticated: public.tarefas_pode('ler', responsavel_id, criado_por_id, time_id) | authenticated: criado_por_id = public.tarefas_meu_colaborador_id() and regra_id is null and conclusao = 'manual' and (chave_idempotencia is  | authenticated: public.tarefas_pode('editar', responsavel_id, criado_por_id, time_id) | — |
| `time_off_requests` | enabled | authenticated: is_admin_or_supervisor() OR get_user_agent_name() = agent_name | authenticated: get_user_agent_name() = agent_name OR is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() | authenticated: is_admin_or_supervisor() |
| `toll_free_numbers` | enabled | public: is_admin_or_supervisor()<br>authenticated: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `topic_detections` | enabled | public: is_admin_or_supervisor()<br>authenticated: is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = call_session_id AND cs.agent_name =  | public: is_admin_or_supervisor()<br>authenticated: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `topic_trends` | enabled | public: is_admin_or_supervisor()<br>public: auth.uid() IS NOT NULL | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `tracker_matches` | enabled | public: agent_name = get_user_agent_name() OR is_admin_or_supervisor()<br>public: is_admin_or_supervisor()<br>authenticated: public.ligacao_ouvivel(call_session_id)<br>authenticated: public.ligacao_ouvivel(call_session_id) | public: is_admin_or_supervisor()<br>public: is_admin_or_supervisor()<br>authenticated: public.ligacao_ouvivel(call_session_id) | public: is_admin_or_supervisor()<br>authenticated: public.ligacao_ouvivel(call_session_id) | public: is_admin_or_supervisor()<br>authenticated: public.ligacao_ouvivel(call_session_id) |
| `trackers` | enabled | public: auth.uid() IS NOT NULL<br>public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `transcricao_gastos` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `transcricao_meses` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `transcricoes_antigas` | enabled | — | — | — | — |
| `unused_indexes` | não encontrado | sem RLS | sem RLS | sem RLS | sem RLS |
| `user_allowed_ips` | enabled | public: get_user_role() = 'admin'<br>public: auth.uid() = user_id | public: get_user_role() = 'admin' | public: get_user_role() = 'admin' | public: get_user_role() = 'admin' |
| `user_ip_restrictions` | enabled | public: get_user_role() = 'admin'<br>public: auth.uid() = user_id | public: get_user_role() = 'admin' | public: get_user_role() = 'admin' | public: get_user_role() = 'admin' |
| `user_mfa_settings` | enabled | public: auth.uid() = user_id<br>public: public.has_role(auth.uid(), 'admin') | public: auth.uid() = user_id | public: auth.uid() = user_id | authenticated: auth.uid() = user_id |
| `user_passkeys` | enabled | public: auth.uid() = user_id | public: auth.uid() = user_id | public: auth.uid() = user_id | public: auth.uid() = user_id |
| `user_preferences` | enabled | authenticated: auth.uid() = user_id | authenticated: auth.uid() = user_id | authenticated: auth.uid() = user_id | — |
| `user_profiles` | enabled | authenticated: auth.uid() = id<br>authenticated: public.is_admin_or_supervisor()<br>authenticated: public.is_admin_user(auth.uid()) | authenticated: public.is_admin_user(auth.uid())<br>authenticated: is_admin_user(auth.uid()) | authenticated: public.is_admin_user(auth.uid())<br>authenticated: auth.uid() = id<br>authenticated: public.is_admin_user(auth.uid()) | authenticated: public.is_admin_user(auth.uid()) |
| `user_roles` | enabled | public: auth.uid() = user_id<br>public: public.has_role(auth.uid(), 'admin') | public: public.has_role(auth.uid(), 'admin') | public: public.has_role(auth.uid(), 'admin') | public: public.has_role(auth.uid(), 'admin') |
| `video_conferences` | enabled | public: is_admin_or_supervisor()<br>authenticated: is_admin_or_supervisor()<br>authenticated: host_name = get_user_agent_name() OR is_admin_or_supervisor() | public: is_admin_or_supervisor()<br>authenticated: is_admin_or_supervisor() | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `virtual_fax` | enabled | public: is_admin_or_supervisor()<br>authenticated: is_admin_or_supervisor()<br>authenticated: is_admin_or_supervisor() OR created_by = auth.uid()::text<br>authenticated: public.pessoa_visivel(created_by) | public: is_admin_or_supervisor()<br>authenticated: created_by = auth.uid()::text<br>authenticated: public.pessoa_visivel(created_by) | public: is_admin_or_supervisor()<br>authenticated: public.pessoa_visivel(created_by) | public: is_admin_or_supervisor()<br>authenticated: public.pessoa_visivel(created_by) |
| `voice_prints` | enabled | public: auth.uid() = user_id<br>public: is_admin_user(auth.uid()) | public: auth.uid() = user_id | public: auth.uid() = user_id | public: auth.uid() = user_id |
| `voicemail_messages` | enabled | public: is_admin_or_supervisor()<br>public: is_admin_or_supervisor() OR agent_name = get_user_agent_name() | public: is_admin_or_supervisor()<br>authenticated: is_admin_or_supervisor() OR is_active_agent(agent_name) | public: is_admin_or_supervisor() | public: is_admin_or_supervisor() |
| `voip_monitoring_settings` | enabled | public: EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')<br>public: auth.role() = 'authenticated' | public: EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin') | public: EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin') | public: EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin') |
| `voip_quality_alerts` | enabled | public: auth.uid() = user_id OR public.is_admin_or_supervisor() | public: auth.uid() = user_id | public: auth.uid() = user_id OR public.is_admin_or_supervisor() | public: public.is_admin_or_supervisor() |
| `voip_recommendation_actions` | enabled | authenticated: auth.uid() = user_id<br>authenticated: public.is_admin_or_supervisor() | authenticated: auth.uid() = user_id | — | — |
| `voip_trunk_health_checks` | enabled | public: public.is_admin_user(auth.uid()) | public: false | — | — |
| `voip_trunk_usage_metrics` | enabled | authenticated: public.is_admin_or_supervisor()<br>authenticated: agent_id = public.get_user_agent_id()<br>authenticated: public.is_admin() | authenticated: false<br>authenticated: public.is_admin() | authenticated: public.is_admin() | authenticated: public.is_admin() |
| `voip_trunks` | enabled | authenticated: public.is_admin_user(auth.uid())<br>authenticated: public.is_admin() | authenticated: public.is_admin_user(auth.uid())<br>authenticated: public.is_admin() | authenticated: public.is_admin_user(auth.uid())<br>authenticated: public.is_admin() | authenticated: public.is_admin_user(auth.uid())<br>authenticated: public.is_admin() |
| `webauthn_challenges` | enabled | authenticated: user_id = auth.uid() | authenticated: user_id IS NOT NULL AND auth.uid() = user_id | authenticated: false | authenticated: expires_at < now() AND (user_id = auth.uid() OR is_admin_or_supervisor())<br>authenticated: user_id = auth.uid() |
| `webhook_flush_metrics` | enabled | authenticated: public.is_admin_or_supervisor() | authenticated: (SELECT auth.uid()) = user_id | — | — |
| `webhook_inbox` | enabled | — | — | — | — |
| `webhook_secrets` | enabled | authenticated: EXISTS ( SELECT 1 FROM public.user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role = 'admin' ) | authenticated: EXISTS ( SELECT 1 FROM public.user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role = 'admin' ) | authenticated: EXISTS ( SELECT 1 FROM public.user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role = 'admin' ) | authenticated: EXISTS ( SELECT 1 FROM public.user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role = 'admin' ) |
| `whisper_messages` | enabled | public: true<br>public: is_admin_or_supervisor() OR agent_name = get_user_agent_name() | public: true<br>public: public.is_admin_or_supervisor() | public: true<br>public: is_admin_or_supervisor() OR agent_name = get_user_agent_name() | public: true<br>public: public.is_admin_or_supervisor() |

> `—` com RLS ligado = ninguém além de service_role. `sem RLS` = qualquer chave anon lê/escreve tudo.

## Onde o RLS é IGNORADO (service_role) — 268 arquivo(s)

- `docs/banco/aplicadas-sem-arquivo/20261127140000_create_geo_tables_retroativo.sql`
- `docs/banco/aplicadas-sem-arquivo/20261205090000_hold_events_orfaos.sql`
- `scripts/ai-context/cenarios.mjs`
- `scripts/ai-context/gerar.unit.mjs`
- `scripts/audit-edge-functions.ts`
- `scripts/diagnostico/check-data.mjs`
- `scripts/diagnostico/check-rls.mjs`
- `scripts/diagnostico/test-api-direct.mjs`
- `scripts/diagnostico/test-auth-flow.mjs`
- `scripts/diagnostico/test-authenticated-queries.mjs`
- `scripts/diagnostico/test-call-volume-rpc.mjs`
- `scripts/diagnostico/test-dashboard-rpcs.mjs`
- `scripts/diagnostico/test-rls-access.mjs`
- `scripts/diagnostico/test-validate-ip.mjs`
- `scripts/guard-edge-servico.mjs`
- `scripts/inventario/gerar-banco.mjs`
- `scripts/inventario/gerar-catalogo-edges.mjs`
- `scripts/migracao-vault-trunks/migrar.mjs`
- `scripts/regras_negocio/generate.py`
- `scripts/supabase_snapshot/snapshot.py`
- `src/pages/ObservabilityDashboard.tsx`
- `supabase/functions/_shared/__tests__/banco-por-acesso.ts`
- `supabase/functions/_shared/__tests__/rate-limit.test.ts`
- `supabase/functions/_shared/chamadas_internas_test.ts`
- `supabase/functions/_shared/chaves.ts`
- `supabase/functions/_shared/chaves_test.ts`
- `supabase/functions/_shared/cron-db-token.ts`
- `supabase/functions/_shared/promo-tarefas/bancoSupabase.ts`
- `supabase/functions/_shared/promo-tarefas/eventos.ts`
- `supabase/functions/_shared/sip-secret.ts`
- `supabase/functions/analyze-call/__tests__/contrato.test.ts`
- `supabase/functions/analyze-call/__tests__/upstream-falha.test.ts`
- `supabase/functions/analyze-contact-profile/__tests__/contrato.test.ts`
- `supabase/functions/analyze-live-utterance/__tests__/contrato.test.ts`
- `supabase/functions/analyze-sentiment/__tests__/contrato.test.ts`
- `supabase/functions/approve-password-reset/__tests__/contrato.test.ts`
- `supabase/functions/auto-scorecard/__tests__/contrato.test.ts`
- `supabase/functions/auto-scorecard/__tests__/upstream-falha.test.ts`
- `supabase/functions/auto-scorecard/index.ts`
- `supabase/functions/chat-widget-session/__tests__/contrato.test.ts`
- `supabase/functions/chatbot-respond/__tests__/confianca-ausente.test.ts`
- `supabase/functions/chatbot-respond/__tests__/contrato.test.ts`
- `supabase/functions/chatbot-respond/__tests__/index.test.ts`
- `supabase/functions/chatbot-respond/__tests__/upstream-falha.test.ts`
- `supabase/functions/check-alerts/__tests__/contrato.test.ts`
- `supabase/functions/check-alerts/handler.ts`
- `supabase/functions/check-goals/__tests__/papel.test.ts`
- `supabase/functions/check-hold-alerts/index.ts`
- `supabase/functions/check-hold-alerts/severity.ts`
- `supabase/functions/compute-account-health/__tests__/contrato.test.ts`
- `supabase/functions/compute-account-health/index.ts`
- `supabase/functions/compute-best-time/__tests__/contrato.test.ts`
- `supabase/functions/compute-deal-health/__tests__/contrato.test.ts`
- `supabase/functions/compute-deal-health/__tests__/papel.test.ts`
- `supabase/functions/data-lake-flush/__tests__/contrato.test.ts`
- `supabase/functions/data-lake-flush/index.ts`
- `supabase/functions/database-backup/__tests__/papel.test.ts`
- `supabase/functions/database-cleanup/__tests__/papel.test.ts`
- `supabase/functions/database-cleanup/__tests__/registros.test.ts`
- `supabase/functions/detect-churn-risk/__tests__/contrato.test.ts`
- `supabase/functions/detect-churn-risk/index.ts`
- `supabase/functions/detect-key-moments/__tests__/contrato.test.ts`
- `supabase/functions/detect-key-moments/index.ts`
- `supabase/functions/embed-kb-article/__tests__/contrato.test.ts`
- `supabase/functions/enroll-voice/__tests__/contrato.test.ts`
- `supabase/functions/enroll-voice/__tests__/papel.test.ts`
- `supabase/functions/export-data-lake/__tests__/contrato.test.ts`
- `supabase/functions/extract-crm-fields/__tests__/contrato.test.ts`
- `supabase/functions/forecast-deals/__tests__/contrato.test.ts`
- `supabase/functions/forecast-deals/index.ts`
- `supabase/functions/generate-coaching-plan/__tests__/contrato.test.ts`
- `supabase/functions/generate-coaching/__tests__/contrato.test.ts`
- `supabase/functions/generate-meeting-summary/__tests__/contrato.test.ts`
- `supabase/functions/generate-summary/__tests__/contrato.test.ts`
- `supabase/functions/global-load-test/index.ts`
- `supabase/functions/health-check/__tests__/index.test.ts`
- `supabase/functions/health-check/__tests__/slo-targets_test.ts`
- `supabase/functions/ldap-sync/__tests__/contrato.test.ts`
- `supabase/functions/ldap-sync/handler.ts`
- `supabase/functions/login-attempt/__tests__/contrato.test.ts`
- `supabase/functions/login-attempt/__tests__/login.test.ts`
- `supabase/functions/notify-blocked-ip/__tests__/contrato.test.ts`
- `supabase/functions/notify-blocked-ip/__tests__/sem-remetente.test.ts`
- `supabase/functions/notify-new-device/__tests__/contrato.test.ts`
- `supabase/functions/notify-new-device/__tests__/sem-remetente.test.ts`
- `supabase/functions/notify-new-device/__tests__/upstream-falha.test.ts`
- `supabase/functions/ocr-virtual-fax/__tests__/contrato.test.ts`
- `supabase/functions/realtime-analysis/__tests__/contrato.test.ts`
- `supabase/functions/record-consent/__tests__/contrato.test.ts`
- `supabase/functions/record-consent/__tests__/papel.test.ts`
- `supabase/functions/redact-sensitive-audio/__tests__/contrato.test.ts`
- `supabase/functions/request-password-reset/__tests__/contrato.test.ts`
- `supabase/functions/rls-audit/index.ts`
- `supabase/functions/score-call-attempt/__tests__/contrato.test.ts`
- `supabase/functions/score-call/__tests__/contrato.test.ts`
- `supabase/functions/score-call/index.ts`
- `supabase/functions/send-notification/__tests__/contrato.test.ts`
- `supabase/functions/send-survey/__tests__/contrato.test.ts`
- `supabase/functions/sip-config/__tests__/contrato.test.ts`
- `supabase/functions/sync-crm-queue/index.ts`
- `supabase/functions/teams-fetch-recordings/index.ts`
- `supabase/functions/transcribe-recording/__tests__/contrato.test.ts`
- `supabase/functions/transcribe-recording/__tests__/transcricao.test.ts`
- `supabase/functions/transcribe-recording/index.ts`
- `supabase/functions/translate-summary/__tests__/contrato.test.ts`
- `supabase/functions/translate-summary/__tests__/papel.test.ts`
- `supabase/functions/translate-utterance/__tests__/contrato.test.ts`
- `supabase/functions/validate-ip/__tests__/papel.test.ts`
- `supabase/functions/verify-voice/__tests__/contrato.test.ts`
- `supabase/functions/verify-voice/__tests__/papel.test.ts`
- `supabase/functions/voice-command/__tests__/contrato.test.ts`
- `supabase/functions/voice-command/__tests__/papel.test.ts`
- `supabase/functions/voip-capacity-forecast/index.ts`
- `supabase/functions/voip-diagnostic-voice-qa/__tests__/contrato.test.ts`
- `supabase/functions/voip-executive-narrative/__tests__/contrato.test.ts`
- `supabase/functions/voip-executive-summary/index.ts`
- `supabase/functions/voip-failover-notifier/__tests__/auth_constant_time_test.ts`
- `supabase/functions/voip-failover-notifier/__tests__/contrato.test.ts`
- `supabase/functions/voip-failover-notifier/handler.ts`
- `supabase/functions/voip-recommendations/index.ts`
- `supabase/functions/voip-trunks-healthcheck/__tests__/papel.test.ts`
- `supabase/functions/voip-trunks-healthcheck/index.test.ts`
- `supabase/functions/voip-trunks-healthcheck/index.ts`
- `supabase/functions/voip-trunks-manage/__tests__/contrato.test.ts`
- `supabase/functions/webauthn-authenticate/__tests__/contador.test.ts`
- `supabase/functions/webauthn-authenticate/__tests__/contrato.test.ts`
- `supabase/functions/webauthn-authenticate/__tests__/index.test.ts`
- `supabase/functions/webauthn-challenge/__tests__/contrato.test.ts`
- `supabase/functions/webauthn-challenge/__tests__/index.test.ts`
- `supabase/functions/webhook-handler/__tests__/descontinuacao.test.ts`
- `supabase/functions/webhook-handler/__tests__/handler.test.ts`
- `supabase/functions/whatsapp-inbound/__tests__/contrato.test.ts`
- `supabase/functions/whatsapp-inbound/__tests__/descontinuacao.test.ts`
- `supabase/functions/whatsapp-inbound/hmac_test.ts`
- `supabase/functions/whatsapp-rewrite/__tests__/contrato.test.ts`
- `supabase/migrations/20250101000000_versioning.sql`
- `supabase/migrations/20260315143858_create_geo_tables_retroativo.sql`
- `supabase/migrations/20260417001429_4d360a46-05bd-40b3-a5db-9ad5586337f2.sql`
- `supabase/migrations/20260418123340_d3452a78-2e4f-4f47-9bd6-c59dabad34d6.sql`
- `supabase/migrations/20260418123436_9d9ee1c4-c236-426f-8034-7ca5df2e6d70.sql`
- `supabase/migrations/20260507194207_0b6ba7a2-4a8f-44f5-8d5f-f822e2ed9a3d.sql`
- `supabase/migrations/20260515173713_956eede7-264d-4ead-8440-33022635c0d9.sql`
- `supabase/migrations/20260522202120_9602a6a5-b48f-402b-a194-f1c009763fbc.sql`
- `supabase/migrations/20260522202145_242ac03f-8895-4f38-a4c3-0fd49b927174.sql`
- `supabase/migrations/20260711153050_e3d3822b-d711-42cf-8514-1f348c336641.sql`
- `supabase/migrations/20260712115343_8332dd3d-29a2-4017-954c-edc625f7029b.sql`
- `supabase/migrations/20260712195727_e87753b7-3685-42d0-b3c6-5fee033d22cf.sql`
- `supabase/migrations/20260712220353_071b40cb-ca2f-4b91-9f14-1f1baf77d987.sql`
- `supabase/migrations/20260713105943_b2f9b04c-7571-47f3-8b80-5a4fc5e40844.sql`
- `supabase/migrations/20260715185447_78833799-0540-48b7-9640-44ce0237af8d.sql`
- … +118 (lista completa em `context.json`)

## Funções SQL `SECURITY DEFINER` (rodam com privilégio do dono, ignoram RLS)

- `acesso_auditar`
- `acesso_chefe_id`
- `acesso_meu_colaborador_id`
- `acesso_meu_time_id`
- `acesso_meus_papeis`
- `acesso_minha_conta_id`
- `acesso_pode`
- `acesso_tem_papel`
- `add_to_dnc`
- `agendador_arquivar`
- `agent_quality_ranking`
- `apply_predictive_pacing`
- `assert_voip_trunk_admin`
- `audit_role_change`
- `audit_table_change`
- `bitrix_usuarios_vincular`
- `bridge_voip_alert_to_notification`
- `cadence_tick`
- `calculate_predictive_pace`
- `call_patterns_by_contact`
- `call_scorecards_valida_transicao`
- `can_access_agent_data`
- `carga_bitrix_conferir`
- `check_all_tables_rls_status`
- `check_cron_health`
- `check_dnc`
- `check_idle_indexes`
- `check_ip_allowed`
- `check_ip_in_cidr`
- `check_login_lockout`
- `check_queue_health`
- `check_rate_limit`
- `check_rls_enabled`
- `check_suspicious_activity`
- `check_table_bloat`
- `claim_next_dialer_contact`
- `cleanup_expired_challenges`
- `cleanup_old_data`
- `cleanup_old_logs`
- `contact_insights_metrics`
- `cron_health_rows`
- `descartar_indice`
- `dialer_queue_espelha_campanha`
- `dnc_track_removal`
- `dp_ler_colaboradores`
- `dp_ler_superiores`
- `edge_function_url`
- `enforce_optimistic_lock`
- `evento_inbox_ao_receber`
- `evento_inbox_processar`
- `eventos_cron_valido`
- `eventos_destino_ativar`
- `eventos_destino_salvar`
- `eventos_finalizar`
- `eventos_publicar`
- `eventos_receber`
- `eventos_reenfileirar`
- `eventos_reenviar_janela`
- `eventos_reprocessar_entrada`
- `eventos_reprocessar_sem_tratador`
- `eventos_republicar_sem_destino`
- `eventos_reservar_lote`
- `eventos_rota_testar`
- `eventos_segredo_destino`
- `exec_sql`
- `expire_parked_calls`
- `geo_restrictions_protege_ultimo`
- `geo_settings_exige_lista`
- `gestor_desligado_perde_papel`
- `get_agent_financial_leaderboard`
- `get_agent_performance`
- `get_agent_quality_ranking`
- `get_agents_with_active_calls`
- `get_auth_agent_id`
- `get_call_queues_overview`
- `get_call_volume_stats`
- `get_contact_interaction_metrics`
- `get_cron_health`
- `get_dashboard_stats`
- `get_database_health_snapshot`
- `get_index_usage`
- `get_optimistic_lock_stats`
- `get_profile_role`
- `get_queue_stats`
- `get_sla_compliance`
- `get_top_slow_queries`
- `get_user_agent_id`
- `get_user_agent_name`
- `get_user_role`
- `get_user_roles`
- `get_webhook_flush_daily`
- `gravacao_atendentes_visiveis`
- `gravacao_colaboradores_visiveis`
- `gravacao_define_atendente`
- `gravacao_papel`
- `gravacao_ve_todas`
- `guard_ramal_com_gravacao`
- `guard_vinculo_colaborador`
- `handle_kb_article_history`
- `handle_new_user`
- `has_permission`
- `has_role`
- `hold_events_marcar_orfaos`
- `hold_events_orfaos`
- `increment_weekly_stats`
- `is_active_agent`
- `is_admin`
- `is_admin_or_supervisor`
- `is_admin_user`
- `is_own_call_session`
- `is_supervisor`
- `ldap_bind_password_read`
- `ldap_bind_password_upsert`
- `ligacao_arquivar`
- `ligacao_arquivo_auditado`
- `ligacao_define_atendente`
- `ligacao_mudar_arquivo`
- `ligacao_ouvivel`
- `ligacao_reabrir`
- `ligacoes_arquivadas`
- `log_audit_event`
- `log_critical_rls_event`
- `log_index_drop_copy`
- `log_rls_event`
- `logins_visiveis`
- `minha_equipe`
- `notify_bloat_hotspots`
- `notify_idle_indexes`
- `notify_lock_conflict_hotspot`
- `notify_suspicious_index_drop_activity`
- `notify_trunk_offline`
- `notify_webhook_failure_spike`
- `pessoa_visivel`
- `preenche_atendente_ref`
- `prevent_role_escalation`
- `process_audit_log`
- `promo_tarefas_agenda_saude`
- `publica_contato_registrado`
- `publica_lead_captado`
- `publica_ligacao_registrada`
- `purgar_cron_job_run_details`
- `purgar_logs_por_classe`
- `purge_webhook_inbox`
- `queue_health_rows`
- `recalc_deal_health`
- `record_failed_login`
- `record_successful_login`
- `record_trunk_usage`
- `registrar_indices_sem_uso`
- `registrar_mudanca_status_agente`
- `reset_public_index_stats`
- `retencao_apagar_lote`
- `retencao_limpar_cron_detalhes`
- `rh_espelho_registrar_sync`
- `rh_espelho_sincronizar`
- `security_alert_sources`
- `snapshot_deals_daily`
- `status_trunk_daily`
- `status_webhook_daily`
- `sync_profile_role_from_user_roles`
- `tarefas_abrir_papel_vago`
- `tarefas_api_atualizar`
- `tarefas_api_listar`
- `tarefas_aplicar_acesso`
- `tarefas_aplicar_carteira`
- `tarefas_aplicar_colaborador`
- `tarefas_aplicar_ferias`
- `tarefas_avaliar_condicao`
- `tarefas_avaliar_folha`
- `tarefas_condicao_data`
- `tarefas_conferir_checklist`
- `tarefas_conferir_coluna`
- `tarefas_conferir_fechamento`
- `tarefas_config`
- `tarefas_cronometro`
- `tarefas_disponivel`
- `tarefas_eh_dia_util`
- `tarefas_fechar_papeis_preenchidos`
- `tarefas_horas_uteis_entre`
- `tarefas_meu_colaborador_id`
- `tarefas_modelo_aviso_aprovar`
- `tarefas_modelo_aviso_ligar`
- `tarefas_modelo_aviso_salvar`
- `tarefas_ocupantes`
- `tarefas_pode`
- `tarefas_pode_aprovar_aviso`
- `tarefas_pode_configurar`
- `tarefas_pode_configurar_algum`
- `tarefas_pode_mudar_prazo`
- `tarefas_pode_na_tarefa`
- `tarefas_pode_no_anexo`
- `tarefas_pode_ver_quadro`
- `tarefas_prazo_da_regra`
- `tarefas_prazo_horas_uteis`
- `tarefas_processar_evento`
- `tarefas_publicar_ponte`
- `tarefas_registrar_evento`
- `tarefas_regra_remover`
- `tarefas_regra_salvar`
- `tarefas_regras_ligar`
- `tarefas_regras_semear`
- `tarefas_resolver_responsavel`
- `tarefas_robo_acao`
- `tarefas_robo_antes_de_gravar`
- `tarefas_robo_enfileirar`
- `tarefas_robo_executar`
- `tarefas_robo_guardar_versao`
- `tarefas_robo_ligar`
- `tarefas_robo_salvar`
- `tarefas_robos_disparar`
- `tarefas_robos_disparar_comentario`
- `tarefas_robos_reprocessar`
- `tarefas_robos_rodar`
- `tarefas_rodizio_escolher`
- `tarefas_trata_tipo`
- `tarefas_varrer_atrasos`
- `token_cron_valido`
- `transcricao_avisar`
- `transcricao_concluir`
- `transcricao_conferir_config`
- `transcricao_config`
- `transcricao_falhar`
- `transcricao_fechar_gasto`
- `transcricao_pendentes`
- `transcricao_reservar`
- `trg_recalc_deals_on_interaction`
- `trigger_auto_scorecard`
- `user_roles_guard_ultimo_admin`
- `validate_audit_insert`
- `validate_call_queue`
- `validate_park_orbit`
- `validate_parked_call`
- `validate_queue_audio_slots`
- `voip_trunk_secret_delete`
- `voip_trunk_secret_read`
- `voip_trunk_secret_upsert`
- `webhook_inbox_receive`

## Edge functions públicas (sem JWT — qualquer um chama)

- `approve-password-reset`
- `auto-scorecard`
- `chat-widget-session`
- `check-queue-metrics`
- `cleanup-lock-conflicts`
- `cleanup-recordings`
- `data-lake-flush`
- `dialer-pacing-tick`
- `enforce-sla`
- `eventos-despachante`
- `fuzz-test-runner`
- `generate-coaching-track`
- `health-check`
- `ldap-sync`
- `login-attempt`
- `request-password-reset`
- `sync-crm-queue`
- `transcribe-recording`
- `voip-failover-notifier`
- `voip-trunks-healthcheck`
- `webauthn-authenticate`
- `webauthn-challenge`
- `webhook-handler`
- `whatsapp-inbound`

## Rotas protegidas no front

| Rota | Guard | Roles | Arquivo |
|---|---|---|---|
| /* | ProtectedRoute |  | `src/App.tsx` |
| /app | ProtectedRoute |  | `scripts/ai-context/gerar.unit.mjs` |
| /dashboard | ProtectedRoute |  | `src/components/auth/__tests__/ProtectedRoute.sessionExpiry.test.tsx` |
| path | ProtectedRoute |  | `src/App.tsx` |

Guards usados: Protected, ProtectedRoute

Middleware matcher (Next.js): nenhum

## Grants / Revokes (agrupados por role e privilégio)

| Ação | Para/De | Privilégios | Objetos |
|---|---|---|---|
| grant | anon | execute | `indicadores_360_hello` |
| grant | anon, authenticated | execute | `check_login_lockout`, `record_failed_login`, `record_successful_login`, `check_ip_allowed`, `status_trunk_daily`, `status_webhook_daily` |
| grant | anon, authenticated | insert, update, delete, truncate | `agent_weekly_stats` |
| grant | anon, authenticated | update, truncate | `agent_badges` |
| grant | authenticated | execute | `log_audit_event`, `get_dashboard_stats`, `get_queue_stats`, `log_audit_event`, `get_agent_performance`, `get_call_history_with_summaries`, `get_call_volume_stats`, `get_agents_with_active_calls`, `check_all_tables_rls_status`, `has_role`, `has_permission`, `get_user_role`, `get_user_agent_name`, `get_auth_agent_id`, `get_user_agent_id` … +36 |
| grant | authenticated | insert | `client_errors` |
| grant | authenticated | select | `financial_impact_daily`, `index_drop_audit`, `deal_pipeline_snapshots`, `cadence_step_runs`, `retencao_execucoes`, `rh_colaboradores_espelho`, `rh_colaboradores_espelho_estado`, `agent_status_history`, `agent_status_history`, `call_summaries`, `call_control_audit_logs`, `tarefa_feriados`, `tarefa_motivos_cancelamento`, `tarefas`, `tarefa_eventos` … +8 |
| grant | authenticated | select, insert | `webhook_flush_metrics`, `call_recordings`, `tarefa_checklist`, `tarefa_comentarios`, `tarefa_anexos` |
| grant | authenticated | select, insert, update | `ai_call_triage`, `call_transcriptions`, `parked_calls` |
| grant | authenticated | select, insert, update, delete | `deal_revenue_snapshots`, `shift_swap_suggestions`, `data_lake_exports`, `dialer_favorites`, `call_queues`, `call_queue_members`, `ring_groups`, `ring_group_members`, `queue_audio_prompts`, `call_park_orbits`, `parked_calls`, `user_preferences`, `queue_skill_requirements`, `bitrix_users`, `virtual_fax` |
| grant | authenticated | select, update | `client_errors` |
| grant | authenticated | update, delete | `rate_limit_logs` |
| grant | authenticated, service_role | execute | `get_agent_financial_leaderboard`, `calculate_predictive_pace`, `recalc_deal_health`, `expire_parked_calls`, `calculate_predictive_pace`, `check_all_tables_rls_status`, `check_idle_indexes`, `expire_parked_calls`, `get_agent_financial_leaderboard`, `get_agent_performance`, `get_agents_with_active_calls`, `get_call_history_with_summaries`, `get_call_volume_stats`, `get_dashboard_stats`, `get_database_health_snapshot` … +88 |
| grant | authenticated, service_role | select | `gravacao_escutas`, `gravacoes_lista`, `ia_uso_diario` |
| grant | optimistic_lock_writer | insert | `optimistic_lock_conflicts` |
| grant | postgres | all privileges | `cron` |
| grant | postgres, service_role | execute | `edge_function_url`, `cadence_tick`, `token_cron_valido`, `dp_ler_colaboradores`, `rh_espelho_registrar_sync`, `rh_espelho_sincronizar`, `dp_ler_colaboradores`, `encerrar_sessoes_do_token` |
| grant | service_role | all | `deal_revenue_snapshots`, `shift_swap_suggestions`, `data_lake_exports`, `index_drop_audit`, `webhook_flush_metrics`, `dialer_favorites`, `call_queues`, `call_queue_members`, `ring_groups`, `ring_group_members`, `queue_audio_prompts`, `call_park_orbits`, `parked_calls`, `deal_pipeline_snapshots`, `client_errors` … +7 |
| grant | service_role | execute | `check_all_tables_rls_status`, `log_rls_event`, `apply_predictive_pacing`, `snapshot_deals_daily`, `apply_predictive_pacing`, `check_ip_in_cidr`, `check_rate_limit`, `check_rls_enabled`, `cleanup_expired_challenges`, `snapshot_deals_daily`, `check_cron_health`, `check_cron_health`, `voip_trunk_secret_read`, `queue_health_rows`, `check_queue_health` … +80 |
| grant | service_role | select | `migration_rollbacks`, `voip_trunk_senha_pendente`, `migration_status`, `evento_fila_saude`, `agendador_historico`, `agendador_historico_linhas`, `vw_chaves_sem_dono`, `evento_fila_saude`, `evento_fila_motivos`, `evento_inbox_sem_tratador`, `evento_rota_saude`, `evento_rota_entrada`, `tarefa_inbox_sem_tratador` |
| grant | service_role | select, insert, update | `gravacao_transcricoes`, `contratos_produzidos` |
| grant | service_role | usage | `evento_publicacao_falha_id_seq`, `acesso_auditoria_id_seq`, `evento_publicacao_falha_id_seq` |
| revoke | PUBLIC | all | `log_index_drop_copy`, `expire_parked_calls`, `cron_health_rows`, `is_own_call_session`, `reorder_dialer_favorites`, `agent_quality_ranking`, `security_alert_sources`, `status_trunk_daily`, `status_webhook_daily`, `contact_insights_metrics`, `agent_quality_ranking`, `security_alert_sources`, `dialer_queue_espelha_campanha`, `purgar_logs_por_classe`, `purgar_cron_job_run_details` … +2 |
| revoke | PUBLIC | execute | `get_dashboard_stats`, `get_queue_stats`, `get_call_history_with_summaries`, `get_call_volume_stats`, `get_agents_with_active_calls`, `cleanup_old_logs`, `log_rls_event` |
| revoke | PUBLIC, anon | all | `calculate_predictive_pace`, `recalc_deal_health`, `get_cron_health`, `get_cron_health`, `get_agent_quality_ranking`, `get_sla_compliance`, `get_contact_interaction_metrics`, `get_optimistic_lock_stats`, `get_webhook_flush_daily`, `calculate_predictive_pace`, `get_sla_compliance` |
| revoke | PUBLIC, anon | execute | `get_user_roles`, `get_profile_role`, `has_permission`, `add_to_dnc`, `check_dnc`, `check_calling_hours`, `check_ip_allowed`, `get_auth_agent_id`, `sync_profile_role_from_user_roles`, `is_admin_user`, `has_role` |
| revoke | PUBLIC, anon, authenticated | all | `apply_predictive_pacing`, `snapshot_deals_daily`, `edge_function_url`, `snapshot_deals_daily`, `check_cron_health`, `check_cron_health`, `token_cron_valido`, `queue_health_rows`, `check_queue_health`, `webhook_inbox_receive`, `purge_webhook_inbox`, `call_patterns_by_contact`, `dp_ler_colaboradores`, `rh_espelho_registrar_sync`, `queue_health_rows` … +7 |
| revoke | PUBLIC, anon, authenticated | execute | `update_saved_filters_updated_at` |
| revoke | PUBLIC, anon, authenticated, service_role | all | `cron_health_rows` |
| revoke | PUBLIC, authenticated | all | `indicadores_360_hello` |
| revoke | anon | all | `financial_impact_daily`, `cadence_step_runs`, `agent_quality_ranking`, `security_alert_sources`, `contact_insights_metrics`, `agent_quality_ranking`, `security_alert_sources`, `ai_call_triage`, `agent_status_history`, `queue_skill_requirements` |
| revoke | anon | execute | `cleanup_old_logs` |
| revoke | anon | update, delete | `rate_limit_logs` |
| revoke | anon, PUBLIC | execute | `get_agent_financial_leaderboard`, `get_agent_financial_leaderboard` |
| revoke | anon, authenticated | all | `migration_rollbacks`, `webhook_inbox`, `retencao_execucoes`, `voip_trunk_senha_pendente`, `rh_colaboradores_espelho`, `rh_colaboradores_espelho_estado`, `schema_migrations`, `migration_status`, `evento_publicacao_falha_id_seq`, `call_recordings`, `indicadores_360_chaves`, `vw_chaves_sem_dono`, `acesso_auditoria_id_seq`, `evento_publicacao_falha_id_seq`, `tarefa_feriados` … +2 |
| revoke | anon, authenticated | delete, truncate | `call_sessions`, `parked_calls` |
| revoke | anon, authenticated | execute | `cleanup_old_data`, `check_all_tables_rls_status`, `cleanup_expired_challenges`, `check_all_tables_rls_status`, `cleanup_old_data`, `cleanup_expired_challenges`, `check_rls_enabled` |
| revoke | anon, authenticated | insert, update, delete, truncate | `agent_weekly_stats` |
| revoke | anon, authenticated | update, truncate | `agent_badges` |
| revoke | anon, authenticated, service_role | all | `cron_health_rows` |
| revoke | authenticated | all | `agent_status_history` |
| revoke | authenticated | insert, update, delete, truncate, references, trigger | `cadence_step_runs` |
| revoke | authenticated | update | `acesso_usuario` |
| revoke | public | all | `get_agent_financial_leaderboard`, `tarefas_pode_configurar`, `tarefas_regra_salvar`, `tarefas_regra_remover`, `tarefas_robo_salvar`, `tarefas_robo_ligar`, `tarefas_pode_configurar_algum`, `tarefas_pode_aprovar_aviso`, `tarefas_modelo_aviso_salvar`, `tarefas_modelo_aviso_aprovar`, `tarefas_modelo_aviso_ligar` |
| revoke | public, anon | all | `claim_next_dialer_contact`, `assert_voip_trunk_admin`, `voip_trunk_secret_upsert`, `voip_trunk_secret_read`, `voip_trunk_secret_delete`, `ldap_bind_password_upsert`, `ldap_bind_password_read`, `hold_events_orfaos`, `hold_events_marcar_orfaos`, `check_idle_indexes`, `get_index_usage`, `gravacao_papel`, `gravacao_ve_todas`, `gravacao_atendentes_visiveis`, `gravacao_caminho_valido` … +48 |
| revoke | public, anon | execute | `increment_weekly_stats`, `is_own_call_session` |
| revoke | public, anon, authenticated | all | `cadence_tick`, `voip_trunk_senha_pendente_total`, `exec_sql`, `registrar_mudanca_status_agente`, `recalc_hold_time_from_events`, `webhook_inbox_touch`, `reorder_dialer_favorites`, `eventos_publicar`, `eventos_reservar_lote`, `eventos_finalizar`, `eventos_receber`, `eventos_reenfileirar`, `eventos_reprocessar_entrada`, `eventos_reenviar_janela`, `eventos_republicar_sem_destino` … +114 |
| revoke | public, anon, authenticated | execute | `dnc_track_removal`, `retencao_apagar_lote`, `retencao_limpar_cron_detalhes` |
| revoke | public, anon, authenticated, service_role | all | `gravacao_escutas`, `ia_uso_diario`, `transcricao_avisar`, `transcricao_conferir_config`, `transcricoes_antigas`, `auditoria_recuperar_linhas`, `cleanup_old_logs`, `agendador_historico`, `agendador_historico_linhas`, `agendador_arquivar` |
| revoke | service_role | all | `transcricao_fechar_gasto` |
| revoke | service_role | delete, truncate | `gravacao_transcricoes` |
| revoke | service_role | insert, update, delete, truncate | `gravacoes_lista` |

## Riscos de acesso detectados

| Tabela | Problema | Arquivos |
|---|---|---|
| `battle_card_triggers` | acessada do front (2 arquivo(s)) sem RLS (não encontrado) | `src/hooks/useBattleCardDetection.ts`<br>`src/pages/BattleCards.tsx` |
| `battle_cards` | acessada do front (2 arquivo(s)) sem RLS (não encontrado) | `src/hooks/useBattleCardDetection.ts`<br>`src/pages/BattleCards.tsx` |
| `call_key_moments` | acessada do front (2 arquivo(s)) sem RLS (não encontrado) | `src/components/executive/ConversationIntelligenceCard.tsx`<br>`src/hooks/useKeyMoments.ts` |
| `call_transcripts_searchable` | acessada do front (1 arquivo(s)) sem RLS (não encontrado) | `src/hooks/useCallSession.ts` |
| `coaching_timestamps` | acessada do front (3 arquivo(s)) sem RLS (não encontrado) | `src/components/call-history/CallDetailDialog.tsx`<br>`src/components/conversation-intelligence/BattleCardAlert.tsx`<br>`src/components/conversation-intelligence/CoachingTimeline.tsx` |
| `financial_impact_daily` | acessada do front (1 arquivo(s)) sem RLS (não encontrado) | `src/hooks/useFinancialImpact.ts` |
| `geo_access_logs` | front faz SELECT mas nenhuma política RLS permite SELECT → vai falhar/retornar vazio para usuários | `src/hooks/useGeoBlocking.ts` |
| `geo_restrictions` | front faz INSERT mas nenhuma política RLS permite INSERT → vai falhar/retornar vazio para usuários | `src/hooks/useGeoBlocking.ts` |
| `geo_restrictions` | front faz DELETE mas nenhuma política RLS permite DELETE → vai falhar/retornar vazio para usuários | `src/hooks/useGeoBlocking.ts` |
| `geo_settings` | front faz INSERT mas nenhuma política RLS permite INSERT → vai falhar/retornar vazio para usuários | `src/hooks/useGeoBlocking.ts` |
| `geo_settings` | front faz UPDATE mas nenhuma política RLS permite UPDATE → vai falhar/retornar vazio para usuários | `src/hooks/useGeoBlocking.ts` |
| `gravacoes_lista` | acessada do front (2 arquivo(s)) sem RLS (não encontrado) | `src/components/call-history/CallDetailDialog.tsx`<br>`src/hooks/useRecordings.ts` |
| `live_sentiment_snapshots` | acessada do front (2 arquivo(s)) sem RLS (não encontrado) | `src/components/ai/live-call/useLiveInsights.ts`<br>`src/hooks/useLiveSentiment.ts` |

## Multi-tenancy

- Chave de tenant: **`account_id`** presente em 7 tabela(s): `contacts`, `churn_risk_signals`, `renewals`, `account_journey_history`, `survey_responses`, `success_plans`, `conversations`
- Cobertura: 3% das tabelas. Abaixo de 60% — isolamento provavelmente por usuário (auth.uid()) ou misto; não flagado por tabela.

## Soft delete (registros 'apagados' continuam na tabela — filtre!)

| Tabela | Coluna |
|---|---|
| `dashboard_goals` | `is_active` |
| `user_roles` | `is_active` |
| `active_sessions` | `is_active` |
| `dnc_list` | `is_active` |
| `dnc_list` | `removed_at` |
| `calling_hours_config` | `is_active` |
| `call_flows` | `is_active` |
| `battle_cards` | `is_active` |
| `battle_card_triggers` | `is_active` |
| `scorecard_templates` | `is_active` |
| `cadences` | `is_active` |
| `trackers` | `is_active` |
| `churn_risk_signals` | `is_active` |
| `customer_journey_stages` | `is_active` |
| `surveys` | `is_active` |
| `shift_templates` | `is_active` |
| `skills` | `is_active` |
| `learning_modules` | `is_active` |
| `chat_sessions` | `is_active` |
| `routing_rules` | `is_active` |
| `sla_policies` | `is_active` |
| `objection_library` | `is_active` |
| `compliance_rules` | `is_active` |
| `voice_prints` | `is_active` |
| `cultural_hints` | `is_active` |
| `voip_trunks` | `is_active` |
| `bitrix_users` | `active` |
| `call_queues` | `is_active` |
| `call_queue_members` | `is_active` |
| `ring_groups` | `is_active` |
| `queue_audio_prompts` | `is_active` |
| `call_park_orbits` | `is_active` |
| `evento_destinos` | `ativo` |
| `acesso_usuario` | `ativo` |
| `acesso_papeis` | `ativo` |
| `tarefa_quadros` | `ativo` |
| `tarefa_colunas` | `ativo` |
| `tarefa_motivos_cancelamento` | `ativo` |
| `tarefa_modelos_aviso` | `ativo` |
| `tarefa_robos` | `ativo` |

## Auditoria (colunas de rastreio)

| Tabela | Colunas |
|---|---|
| `saved_filters` | `created_at`, `updated_at` |
| `contacts` | `created_at`, `updated_at` |
| `queue_items` | `created_at` |
| `agents` | `created_at`, `updated_at` |
| `call_sessions` | `created_at` |
| `call_transcriptions` | `created_at` |
| `call_analyses` | `created_at` |
| `call_summaries` | `created_at` |
| `call_alerts` | `created_at` |
| `agent_goals` | `created_at`, `updated_at` |
| `contact_interactions` | `created_at` |
| `contact_alerts` | `created_at` |
| `call_recordings` | `created_at` |
| `hold_events` | `created_at` |
| `hold_alert_settings` | `created_at`, `updated_at` |
| `whisper_messages` | `created_at` |
| `barge_in_sessions` | `created_at` |
| `scheduled_callbacks` | `created_at`, `created_by`, `updated_at` |
| `dialer_campaigns` | `created_at`, `created_by`, `updated_at` |
| `dialer_queue` | `created_at`, `updated_at` |
| `badges` | `created_at` |
| `agent_weekly_stats` | `created_at`, `updated_at` |
| `coaching_recommendations` | `created_at` |
| `user_profiles` | `created_at`, `updated_at` |
| `queue_metrics_settings` | `created_at`, `updated_at` |
| `dashboard_goals` | `created_at`, `updated_at` |
| `goal_violations` | `created_at` |
| `security_alerts` | `created_at` |
| `ip_whitelist` | `created_at`, `created_by` |
| `user_ip_restrictions` | `created_at`, `updated_at` |
| `user_allowed_ips` | `created_at` |
| `blocked_access_logs` | `created_at` |
| `user_roles` | `created_at`, `updated_at` |
| `permissions` | `created_at` |
| `role_permissions` | `created_at` |
| `rate_limit_logs` | `created_at` |
| `rate_limit_settings` | `created_at`, `updated_at` |
| `user_mfa_settings` | `created_at`, `updated_at` |
| `active_sessions` | `created_at` |
| `rate_limit_alerts` | `created_at` |
| `user_passkeys` | `created_at` |
| `webauthn_challenges` | `created_at` |
| `password_reset_requests` | `created_at` |
| `login_attempts` | `created_at` |
| `account_lockouts` | `created_at`, `updated_at` |
| `dnc_list` | `created_at`, `updated_at` |
| `dnc_import_logs` | `created_at` |
| `calling_hours_config` | `created_at`, `updated_at` |
| `holidays` | `created_at` |
| `consent_history` | `created_at` |
| `compliance_settings` | `created_at`, `updated_at`, `updated_by` |
| `geo_access_logs` | `created_at` |
| `geo_restrictions` | `created_at`, `created_by`, `updated_at` |
| `geo_settings` | `created_at`, `updated_at` |
| `notifications` | `created_at`, `updated_at` |
| `notification_preferences` | `created_at`, `updated_at` |
| `call_flows` | `created_at`, `created_by`, `updated_at` |
| `voicemail_messages` | `created_at` |
| `topic_detections` | `created_at` |
| `manager_alerts` | `created_at` |
| `video_conferences` | `created_at`, `updated_at` |
| `hot_desking_stations` | `created_at`, `updated_at` |
| `virtual_fax` | `created_at`, `created_by` |
| `number_porting_requests` | `created_at`, `created_by`, `updated_at` |
| `toll_free_numbers` | `created_at`, `updated_at` |
| `topic_trends` | `created_at` |
| `agent_devices` | `created_at`, `updated_at` |
| `agent_ring_settings` | `created_at`, `updated_at` |
| `call_key_moments` | `created_at` |
| `battle_cards` | `created_at`, `created_by`, `updated_at` |
| `battle_card_triggers` | `created_at` |
| `call_transcripts_searchable` | `created_at`, `updated_at` |
| `coaching_timestamps` | `created_at` |
| `live_sentiment_snapshots` | `created_at` |
| `deals` | `created_at`, `created_by`, `updated_at` |
| `scorecard_templates` | `created_at`, `created_by`, `updated_at` |
| `scorecard_criteria` | `created_at` |
| `call_scorecards` | `created_at`, `updated_at` |
| `scorecard_responses` | `created_at` |
| `cadences` | `created_at`, `created_by`, `updated_at` |
| `cadence_steps` | `created_at` |
| `cadence_enrollments` | `created_at`, `updated_at` |
| `trackers` | `created_at`, `created_by`, `updated_at` |
| `tracker_matches` | `created_at` |
| `call_playlists` | `created_at`, `created_by`, `updated_at` |
| `playlist_items` | `created_at` |
| `accounts` | `created_at`, `updated_at` |
| `churn_risk_signals` | `created_at` |
| `renewals` | `created_at`, `updated_at` |
| `customer_journey_stages` | `created_at`, `updated_at` |
| `account_journey_history` | `created_at` |
| `surveys` | `created_at`, `created_by`, `updated_at` |
| `survey_responses` | `created_at` |
| `success_plans` | `created_at`, `updated_at` |
| `success_plan_milestones` | `created_at`, `updated_at` |
| `shift_templates` | `created_at`, `created_by`, `updated_at` |
| `agent_shifts` | `created_at`, `created_by`, `updated_at` |
| `time_off_requests` | `created_at`, `updated_at` |
| `skills` | `created_at`, `updated_at` |
| `agent_skills` | `created_at`, `updated_at` |
| `coaching_assignments` | `created_at`, `updated_at` |
| `learning_modules` | `created_at`, `created_by`, `updated_at` |
| `conversation_messages` | `created_at` |
| `email_tickets` | `created_at` |
| `chat_sessions` | `created_at` |
| `kb_categories` | `created_at`, `updated_at` |
| `kb_articles` | `created_at`, `updated_at` |
| `kb_article_views` | `created_at` |
| `bot_conversations` | `created_at` |
| `routing_rules` | `created_at`, `created_by`, `updated_at` |
| `sla_policies` | `created_at`, `updated_at` |
| `meeting_summaries` | `created_at`, `updated_at` |
| `live_assist_signals` | `created_at` |
| `objection_library` | `created_at`, `created_by`, `updated_at` |
| `compliance_rules` | `created_at`, `created_by`, `updated_at` |
| `crm_field_suggestions` | `created_at`, `updated_at` |
| `voice_prints` | `created_at`, `updated_at` |
| `fraud_signals` | `created_at`, `updated_at` |
| `redaction_log` | `created_at` |
| `consent_records` | `created_at`, `updated_at` |
| `contact_engagement_patterns` | `created_at`, `updated_at` |
| `call_translations` | `created_at` |
| `cultural_hints` | `created_at`, `updated_at` |
| `call_quality_metrics` | `created_at`, `updated_at` |
| `voip_quality_alerts` | `created_at` |
| `voip_trunks` | `created_at`, `created_by`, `updated_at` |
| `agent_trunk_assignments` | `created_at`, `created_by`, `updated_at` |
| `voip_trunk_health_checks` | `created_at` |
| `voip_trunk_usage_metrics` | `created_at` |
| `system_settings` | `created_at`, `updated_at` |
| `crm_sync_queue` | `created_at`, `updated_at` |
| `performance_metrics` | `created_at` |
| `kb_article_history` | `created_at` |
| `voip_monitoring_settings` | `created_at`, `updated_at` |
| `call_control_audit_logs` | `created_at` |
| `rls_audit_logs` | `created_at` |
| `webhook_secrets` | `created_at`, `updated_at` |
| `deal_revenue_snapshots` | `created_at` |
| `shift_swap_suggestions` | `created_at`, `updated_at` |
| `data_lake_exports` | `created_at` |
| `index_drop_audit` | `created_at` |
| `webhook_flush_metrics` | `created_at` |
| `dialer_favorites` | `created_at`, `updated_at` |
| `call_queues` | `created_at`, `created_by`, `updated_at` |
| `call_queue_members` | `created_at`, `updated_at` |
| `ring_groups` | `created_at`, `updated_at` |
| `ring_group_members` | `created_at`, `updated_at` |
| `queue_audio_prompts` | `created_at`, `created_by`, `updated_at` |
| `call_park_orbits` | `created_at`, `updated_at` |
| `parked_calls` | `created_at`, `updated_at` |
| `user_preferences` | `created_at`, `updated_at` |
| `deal_pipeline_snapshots` | `created_at`, `updated_at` |
| `cadence_step_runs` | `created_at` |
| `webhook_inbox` | `created_at`, `updated_at` |
| `ai_call_triage` | `created_at`, `created_by`, `updated_at` |
| `queue_skill_requirements` | `created_at` |
| `evento_destinos` | `criado_em` |
| `evento_publicacao_falha` | `criado_em` |
| `transcricao_gastos` | `criado_em` |
| `transcricoes_antigas` | `created_at` |
| `chave_mestra_registro` | `criado_em` |
| `chave_mestra_alvo` | `criado_em` |
| `acesso_usuario` | `atualizado_em` |
| `acesso_papeis` | `atualizado_em` |
| `acesso_delegacao` | `criado_em` |
| `acesso_auditoria` | `criado_em` |
| `contratos_produzidos` | `criado_em` |
| `tarefa_feriados` | `atualizado_em` |
| `tarefa_quadros` | `criado_em` |
| `tarefa_motivos_cancelamento` | `criado_em` |
| `regras_tarefa` | `atualizado_em`, `criado_em` |
| `tarefas` | `created_at`, `updated_at` |
| `tarefa_comentarios` | `criado_em` |
| `tarefa_anexos` | `criado_em` |
| `tarefa_eventos` | `criado_em` |
| `tarefa_times_dp` | `atualizado_em` |
| `tarefa_config` | `atualizado_em` |
| `tarefa_rodizio_posicao` | `atualizado_em` |
| `tarefa_carteira` | `atualizado_em` |
| `tarefa_ferias` | `atualizado_em` |
| `tarefa_modelos_aviso` | `criado_em` |
| `tarefa_robos` | `atualizado_em`, `criado_em` |
| `tarefa_robo_execucoes` | `criado_em` |
| `tarefa_robo_passos` | `criado_em` |
| `audit_logs` | `created_at` |
| `conversations` | `created_at`, `updated_at` |

## Dados pessoais / sensíveis (LGPD — cuidado em logs, exports, prompts de IA)

| Tabela | Coluna |
|---|---|
| `contacts` | `phone` |
| `contacts` | `email` |
| `agents` | `email` |
| `dialer_queue` | `phone` |
| `user_profiles` | `email` |
| `ip_whitelist` | `ip_address` |
| `user_allowed_ips` | `ip_address` |
| `blocked_access_logs` | `ip_address` |
| `rate_limit_logs` | `ip_address` |
| `active_sessions` | `ip_address` |
| `rate_limit_alerts` | `ip_address` |
| `password_reset_requests` | `ip_address` |
| `login_attempts` | `email` |
| `login_attempts` | `ip_address` |
| `account_lockouts` | `email` |
| `dnc_list` | `phone` |
| `consent_history` | `phone` |
| `consent_history` | `ip_address` |
| `geo_access_logs` | `ip_address` |
| `chat_sessions` | `ip_address` |
| `consent_records` | `phone` |
| `consent_records` | `ip_address` |
| `bitrix_users` | `email` |
| `dialer_favorites` | `phone` |
| `rh_colaboradores_espelho` | `email` |
| `acesso_usuario` | `email` |
| `audit_logs` | `ip_address` |
| `gravacoes_lista` | `telefone` |

## Colunas de dinheiro (tipo importa: numeric ✅ / float ❌)

| Tabela | Coluna | Tipo |
|---|---|---|
| `call_summaries` | `customer_satisfaction` | `INTEGER` |
| `dialer_campaigns` | `total_contacts` | `INTEGER` |
| `agent_weekly_stats` | `total_calls` | `INTEGER` |
| `agent_weekly_stats` | `total_duration_seconds` | `INTEGER` |
| `dnc_import_logs` | `total_records` | `INTEGER` |
| `topic_trends` | `total_occurrences` | `INTEGER` |
| `coaching_timestamps` | `feedback_type` | `TEXT` |
| `call_scorecards` | `total_score` | `NUMERIC(6,2)` |
| `call_scorecards` | `feedback` | `TEXT` |
| `contact_engagement_patterns` | `total_answered` | `number` |
| `contact_engagement_patterns` | `total_attempts` | `number` |
| `voip_trunks` | `cost_per_minute_cents` | `INTEGER` |
| `deal_pipeline_snapshots` | `total_value_cents` | `BIGINT` |
| `transcricao_gastos` | `custo_usd` | `numeric(12,` |
| `tarefa_config` | `valor` | `jsonb` |
| `financial_impact_daily` | `total_calls` | `number` |
| `financial_impact_daily` | `total_seconds` | `number` |
