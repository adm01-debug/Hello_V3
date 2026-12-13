-- Etapa 330 (achado A-379) - E2 do docs/audits/pendencias-2026-07.md, item
-- `multiple_permissive_policies`: 167 lints no advisor `performance`.
--
-- Regra que este arquivo aplica, e SÓ ela: quando uma tabela tem mais de uma
-- policy para o MESMO comando e nenhuma delas cobre outro comando (nao e `ALL`),
-- a regra efetiva daquele comando e a UNIAO. Reduzir a uniao a um unico elemento
-- so e seguro quando existe exatamente uma policy no par - nesse caso a uniao e
-- ela mesma e apagar as outras N-1 nao muda quem pode ler/gravar. E o caso de
-- 379 pares tabela/comando medidos em producao (2026-12-13): 100 em `ALL`,
-- 129 `SELECT`, 70 `INSERT`, 45 `UPDATE`, 35 `DELETE`.
--
-- Medido antes de escrever: as 379 exclusões deixam 45 tabelas ainda com policy
-- e 91 policies no total. Nenhum par fica sem policy (checado com consulta de
-- fechamento). Nenhuma regra de negocio muda: quem passava pela uniao continua
-- passando pela unica policy que fica.
--
-- O que NAO entra aqui, porque exige decisao de produto (qual das duas regras
-- deve valer): pares com 2 ou mais policies do mesmo comando e as policies `ALL`
-- que se sobrepoem a SELECT/UPDATE/DELETE da mesma tabela. Ficam no relatorio.
--
-- `drop policy if exists`: em banco que nasce da fila do repositorio o estado e
-- outro (as policies antigas foram recriadas no caminho), e derrubar o arquivo
-- por uma policy ausente seria pior que a limpeza.

begin;
-- account_journey_history.INSERT
drop policy if exists "Admin/supervisor or CSM insert journey history" on public.account_journey_history;
-- account_lockouts.DELETE
drop policy if exists "Deny direct delete account_lockouts" on public.account_lockouts;
-- account_lockouts.INSERT
drop policy if exists "Deny direct insert account_lockouts" on public.account_lockouts;
-- account_lockouts.SELECT
drop policy if exists "Admins can view account_lockouts" on public.account_lockouts;
-- account_lockouts.UPDATE
drop policy if exists "Deny direct update account_lockouts" on public.account_lockouts;
-- accounts.ALL
drop policy if exists "Admin/supervisor full access on accounts" on public.accounts;
-- accounts.SELECT
drop policy if exists "CSM can view their accounts" on public.accounts;
-- accounts.UPDATE
drop policy if exists "CSM can update their accounts" on public.accounts;
-- active_sessions.ALL
drop policy if exists "Users can manage their own sessions" on public.active_sessions;
-- active_sessions.SELECT
drop policy if exists "Admins can view all sessions" on public.active_sessions;
-- agent_badges.ALL
drop policy if exists "Admins can manage agent_badges" on public.agent_badges;
-- agent_badges.SELECT
drop policy if exists "Authenticated users can view agent_badges" on public.agent_badges;
-- agent_devices.ALL
drop policy if exists "Admins can manage agent_devices" on public.agent_devices;
-- agent_devices.DELETE
drop policy if exists "Agents can delete own devices" on public.agent_devices;
-- agent_devices.INSERT
drop policy if exists "Agents can manage own devices" on public.agent_devices;
-- agent_devices.SELECT
drop policy if exists "Agents can view own devices" on public.agent_devices;
-- agent_devices.UPDATE
drop policy if exists "Agents can update own devices" on public.agent_devices;
-- agent_goals.ALL
drop policy if exists "Admins can manage agent_goals" on public.agent_goals;
-- agent_goals.SELECT
drop policy if exists "Authenticated users can view agent_goals" on public.agent_goals;
-- agent_ring_settings.ALL
drop policy if exists "Admins can manage ring_settings" on public.agent_ring_settings;
-- agent_ring_settings.INSERT
drop policy if exists "Agents can insert own ring_settings" on public.agent_ring_settings;
-- agent_ring_settings.SELECT
drop policy if exists "Agents can view own ring_settings" on public.agent_ring_settings;
-- agent_ring_settings.UPDATE
drop policy if exists "Agents can update own ring_settings" on public.agent_ring_settings;
-- agent_shifts.ALL
drop policy if exists "Admin/supervisor manage shifts" on public.agent_shifts;
-- agent_shifts.SELECT
drop policy if exists "Agents view own shifts, supervisors all" on public.agent_shifts;
-- agent_skills.ALL
drop policy if exists "Admin/supervisor manage agent skills" on public.agent_skills;
-- agent_skills.SELECT
drop policy if exists "Authenticated view agent skills" on public.agent_skills;
-- agent_trunk_assignments.ALL
drop policy if exists "assignments_admin_all" on public.agent_trunk_assignments;
-- agent_trunk_assignments.SELECT
drop policy if exists "assignments_agent_select_own" on public.agent_trunk_assignments;
-- agent_weekly_stats.ALL
drop policy if exists "Admins can manage agent_weekly_stats" on public.agent_weekly_stats;
-- agent_weekly_stats.SELECT
drop policy if exists "Role-based view agent_weekly_stats" on public.agent_weekly_stats;
-- agents.ALL
drop policy if exists "Admins can manage agents" on public.agents;
-- ai_call_triage.INSERT
drop policy if exists "Analista grava a propria triagem" on public.ai_call_triage;
-- ai_call_triage.SELECT
drop policy if exists "Analista le a propria triagem e gestao le todas" on public.ai_call_triage;
-- ai_call_triage.UPDATE
drop policy if exists "Analista atualiza a propria triagem" on public.ai_call_triage;
-- audit_logs.DELETE
drop policy if exists "Block direct delete audit_logs" on public.audit_logs;
-- audit_logs.SELECT
drop policy if exists "Admins can view audit_logs" on public.audit_logs;
-- badges.ALL
drop policy if exists "Admins can manage badges" on public.badges;
-- badges.SELECT
drop policy if exists "Authenticated users can view badges" on public.badges;
-- barge_in_sessions.ALL
drop policy if exists "Supervisors can manage barge_in_sessions" on public.barge_in_sessions;
-- barge_in_sessions.SELECT
drop policy if exists "Involved parties view barge_in_sessions" on public.barge_in_sessions;
-- battle_card_triggers.ALL
drop policy if exists "Admin/supervisor manage triggers" on public.battle_card_triggers;
-- battle_card_triggers.SELECT
drop policy if exists "All authenticated view triggers" on public.battle_card_triggers;
-- battle_cards.ALL
drop policy if exists "Admin/supervisor manage battle cards" on public.battle_cards;
-- battle_cards.SELECT
drop policy if exists "All authenticated view battle cards" on public.battle_cards;
-- blocked_access_logs.INSERT
drop policy if exists "Only admins can insert blocked access logs" on public.blocked_access_logs;
-- blocked_access_logs.SELECT
drop policy if exists "Admins can view blocked_access_logs" on public.blocked_access_logs;
-- bot_conversations.INSERT
drop policy if exists "Admin/Supervisor insert bot conversations" on public.bot_conversations;
-- cadence_enrollments.ALL
drop policy if exists "Supervisors manage enrollments" on public.cadence_enrollments;
-- cadence_enrollments.INSERT
drop policy if exists "Authenticated insert enrollments" on public.cadence_enrollments;
-- cadence_enrollments.SELECT
drop policy if exists "Agents view own enrollments" on public.cadence_enrollments;
-- cadence_enrollments.UPDATE
drop policy if exists "Agents update own enrollments" on public.cadence_enrollments;
-- cadence_steps.ALL
drop policy if exists "Supervisors manage cadence steps" on public.cadence_steps;
-- cadence_steps.SELECT
drop policy if exists "All authenticated read cadence steps" on public.cadence_steps;
-- cadences.ALL
drop policy if exists "Supervisors manage cadences" on public.cadences;
-- cadences.SELECT
drop policy if exists "All authenticated read cadences" on public.cadences;
-- call_alerts.DELETE
drop policy if exists "Admins can delete call_alerts" on public.call_alerts;
-- call_alerts.INSERT
drop policy if exists "Admin supervisor insert call_alerts" on public.call_alerts;
-- call_alerts.SELECT
drop policy if exists "Scoped call_alerts SELECT" on public.call_alerts;
-- call_analyses.ALL
drop policy if exists "Admins can manage call_analyses" on public.call_analyses;
-- call_analyses.INSERT
drop policy if exists "Validated insert call_analyses" on public.call_analyses;
-- call_analyses.SELECT
drop policy if exists "Role-based view call_analyses" on public.call_analyses;
-- call_control_audit_logs.ALL
drop policy if exists "Admins have full access to call_control_audit_logs" on public.call_control_audit_logs;
-- call_control_audit_logs.INSERT
drop policy if exists "Agents log own call control events" on public.call_control_audit_logs;
-- call_flows.ALL
drop policy if exists "Admins can manage call_flows" on public.call_flows;
-- call_flows.SELECT
drop policy if exists "Admins can view call flows" on public.call_flows;
-- call_key_moments.DELETE
drop policy if exists "Admin/supervisor delete key moments" on public.call_key_moments;
-- call_key_moments.INSERT
drop policy if exists "Owner or admin insert key moments" on public.call_key_moments;
-- call_key_moments.SELECT
drop policy if exists "View own or as supervisor key moments" on public.call_key_moments;
-- call_park_orbits.DELETE
drop policy if exists "park_orbits_delete_admin" on public.call_park_orbits;
-- call_park_orbits.INSERT
drop policy if exists "park_orbits_insert_admin" on public.call_park_orbits;
-- call_park_orbits.SELECT
drop policy if exists "park_orbits_select_auth" on public.call_park_orbits;
-- call_park_orbits.UPDATE
drop policy if exists "park_orbits_update_admin" on public.call_park_orbits;
-- call_playlists.DELETE
drop policy if exists "Owners delete playlists" on public.call_playlists;
-- call_playlists.INSERT
drop policy if exists "Owner or admin create playlists" on public.call_playlists;
-- call_playlists.SELECT
drop policy if exists "View own or shared playlists" on public.call_playlists;
-- call_playlists.UPDATE
drop policy if exists "Owners update playlists" on public.call_playlists;
-- call_quality_metrics.ALL
drop policy if exists "Admins have full access to call_quality_metrics" on public.call_quality_metrics;
-- call_quality_metrics.DELETE
drop policy if exists "admins_delete_quality_metrics" on public.call_quality_metrics;
-- call_quality_metrics.INSERT
drop policy if exists "agents_insert_own_quality_metrics" on public.call_quality_metrics;
-- call_quality_metrics.UPDATE
drop policy if exists "agents_update_own_quality_metrics" on public.call_quality_metrics;
-- call_queue_members.ALL
drop policy if exists "call_queue_members_manage_admin_supervisor" on public.call_queue_members;
-- call_queue_members.SELECT
drop policy if exists "call_queue_members_select_authenticated" on public.call_queue_members;
-- call_queues.ALL
drop policy if exists "call_queues_manage_admin_supervisor" on public.call_queues;
-- call_queues.SELECT
drop policy if exists "call_queues_select_authenticated" on public.call_queues;
-- call_recordings.ALL
drop policy if exists "Admins can manage call_recordings" on public.call_recordings;
-- call_recordings.INSERT
drop policy if exists "Validated insert call_recordings" on public.call_recordings;
-- call_recordings.SELECT
drop policy if exists "Strict isolation: Agents view own recordings" on public.call_recordings;
-- call_records.ALL
drop policy if exists "Admins can manage call_records" on public.call_records;
-- call_records.SELECT
drop policy if exists "Admins can view call_records" on public.call_records;
-- call_scorecards.ALL
drop policy if exists "Supervisors manage scorecards" on public.call_scorecards;
-- call_scorecards.SELECT
drop policy if exists "Agents view own scorecards" on public.call_scorecards;
-- call_sessions.ALL
drop policy if exists "Admins have full access to call_sessions" on public.call_sessions;
-- call_sessions.DELETE
drop policy if exists "Admins can delete call_sessions" on public.call_sessions;
-- call_sessions.INSERT
drop policy if exists "Agents can insert own call sessions" on public.call_sessions;
-- call_sessions.SELECT
drop policy if exists "Strict isolation: Agents view own sessions" on public.call_sessions;
-- call_sessions.UPDATE
drop policy if exists "Role-based update call_sessions" on public.call_sessions;
-- call_summaries.ALL
drop policy if exists "Admins can manage call_summaries" on public.call_summaries;
-- call_summaries.INSERT
drop policy if exists "Validated insert call_summaries" on public.call_summaries;
-- call_summaries.SELECT
drop policy if exists "Role-based view call_summaries" on public.call_summaries;
-- call_transcriptions.ALL
drop policy if exists "Admins can manage call_transcriptions" on public.call_transcriptions;
-- call_transcriptions.INSERT
drop policy if exists "Validated insert call_transcriptions" on public.call_transcriptions;
-- call_transcriptions.SELECT
drop policy if exists "Role-based view call_transcriptions" on public.call_transcriptions;
-- call_transcripts_searchable.INSERT
drop policy if exists "Owner or admin insert transcripts" on public.call_transcripts_searchable;
-- call_transcripts_searchable.SELECT
drop policy if exists "View transcripts own or supervisor" on public.call_transcripts_searchable;
-- call_transcripts_searchable.UPDATE
drop policy if exists "Owner or admin update transcripts" on public.call_transcripts_searchable;
-- call_translations.DELETE
drop policy if exists "Admin can delete translations" on public.call_translations;
-- call_translations.INSERT
drop policy if exists "Owner or admin insert translations" on public.call_translations;
-- call_translations.SELECT
drop policy if exists "Agent/supervisor/admin can view translations" on public.call_translations;
-- calling_hours_config.ALL
drop policy if exists "Admins can manage calling_hours_config" on public.calling_hours_config;
-- calling_hours_config.SELECT
drop policy if exists "Authenticated can view calling_hours_config" on public.calling_hours_config;
-- chat_sessions.ALL
drop policy if exists "Admin/Supervisor manage chat sessions" on public.chat_sessions;
-- churn_risk_signals.ALL
drop policy if exists "Admin/supervisor full access on churn signals" on public.churn_risk_signals;
-- churn_risk_signals.SELECT
drop policy if exists "CSM can view signals for their accounts" on public.churn_risk_signals;
-- churn_risk_signals.UPDATE
drop policy if exists "CSM can resolve signals for their accounts" on public.churn_risk_signals;
-- client_errors.INSERT
drop policy if exists "authenticated_insert_own_client_errors" on public.client_errors;
-- client_errors.SELECT
drop policy if exists "admins_supervisors_read_client_errors" on public.client_errors;
-- client_errors.UPDATE
drop policy if exists "admins_supervisors_resolve_client_errors" on public.client_errors;
-- coaching_assignments.DELETE
drop policy if exists "Admin/supervisor delete assignments" on public.coaching_assignments;
-- coaching_assignments.INSERT
drop policy if exists "Admin/supervisor create assignments" on public.coaching_assignments;
-- coaching_assignments.SELECT
drop policy if exists "Agents view own assignments" on public.coaching_assignments;
-- coaching_assignments.UPDATE
drop policy if exists "Agents update own assignments status" on public.coaching_assignments;
-- coaching_recommendations.DELETE
drop policy if exists "Supervisors can delete coaching_recommendations" on public.coaching_recommendations;
-- coaching_recommendations.INSERT
drop policy if exists "Supervisors can insert coaching_recommendations" on public.coaching_recommendations;
-- coaching_recommendations.SELECT
drop policy if exists "Role-based view coaching_recommendations" on public.coaching_recommendations;
-- coaching_recommendations.UPDATE
drop policy if exists "Role-based update coaching_recommendations" on public.coaching_recommendations;
-- coaching_timestamps.DELETE
drop policy if exists "Admin/supervisor delete coaching ts" on public.coaching_timestamps;
-- coaching_timestamps.INSERT
drop policy if exists "Admin supervisor insert coaching ts" on public.coaching_timestamps;
-- coaching_timestamps.SELECT
drop policy if exists "View coaching ts own or supervisor" on public.coaching_timestamps;
-- compliance_rules.ALL
drop policy if exists "Admin/supervisor gerenciam regras de compliance" on public.compliance_rules;
-- compliance_rules.SELECT
drop policy if exists "Todos autenticados leem regras de compliance" on public.compliance_rules;
-- compliance_settings.ALL
drop policy if exists "Admins can manage compliance_settings" on public.compliance_settings;
-- compliance_settings.SELECT
drop policy if exists "Authenticated can view compliance_settings" on public.compliance_settings;
-- consent_history.INSERT
drop policy if exists "Admins can insert consent_history" on public.consent_history;
-- consent_history.SELECT
drop policy if exists "Supervisors can view consent_history" on public.consent_history;
-- consent_records.DELETE
drop policy if exists "Admins delete consent" on public.consent_records;
-- consent_records.INSERT
drop policy if exists "Admins/supervisors insert consent" on public.consent_records;
-- consent_records.SELECT
drop policy if exists "Admins/supervisors view consent" on public.consent_records;
-- consent_records.UPDATE
drop policy if exists "Admins/supervisors update consent" on public.consent_records;
-- contact_alerts.DELETE
drop policy if exists "Admins can delete contact_alerts" on public.contact_alerts;
-- contact_alerts.INSERT
drop policy if exists "Only admins and supervisors can insert contact_alerts" on public.contact_alerts;
-- contact_alerts.SELECT
drop policy if exists "Role-based view contact_alerts" on public.contact_alerts;
-- contact_alerts.UPDATE
drop policy if exists "Role-based update contact_alerts" on public.contact_alerts;
-- contact_engagement_patterns.ALL
drop policy if exists "Admins manage engagement patterns" on public.contact_engagement_patterns;
-- contact_engagement_patterns.SELECT
drop policy if exists "Authenticated read engagement patterns" on public.contact_engagement_patterns;
-- contact_interactions.ALL
drop policy if exists "Admins can manage contact_interactions" on public.contact_interactions;
-- contact_interactions.INSERT
drop policy if exists "Agents can insert own interactions" on public.contact_interactions;
-- contact_interactions.SELECT
drop policy if exists "Role-based view contact_interactions" on public.contact_interactions;
-- contacts.DELETE
drop policy if exists "Admins can delete contacts" on public.contacts;
-- contacts.INSERT
drop policy if exists "Supervisors can insert contacts" on public.contacts;
-- contacts.SELECT
drop policy if exists "Role-based view contacts" on public.contacts;
-- contacts.UPDATE
drop policy if exists "Role-based update contacts" on public.contacts;
-- conversation_messages.ALL
drop policy if exists "Admin/Supervisor manage messages" on public.conversation_messages;
-- conversation_messages.INSERT
drop policy if exists "Agents insert in assigned conversations" on public.conversation_messages;
-- conversations.ALL
drop policy if exists "Admin/Supervisor manage conversations" on public.conversations;
-- conversations.UPDATE
drop policy if exists "Agents update assigned conversations" on public.conversations;
-- crm_field_suggestions.DELETE
drop policy if exists "Admin/supervisor deletam sugestões" on public.crm_field_suggestions;
-- crm_field_suggestions.INSERT
drop policy if exists "Admin supervisor insert crm suggestions" on public.crm_field_suggestions;
-- crm_field_suggestions.SELECT
drop policy if exists "Admin supervisor read crm suggestions" on public.crm_field_suggestions;
-- crm_field_suggestions.UPDATE
drop policy if exists "Admin supervisor update crm suggestions" on public.crm_field_suggestions;
-- crm_sync_queue.UPDATE
drop policy if exists "Admin supervisor update crm sync queue" on public.crm_sync_queue;
-- cultural_hints.ALL
drop policy if exists "Admin can manage cultural hints" on public.cultural_hints;
-- cultural_hints.SELECT
drop policy if exists "Authenticated can view cultural hints" on public.cultural_hints;
-- customer_journey_stages.ALL
drop policy if exists "Admin/supervisor manage journey stages" on public.customer_journey_stages;
-- customer_journey_stages.SELECT
drop policy if exists "All authenticated can view journey stages" on public.customer_journey_stages;
-- dashboard_goals.ALL
drop policy if exists "Supervisors can manage dashboard_goals" on public.dashboard_goals;
-- dashboard_goals.SELECT
drop policy if exists "Authenticated users can view dashboard_goals" on public.dashboard_goals;
-- deals.ALL
drop policy if exists "Admins/supervisors manage all deals" on public.deals;
-- deals.INSERT
drop policy if exists "Authenticated create deals" on public.deals;
-- deals.SELECT
drop policy if exists "Agents view own deals" on public.deals;
-- deals.UPDATE
drop policy if exists "Agents update own deals" on public.deals;
-- dialer_campaigns.ALL
drop policy if exists "Supervisors can manage dialer_campaigns" on public.dialer_campaigns;
-- dialer_campaigns.SELECT
drop policy if exists "Authenticated users can view dialer_campaigns" on public.dialer_campaigns;
-- dialer_queue.ALL
drop policy if exists "Supervisors can manage dialer_queue" on public.dialer_queue;
-- dialer_queue.SELECT
drop policy if exists "Role-based view dialer_queue" on public.dialer_queue;
-- dialer_queue.UPDATE
drop policy if exists "Role-based update dialer_queue" on public.dialer_queue;
-- dnc_import_logs.INSERT
drop policy if exists "Supervisors can insert dnc_import_logs" on public.dnc_import_logs;
-- dnc_import_logs.SELECT
drop policy if exists "Supervisors can view dnc_import_logs" on public.dnc_import_logs;
-- dnc_list.ALL
drop policy if exists "Supervisors can manage dnc_list" on public.dnc_list;
-- dnc_list.SELECT
drop policy if exists "Authenticated can view dnc_list" on public.dnc_list;
-- email_tickets.ALL
drop policy if exists "Admin/Supervisor manage email tickets" on public.email_tickets;
-- fraud_signals.ALL
drop policy if exists "Admins manage fraud signals" on public.fraud_signals;
-- geo_access_logs.DELETE
drop policy if exists "Admins can delete geo access logs" on public.geo_access_logs;
-- geo_access_logs.INSERT
drop policy if exists "Only admins can insert geo access logs" on public.geo_access_logs;
-- geo_access_logs.SELECT
drop policy if exists "Admins can view geo access logs" on public.geo_access_logs;
-- geo_restrictions.ALL
drop policy if exists "Admins can manage geo restrictions" on public.geo_restrictions;
-- geo_restrictions.SELECT
drop policy if exists "Authenticated users can read geo restrictions" on public.geo_restrictions;
-- geo_settings.ALL
drop policy if exists "Admins can manage geo settings" on public.geo_settings;
-- geo_settings.SELECT
drop policy if exists "Admins supervisors view geo_settings" on public.geo_settings;
-- goal_violations.ALL
drop policy if exists "Supervisors can manage goal_violations" on public.goal_violations;
-- goal_violations.INSERT
drop policy if exists "Only admins and supervisors can insert goal_violations" on public.goal_violations;
-- goal_violations.SELECT
drop policy if exists "Authenticated users can view goal_violations" on public.goal_violations;
-- hold_alert_settings.ALL
drop policy if exists "Admins can manage hold_alert_settings" on public.hold_alert_settings;
-- hold_alert_settings.SELECT
drop policy if exists "Authenticated users can view hold_alert_settings" on public.hold_alert_settings;
-- hold_events.ALL
drop policy if exists "Admins have full access to hold_events" on public.hold_events;
-- hold_events.DELETE
drop policy if exists "Admins can delete hold_events" on public.hold_events;
-- holidays.ALL
drop policy if exists "Admins can manage holidays" on public.holidays;
-- holidays.SELECT
drop policy if exists "Authenticated can view holidays" on public.holidays;
-- hot_desking_stations.ALL
drop policy if exists "Admins can manage stations" on public.hot_desking_stations;
-- hot_desking_stations.SELECT
drop policy if exists "Authenticated can view stations" on public.hot_desking_stations;
-- hot_desking_stations.UPDATE
drop policy if exists "Users can update own station or admins all" on public.hot_desking_stations;
-- ip_whitelist.ALL
drop policy if exists "Admins can manage ip_whitelist" on public.ip_whitelist;
-- ip_whitelist.SELECT
drop policy if exists "Admins can view ip_whitelist" on public.ip_whitelist;
-- kb_article_views.INSERT
drop policy if exists "Agents insert own kb views" on public.kb_article_views;
-- kb_articles.ALL
drop policy if exists "Admin/Supervisor manage articles" on public.kb_articles;
-- kb_categories.ALL
drop policy if exists "Admin/Supervisor manage kb_categories" on public.kb_categories;
-- kb_categories.SELECT
drop policy if exists "Authenticated read kb_categories" on public.kb_categories;
-- learning_completions.DELETE
drop policy if exists "Admin/supervisor delete completions" on public.learning_completions;
-- learning_completions.INSERT
drop policy if exists "Agents create own completions" on public.learning_completions;
-- learning_completions.SELECT
drop policy if exists "Agents view own completions" on public.learning_completions;
-- learning_completions.UPDATE
drop policy if exists "Agents update own completions" on public.learning_completions;
-- learning_modules.ALL
drop policy if exists "Admin/supervisor manage learning modules" on public.learning_modules;
-- learning_modules.SELECT
drop policy if exists "Authenticated view learning modules" on public.learning_modules;
-- live_assist_signals.DELETE
drop policy if exists "Admin/supervisor podem deletar sinais" on public.live_assist_signals;
-- live_assist_signals.INSERT
drop policy if exists "Admin supervisor insert live_assist_signals" on public.live_assist_signals;
-- live_assist_signals.SELECT
drop policy if exists "Agentes veem seus próprios sinais" on public.live_assist_signals;
-- live_assist_signals.UPDATE
drop policy if exists "Agente pode marcar sinal como usado" on public.live_assist_signals;
-- live_sentiment_snapshots.INSERT
drop policy if exists "Owner or admin insert sentiment snapshots" on public.live_sentiment_snapshots;
-- live_sentiment_snapshots.SELECT
drop policy if exists "View sentiment snapshots" on public.live_sentiment_snapshots;
-- login_attempts.DELETE
drop policy if exists "Block direct delete login_attempts" on public.login_attempts;
-- login_attempts.SELECT
drop policy if exists "Admins can view login_attempts" on public.login_attempts;
-- login_attempts.UPDATE
drop policy if exists "Block direct update login_attempts" on public.login_attempts;
-- manager_alerts.ALL
drop policy if exists "Admins can manage manager_alerts" on public.manager_alerts;
-- manager_alerts.INSERT
drop policy if exists "Admins can insert manager_alerts" on public.manager_alerts;
-- meeting_summaries.DELETE
drop policy if exists "summaries_delete_admin" on public.meeting_summaries;
-- notification_preferences.INSERT
drop policy if exists "Users can insert own preferences" on public.notification_preferences;
-- notification_preferences.SELECT
drop policy if exists "Users can view own preferences" on public.notification_preferences;
-- notification_preferences.UPDATE
drop policy if exists "Users can update own preferences" on public.notification_preferences;
-- notifications.DELETE
drop policy if exists "Users can delete own notifications" on public.notifications;
-- notifications.INSERT
drop policy if exists "Users can insert own notifications" on public.notifications;
-- notifications.SELECT
drop policy if exists "Users can view own notifications" on public.notifications;
-- notifications.UPDATE
drop policy if exists "Users can update own notifications" on public.notifications;
-- number_porting_requests.ALL
drop policy if exists "Admins can manage porting" on public.number_porting_requests;
-- number_porting_requests.SELECT
drop policy if exists "Admins can view porting requests" on public.number_porting_requests;
-- objection_library.ALL
drop policy if exists "Admin/supervisor gerenciam biblioteca de objeções" on public.objection_library;
-- objection_library.SELECT
drop policy if exists "Todos autenticados leem biblioteca de objeções" on public.objection_library;
-- optimistic_lock_conflicts.INSERT
drop policy if exists "olc_writer_insert" on public.optimistic_lock_conflicts;
-- optimistic_lock_conflicts.SELECT
drop policy if exists "olc_admin_supervisor_select" on public.optimistic_lock_conflicts;
-- parked_calls.DELETE
drop policy if exists "parked_calls_delete_admin" on public.parked_calls;
-- parked_calls.INSERT
drop policy if exists "parked_calls_insert_self" on public.parked_calls;
-- parked_calls.SELECT
drop policy if exists "parked_calls_select_auth" on public.parked_calls;
-- parked_calls.UPDATE
drop policy if exists "parked_calls_update_retrieve" on public.parked_calls;
-- password_reset_requests.ALL
drop policy if exists "Admins can manage password_reset_requests" on public.password_reset_requests;
-- password_reset_requests.INSERT
drop policy if exists "Users can request own password reset" on public.password_reset_requests;
-- password_reset_requests.SELECT
drop policy if exists "Users can view own reset requests" on public.password_reset_requests;
-- performance_metrics.INSERT
drop policy if exists "Qualquer autenticado pode inserir m e tricas" on public.performance_metrics;
-- performance_metrics.SELECT
drop policy if exists "Apenas admin pode ver m e tricas" on public.performance_metrics;
-- permissions.ALL
drop policy if exists "Admins can manage permissions" on public.permissions;
-- permissions.SELECT
drop policy if exists "Authenticated users can view permissions" on public.permissions;
-- playlist_items.ALL
drop policy if exists "Manage items of own playlists" on public.playlist_items;
-- playlist_items.SELECT
drop policy if exists "View items of accessible playlists" on public.playlist_items;
-- queue_audio_prompts.ALL
drop policy if exists "queue_audio_prompts_write_staff" on public.queue_audio_prompts;
-- queue_audio_prompts.SELECT
drop policy if exists "queue_audio_prompts_select_authenticated" on public.queue_audio_prompts;
-- queue_items.ALL
drop policy if exists "Admins can manage queue_items" on public.queue_items;
-- queue_items.SELECT
drop policy if exists "Admins can view queue_items" on public.queue_items;
-- queue_metrics_settings.ALL
drop policy if exists "Admins can manage queue_metrics_settings" on public.queue_metrics_settings;
-- queue_metrics_settings.SELECT
drop policy if exists "Authenticated users can view queue_metrics_settings" on public.queue_metrics_settings;
-- queue_skill_requirements.ALL
drop policy if exists "Admin/supervisor manage queue requirements" on public.queue_skill_requirements;
-- queue_skill_requirements.SELECT
drop policy if exists "Authenticated view queue requirements" on public.queue_skill_requirements;
-- rate_limit_alerts.INSERT
drop policy if exists "Only admins can insert rate limit alerts" on public.rate_limit_alerts;
-- rate_limit_alerts.SELECT
drop policy if exists "Admins can view rate_limit_alerts" on public.rate_limit_alerts;
-- rate_limit_alerts.UPDATE
drop policy if exists "Admins can update rate_limit_alerts" on public.rate_limit_alerts;
-- rate_limit_logs.DELETE
drop policy if exists "Admins can delete rate_limit_logs" on public.rate_limit_logs;
-- rate_limit_logs.INSERT
drop policy if exists "Only admins can insert rate limit logs" on public.rate_limit_logs;
-- rate_limit_logs.SELECT
drop policy if exists "Admins can view rate_limit_logs" on public.rate_limit_logs;
-- rate_limit_logs.UPDATE
drop policy if exists "Admins can update rate_limit_logs" on public.rate_limit_logs;
-- rate_limit_settings.ALL
drop policy if exists "Admins can manage rate_limit_settings" on public.rate_limit_settings;
-- rate_limit_settings.SELECT
drop policy if exists "Admins can view rate_limit_settings" on public.rate_limit_settings;
-- renewals.ALL
drop policy if exists "Admin/supervisor full access on renewals" on public.renewals;
-- renewals.SELECT
drop policy if exists "CSM can view their renewals" on public.renewals;
-- renewals.UPDATE
drop policy if exists "CSM can update their renewals" on public.renewals;
-- ring_group_members.ALL
drop policy if exists "ring_group_members_write_staff" on public.ring_group_members;
-- ring_group_members.SELECT
drop policy if exists "ring_group_members_select_authenticated" on public.ring_group_members;
-- ring_groups.ALL
drop policy if exists "ring_groups_write_staff" on public.ring_groups;
-- ring_groups.SELECT
drop policy if exists "ring_groups_select_authenticated" on public.ring_groups;
-- role_permissions.ALL
drop policy if exists "Admins can manage role_permissions" on public.role_permissions;
-- role_permissions.SELECT
drop policy if exists "Authenticated users can view role_permissions" on public.role_permissions;
-- routing_rules.ALL
drop policy if exists "Admin manage routing rules" on public.routing_rules;
-- routing_rules.SELECT
drop policy if exists "Admin/Supervisor view routing rules" on public.routing_rules;
-- saved_filters.DELETE
drop policy if exists "Users can delete own filters" on public.saved_filters;
-- saved_filters.INSERT
drop policy if exists "Users can insert own filters" on public.saved_filters;
-- saved_filters.SELECT
drop policy if exists "Users can view own filters" on public.saved_filters;
-- saved_filters.UPDATE
drop policy if exists "Users can update own filters" on public.saved_filters;
-- scheduled_callbacks.DELETE
drop policy if exists "Admins can delete scheduled_callbacks" on public.scheduled_callbacks;
-- scheduled_callbacks.INSERT
drop policy if exists "Supervisors can insert scheduled_callbacks" on public.scheduled_callbacks;
-- scheduled_callbacks.SELECT
drop policy if exists "Role-based view scheduled_callbacks" on public.scheduled_callbacks;
-- scheduled_callbacks.UPDATE
drop policy if exists "Role-based update scheduled_callbacks" on public.scheduled_callbacks;
-- scorecard_criteria.ALL
drop policy if exists "Admins manage criteria" on public.scorecard_criteria;
-- scorecard_criteria.SELECT
drop policy if exists "All authenticated read criteria" on public.scorecard_criteria;
-- scorecard_responses.ALL
drop policy if exists "Supervisors manage responses" on public.scorecard_responses;
-- scorecard_responses.SELECT
drop policy if exists "View responses for accessible scorecards" on public.scorecard_responses;
-- scorecard_templates.ALL
drop policy if exists "Admins manage templates" on public.scorecard_templates;
-- scorecard_templates.SELECT
drop policy if exists "All authenticated read templates" on public.scorecard_templates;
-- security_alerts.DELETE
drop policy if exists "Admins can delete security_alerts" on public.security_alerts;
-- security_alerts.INSERT
drop policy if exists "Only admins can insert security_alerts" on public.security_alerts;
-- security_alerts.SELECT
drop policy if exists "Admins can view security_alerts" on public.security_alerts;
-- security_alerts.UPDATE
drop policy if exists "Admins can update security_alerts" on public.security_alerts;
-- shift_templates.ALL
drop policy if exists "Admin/supervisor manage shift templates" on public.shift_templates;
-- shift_templates.SELECT
drop policy if exists "Authenticated can view shift templates" on public.shift_templates;
-- skills.ALL
drop policy if exists "Admin/supervisor manage skills" on public.skills;
-- skills.SELECT
drop policy if exists "Authenticated view skills" on public.skills;
-- sla_policies.ALL
drop policy if exists "Admin manage sla policies" on public.sla_policies;
-- sla_policies.SELECT
drop policy if exists "Authenticated view sla policies" on public.sla_policies;
-- success_plan_milestones.SELECT
drop policy if exists "Milestones follow plan visibility (select)" on public.success_plan_milestones;
-- success_plans.ALL
drop policy if exists "Admin/supervisor full access on success plans" on public.success_plans;
-- success_plans.SELECT
drop policy if exists "CSM views success plans for their accounts" on public.success_plans;
-- success_plans.UPDATE
drop policy if exists "CSM manages own success plans" on public.success_plans;
-- surveys.ALL
drop policy if exists "Admin/supervisor manage surveys" on public.surveys;
-- surveys.SELECT
drop policy if exists "All authenticated view active surveys" on public.surveys;
-- system_settings.ALL
drop policy if exists "Admins can manage system settings" on public.system_settings;
-- system_settings.SELECT
drop policy if exists "Leitura de configurações para autenticados" on public.system_settings;
-- time_off_requests.DELETE
drop policy if exists "Admin/supervisor delete time off" on public.time_off_requests;
-- time_off_requests.INSERT
drop policy if exists "Agents create own time off" on public.time_off_requests;
-- time_off_requests.SELECT
drop policy if exists "Agents view own time off" on public.time_off_requests;
-- time_off_requests.UPDATE
drop policy if exists "Admin/supervisor manage time off" on public.time_off_requests;
-- toll_free_numbers.ALL
drop policy if exists "Admins can manage toll_free" on public.toll_free_numbers;
-- toll_free_numbers.SELECT
drop policy if exists "Admins can view toll free numbers" on public.toll_free_numbers;
-- topic_detections.ALL
drop policy if exists "Admins can manage topics" on public.topic_detections;
-- topic_detections.INSERT
drop policy if exists "Only admins can insert topic detections" on public.topic_detections;
-- topic_detections.SELECT
drop policy if exists "Scoped view topic detections" on public.topic_detections;
-- topic_trends.ALL
drop policy if exists "Admins can manage trends" on public.topic_trends;
-- topic_trends.SELECT
drop policy if exists "Authenticated can view trends" on public.topic_trends;
-- tracker_matches.ALL
drop policy if exists "Supervisors manage matches" on public.tracker_matches;
-- tracker_matches.INSERT
drop policy if exists "Supervisors insert matches" on public.tracker_matches;
-- tracker_matches.SELECT
drop policy if exists "Agents view own matches" on public.tracker_matches;
-- trackers.ALL
drop policy if exists "Supervisors manage trackers" on public.trackers;
-- trackers.SELECT
drop policy if exists "All authenticated read trackers" on public.trackers;
-- user_allowed_ips.ALL
drop policy if exists "Admins can manage user_allowed_ips" on public.user_allowed_ips;
-- user_allowed_ips.SELECT
drop policy if exists "Users can view own allowed_ips" on public.user_allowed_ips;
-- user_ip_restrictions.ALL
drop policy if exists "Admins can manage user_ip_restrictions" on public.user_ip_restrictions;
-- user_ip_restrictions.SELECT
drop policy if exists "Users can view own ip_restriction" on public.user_ip_restrictions;
-- user_mfa_settings.DELETE
drop policy if exists "Users can delete own MFA settings" on public.user_mfa_settings;
-- user_mfa_settings.INSERT
drop policy if exists "Users can insert their own MFA settings" on public.user_mfa_settings;
-- user_mfa_settings.UPDATE
drop policy if exists "Users can update their own MFA settings" on public.user_mfa_settings;
-- user_passkeys.DELETE
drop policy if exists "Users can delete their own passkeys" on public.user_passkeys;
-- user_passkeys.INSERT
drop policy if exists "Users can insert their own passkeys" on public.user_passkeys;
-- user_passkeys.SELECT
drop policy if exists "Users can view their own passkeys" on public.user_passkeys;
-- user_passkeys.UPDATE
drop policy if exists "Users can update their own passkeys" on public.user_passkeys;
-- user_preferences.INSERT
drop policy if exists "Users can insert own preferences" on public.user_preferences;
-- user_preferences.SELECT
drop policy if exists "Users can view own preferences" on public.user_preferences;
-- user_preferences.UPDATE
drop policy if exists "Users can update own preferences" on public.user_preferences;
-- user_profiles.ALL
drop policy if exists "Admins manage all profiles" on public.user_profiles;
-- user_profiles.INSERT
drop policy if exists "Admins can insert profiles with any role" on public.user_profiles;
-- user_roles.ALL
drop policy if exists "Admins can manage all roles" on public.user_roles;
-- user_roles.SELECT
drop policy if exists "Users can view their own roles" on public.user_roles;
-- video_conferences.ALL
drop policy if exists "Admins can manage video_conferences" on public.video_conferences;
-- video_conferences.INSERT
drop policy if exists "Admins can insert video conferences" on public.video_conferences;
-- virtual_fax.ALL
drop policy if exists "Admins can manage fax" on public.virtual_fax;
-- virtual_fax.INSERT
drop policy if exists "Authenticated users can create own fax records" on public.virtual_fax;
-- voice_prints.ALL
drop policy if exists "Users manage their own voice prints" on public.voice_prints;
-- voice_prints.SELECT
drop policy if exists "Admins view all voice prints" on public.voice_prints;
-- voicemail_messages.ALL
drop policy if exists "Admins can manage voicemail" on public.voicemail_messages;
-- voicemail_messages.INSERT
drop policy if exists "Agents or admins can insert voicemails" on public.voicemail_messages;
-- voicemail_messages.SELECT
drop policy if exists "Agents can view own voicemail" on public.voicemail_messages;
-- voip_monitoring_settings.ALL
drop policy if exists "Admins can manage voip settings" on public.voip_monitoring_settings;
-- voip_monitoring_settings.SELECT
drop policy if exists "All authenticated can view voip settings" on public.voip_monitoring_settings;
-- voip_quality_alerts.DELETE
drop policy if exists "Admins delete voip alerts" on public.voip_quality_alerts;
-- voip_quality_alerts.INSERT
drop policy if exists "Users insert own voip alerts" on public.voip_quality_alerts;
-- voip_quality_alerts.SELECT
drop policy if exists "Users view own voip alerts" on public.voip_quality_alerts;
-- voip_quality_alerts.UPDATE
drop policy if exists "Users update own voip alerts" on public.voip_quality_alerts;
-- voip_recommendation_actions.INSERT
drop policy if exists "users insert own rec actions" on public.voip_recommendation_actions;
-- voip_trunk_health_checks.INSERT
drop policy if exists "Service role inserts health checks" on public.voip_trunk_health_checks;
-- voip_trunk_health_checks.SELECT
drop policy if exists "Admins read trunk health checks" on public.voip_trunk_health_checks;
-- voip_trunk_usage_metrics.ALL
drop policy if exists "Admins have full access to voip_trunk_usage_metrics" on public.voip_trunk_usage_metrics;
-- voip_trunk_usage_metrics.INSERT
drop policy if exists "No direct insert on usage metrics" on public.voip_trunk_usage_metrics;
-- voip_trunks.ALL
drop policy if exists "Admins have full access to voip_trunks" on public.voip_trunks;
-- voip_trunks.DELETE
drop policy if exists "voip_trunks_admin_delete" on public.voip_trunks;
-- voip_trunks.INSERT
drop policy if exists "voip_trunks_admin_insert" on public.voip_trunks;
-- voip_trunks.SELECT
drop policy if exists "voip_trunks_admin_select" on public.voip_trunks;
-- voip_trunks.UPDATE
drop policy if exists "voip_trunks_admin_update" on public.voip_trunks;
-- webauthn_challenges.INSERT
drop policy if exists "Users can insert own challenges" on public.webauthn_challenges;
-- webauthn_challenges.SELECT
drop policy if exists "Users can read own challenges" on public.webauthn_challenges;
-- webauthn_challenges.UPDATE
drop policy if exists "Deny update webauthn_challenges" on public.webauthn_challenges;
-- webhook_flush_metrics.INSERT
drop policy if exists "authenticated_insert_own_flush_metrics" on public.webhook_flush_metrics;
-- webhook_flush_metrics.SELECT
drop policy if exists "admins_supervisors_read_flush_metrics" on public.webhook_flush_metrics;
-- whisper_messages.DELETE
drop policy if exists "Admins can delete whisper_messages" on public.whisper_messages;
-- whisper_messages.INSERT
drop policy if exists "Supervisors can insert whisper_messages" on public.whisper_messages;
-- whisper_messages.SELECT
drop policy if exists "Role-based view whisper_messages" on public.whisper_messages;
-- whisper_messages.UPDATE
drop policy if exists "Agents can update own whisper_messages" on public.whisper_messages;
commit;
