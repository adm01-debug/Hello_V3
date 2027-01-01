# Tabelas

Um arquivo por tabela em `tables/<schema>/<tabela>.md` (colunas, constraints, índices, RLS/policies, triggers, grants). Métricas de volume em `stats.md`.

| tabela | tipo | RLS | policies | colunas | realtime | comentário |
|---|---|---|---|---|---|---|
| [public.account_journey_history](tables/public/account_journey_history.md) | table | sim | 4 | 8 | não |  |
| [public.account_lockouts](tables/public/account_lockouts.md) | table | sim | 4 | 7 | não |  |
| [public.accounts](tables/public/accounts.md) | table | sim | 4 | 24 | não |  |
| [public.active_sessions](tables/public/active_sessions.md) | table | sim | 2 | 11 | não |  |
| [public.agendador_historico](tables/public/agendador_historico.md) | table | sim | 0 | 14 | não | Execucoes antigas do pg_cron. Uma linha por dia, rotina e resultado; as listas guardam cada execucao, na mesma ordem. |
| [public.agent_badges](tables/public/agent_badges.md) | table | sim | 5 | 6 | sim |  |
| [public.agent_devices](tables/public/agent_devices.md) | table | sim | 5 | 11 | não |  |
| [public.agent_goals](tables/public/agent_goals.md) | table | sim | 5 | 8 | não |  |
| [public.agent_ring_settings](tables/public/agent_ring_settings.md) | table | sim | 4 | 9 | não |  |
| [public.agent_shifts](tables/public/agent_shifts.md) | table | sim | 2 | 12 | não |  |
| [public.agent_skills](tables/public/agent_skills.md) | table | sim | 2 | 8 | não |  |
| [public.agent_status_history](tables/public/agent_status_history.md) | table | sim | 1 | 6 | não | Transicoes de agents.status (etapa 296). Fonte de compute-adherence para minutos reais em atendimento; escrita exclusiva do gatilho trg_agents_status_history. |
| [public.agent_trunk_assignments](tables/public/agent_trunk_assignments.md) | table | sim | 2 | 8 | não |  |
| [public.agent_weekly_stats](tables/public/agent_weekly_stats.md) | table | sim | 5 | 11 | não |  |
| [public.agents](tables/public/agents.md) | table | sim | 4 | 12 | sim |  |
| [public.ai_call_triage](tables/public/ai_call_triage.md) | table | sim | 4 | 10 | não | Etapa 164: triagem feita pelo analista sobre a analise de IA de uma transcricao (resolvida ou com retorno agendado). Uma linha por transcricao e analista. |
| [public.audit_logs](tables/public/audit_logs.md) | table | sim | 3 | 11 | sim |  |
| [public.badges](tables/public/badges.md) | table | sim | 2 | 10 | não |  |
| [public.barge_in_sessions](tables/public/barge_in_sessions.md) | table | sim | 3 | 9 | sim |  |
| [public.battle_card_triggers](tables/public/battle_card_triggers.md) | table | sim | 2 | 6 | não |  |
| [public.battle_cards](tables/public/battle_cards.md) | table | sim | 2 | 11 | não |  |
| [public.bitrix_departments](tables/public/bitrix_departments.md) | table | sim | 1 | 4 | não |  |
| [public.bitrix_users](tables/public/bitrix_users.md) | table | sim | 1 | 9 | não |  |
| [public.blocked_access_logs](tables/public/blocked_access_logs.md) | table | sim | 2 | 10 | sim |  |
| [public.bot_conversations](tables/public/bot_conversations.md) | table | sim | 4 | 12 | não |  |
| [public.cadence_enrollments](tables/public/cadence_enrollments.md) | table | sim | 5 | 14 | sim |  |
| [public.cadence_step_runs](tables/public/cadence_step_runs.md) | table | sim | 2 | 9 | não |  |
| [public.cadence_steps](tables/public/cadence_steps.md) | table | sim | 2 | 10 | sim |  |
| [public.cadences](tables/public/cadences.md) | table | sim | 2 | 8 | sim |  |
| [public.call_alerts](tables/public/call_alerts.md) | table | sim | 6 | 8 | sim |  |
| [public.call_analyses](tables/public/call_analyses.md) | table | sim | 4 | 10 | não |  |
| [public.call_control_audit_logs](tables/public/call_control_audit_logs.md) | table | sim | 6 | 6 | não |  |
| [public.call_flows](tables/public/call_flows.md) | table | sim | 2 | 9 | não |  |
| [public.call_key_moments](tables/public/call_key_moments.md) | table | sim | 4 | 9 | não |  |
| [public.call_park_orbits](tables/public/call_park_orbits.md) | table | sim | 4 | 13 | não |  |
| [public.call_playlists](tables/public/call_playlists.md) | table | sim | 4 | 11 | não |  |
| [public.call_quality_metrics](tables/public/call_quality_metrics.md) | table | sim | 7 | 17 | não |  |
| [public.call_queue_members](tables/public/call_queue_members.md) | table | sim | 2 | 7 | não |  |
| [public.call_queues](tables/public/call_queues.md) | table | sim | 2 | 25 | não |  |
| [public.call_recordings](tables/public/call_recordings.md) | table | sim | 2 | 12 | não |  |
| [public.call_records](tables/public/call_records.md) | table | sim | 3 | 15 | não |  |
| [public.call_scorecards](tables/public/call_scorecards.md) | table | sim | 3 | 13 | não |  |
| [public.call_sessions](tables/public/call_sessions.md) | table | sim | 10 | 25 | sim |  |
| [public.call_summaries](tables/public/call_summaries.md) | table | sim | 4 | 10 | não |  |
| [public.call_transcriptions](tables/public/call_transcriptions.md) | table | sim | 8 | 8 | não |  |
| [public.call_transcripts_searchable](tables/public/call_transcripts_searchable.md) | table | sim | 4 | 8 | não |  |
| [public.call_translations](tables/public/call_translations.md) | table | sim | 4 | 13 | não |  |
| [public.calling_hours_config](tables/public/calling_hours_config.md) | table | sim | 2 | 15 | não |  |
| [public.chat_sessions](tables/public/chat_sessions.md) | table | sim | 4 | 13 | não |  |
| [public.churn_risk_signals](tables/public/churn_risk_signals.md) | table | sim | 4 | 13 | não |  |
| [public.client_errors](tables/public/client_errors.md) | table | sim | 3 | 11 | não | Erros nao tratados do navegador (etapa 230 / A-097). Alimentada por src/lib/errorReporter.ts, lida em /admin/client-errors. |
| [public.coaching_assignments](tables/public/coaching_assignments.md) | table | sim | 5 | 17 | não |  |
| [public.coaching_recommendations](tables/public/coaching_recommendations.md) | table | sim | 4 | 12 | sim |  |
| [public.coaching_timestamps](tables/public/coaching_timestamps.md) | table | sim | 4 | 9 | não |  |
| [public.compliance_rules](tables/public/compliance_rules.md) | table | sim | 2 | 13 | não |  |
| [public.compliance_settings](tables/public/compliance_settings.md) | table | sim | 2 | 7 | não |  |
| [public.consent_history](tables/public/consent_history.md) | table | sim | 3 | 15 | não |  |
| [public.consent_records](tables/public/consent_records.md) | table | sim | 5 | 17 | não |  |
| [public.contact_alerts](tables/public/contact_alerts.md) | table | sim | 5 | 12 | sim |  |
| [public.contact_engagement_patterns](tables/public/contact_engagement_patterns.md) | table | sim | 3 | 16 | não |  |
| [public.contact_interactions](tables/public/contact_interactions.md) | table | sim | 4 | 15 | não | Historico de interacoes por contato (chamada, e-mail, WhatsApp...). Estrutura que existia so em producao; migration criada na etapa 134. |
| [public.contacts](tables/public/contacts.md) | table | sim | 5 | 18 | não |  |
| [public.conversation_messages](tables/public/conversation_messages.md) | table | sim | 6 | 13 | sim |  |
| [public.conversations](tables/public/conversations.md) | table | sim | 6 | 23 | sim |  |
| [public.crm_field_suggestions](tables/public/crm_field_suggestions.md) | table | sim | 5 | 14 | sim |  |
| [public.crm_sync_queue](tables/public/crm_sync_queue.md) | table | sim | 6 | 11 | sim |  |
| [public.cultural_hints](tables/public/cultural_hints.md) | table | sim | 2 | 8 | não |  |
| [public.customer_journey_stages](tables/public/customer_journey_stages.md) | table | sim | 2 | 11 | não |  |
| [public.dashboard_goals](tables/public/dashboard_goals.md) | table | sim | 2 | 12 | não |  |
| [public.data_lake_exports](tables/public/data_lake_exports.md) | table | sim | 1 | 13 | não |  |
| [public.deal_pipeline_snapshots](tables/public/deal_pipeline_snapshots.md) | table | sim | 1 | 6 | não |  |
| [public.deal_revenue_snapshots](tables/public/deal_revenue_snapshots.md) | table | sim | 2 | 6 | não |  |
| [public.deals](tables/public/deals.md) | table | sim | 5 | 22 | sim |  |
| [public.dialer_campaigns](tables/public/dialer_campaigns.md) | table | sim | 2 | 22 | sim |  |
| [public.dialer_favorites](tables/public/dialer_favorites.md) | table | sim | 1 | 8 | não |  |
| [public.dialer_queue](tables/public/dialer_queue.md) | table | sim | 4 | 18 | sim |  |
| [public.dnc_import_logs](tables/public/dnc_import_logs.md) | table | sim | 2 | 12 | não |  |
| [public.dnc_list](tables/public/dnc_list.md) | table | sim | 3 | 14 | não |  |
| [public.email_tickets](tables/public/email_tickets.md) | table | sim | 4 | 14 | não |  |
| [public.entity_versions](tables/public/entity_versions.md) | table | sim | 2 | 8 | não |  |
| [public.evento_destinos](tables/public/evento_destinos.md) | table | sim | 0 | 8 | não |  |
| [public.evento_inbox](tables/public/evento_inbox.md) | table | sim | 0 | 8 | não |  |
| [public.evento_publicacao_falha](tables/public/evento_publicacao_falha.md) | table | sim | 0 | 11 | não |  |
| [public.fraud_signals](tables/public/fraud_signals.md) | table | sim | 4 | 14 | não |  |
| [public.geo_access_logs](tables/public/geo_access_logs.md) | table | sim | 3 | 12 | não |  |
| [public.geo_restrictions](tables/public/geo_restrictions.md) | table | sim | 2 | 8 | não |  |
| [public.geo_settings](tables/public/geo_settings.md) | table | sim | 2 | 7 | não |  |
| [public.goal_violations](tables/public/goal_violations.md) | table | sim | 3 | 9 | sim |  |
| [public.gravacao_escutas](tables/public/gravacao_escutas.md) | table | sim | 1 | 11 | não | Quem ouviu (ou tentou ouvir) qual gravacao e quando. So recebe linha nova; nada e alterado nem apagado. |
| [public.gravacao_transcricoes](tables/public/gravacao_transcricoes.md) | table | sim | 1 | 6 | não | Situacao da transcricao de cada gravacao. Garante um envio so ao servico externo por vez. |
| [public.hold_alert_settings](tables/public/hold_alert_settings.md) | table | sim | 2 | 8 | sim |  |
| [public.hold_events](tables/public/hold_events.md) | table | sim | 9 | 8 | sim |  |
| [public.holidays](tables/public/holidays.md) | table | sim | 2 | 7 | não |  |
| [public.hot_desking_stations](tables/public/hot_desking_stations.md) | table | sim | 3 | 11 | não |  |
| [public.ia_uso_diario](tables/public/ia_uso_diario.md) | table | sim | 1 | 6 | não | Chamadas de IA por funcao e dia (Sao Paulo). Quem escreve e so ia_reservar(). `teto` = o que valia na ultima chamada. |
| [public.index_drop_audit](tables/public/index_drop_audit.md) | table | sim | 1 | 8 | não |  |
| [public.indicadores_360_chaves](tables/public/indicadores_360_chaves.md) | table | sim | 0 | 7 | não | Chaves de leitura da porta indicadores-360 (Q70). Uma por consumidor; guarda so o hash sha256. |
| [public.ip_whitelist](tables/public/ip_whitelist.md) | table | sim | 2 | 6 | não |  |
| [public.kb_article_history](tables/public/kb_article_history.md) | table | sim | 1 | 9 | não |  |
| [public.kb_article_views](tables/public/kb_article_views.md) | table | sim | 3 | 7 | não |  |
| [public.kb_articles](tables/public/kb_articles.md) | table | sim | 3 | 17 | não |  |
| [public.kb_categories](tables/public/kb_categories.md) | table | sim | 2 | 10 | não |  |
| [public.learning_completions](tables/public/learning_completions.md) | table | sim | 4 | 6 | não |  |
| [public.learning_modules](tables/public/learning_modules.md) | table | sim | 2 | 14 | não |  |
| [public.live_assist_signals](tables/public/live_assist_signals.md) | table | sim | 5 | 14 | sim |  |
| [public.live_sentiment_snapshots](tables/public/live_sentiment_snapshots.md) | table | sim | 3 | 9 | sim |  |
| [public.login_attempts](tables/public/login_attempts.md) | table | sim | 4 | 8 | não |  |
| [public.manager_alerts](tables/public/manager_alerts.md) | table | sim | 3 | 12 | não |  |
| [public.meeting_summaries](tables/public/meeting_summaries.md) | table | sim | 9 | 24 | não |  |
| [public.migration_rollbacks](tables/public/migration_rollbacks.md) | table | sim | 0 | 5 | não |  |
| [public.notification_preferences](tables/public/notification_preferences.md) | table | sim | 3 | 13 | não |  |
| [public.notifications](tables/public/notifications.md) | table | sim | 4 | 18 | sim |  |
| [public.number_porting_requests](tables/public/number_porting_requests.md) | table | sim | 2 | 14 | não |  |
| [public.objection_library](tables/public/objection_library.md) | table | sim | 2 | 16 | não |  |
| [public.optimistic_lock_conflicts](tables/public/optimistic_lock_conflicts.md) | table | sim | 2 | 7 | não |  |
| [public.outbox](tables/public/outbox.md) | table | sim | 0 | 8 | não |  |
| [public.outbox_entregas](tables/public/outbox_entregas.md) | table | sim | 0 | 8 | não |  |
| [public.parked_calls](tables/public/parked_calls.md) | table | sim | 4 | 17 | sim |  |
| [public.password_reset_requests](tables/public/password_reset_requests.md) | table | sim | 3 | 13 | não |  |
| [public.performance_metrics](tables/public/performance_metrics.md) | table | sim | 2 | 9 | não |  |
| [public.permissions](tables/public/permissions.md) | table | sim | 2 | 6 | não |  |
| [public.playlist_items](tables/public/playlist_items.md) | table | sim | 3 | 7 | não |  |
| [public.queue_audio_prompts](tables/public/queue_audio_prompts.md) | table | sim | 2 | 12 | não |  |
| [public.queue_items](tables/public/queue_items.md) | table | sim | 3 | 12 | não |  |
| [public.queue_metrics_settings](tables/public/queue_metrics_settings.md) | table | sim | 2 | 12 | não |  |
| [public.queue_skill_requirements](tables/public/queue_skill_requirements.md) | table | sim | 2 | 6 | não | Requisitos de habilidade que uma fila exige para distribuir por strategy = skillbased. A fila e identificada pelo name (call_queues.name). A chave do upsert do hook e (queue_name, skill_id). |
| [public.rate_limit_alerts](tables/public/rate_limit_alerts.md) | table | sim | 3 | 11 | sim |  |
| [public.rate_limit_logs](tables/public/rate_limit_logs.md) | table | sim | 3 | 10 | não |  |
| [public.rate_limit_settings](tables/public/rate_limit_settings.md) | table | sim | 2 | 8 | não |  |
| [public.redaction_log](tables/public/redaction_log.md) | table | sim | 1 | 10 | não |  |
| [public.renewals](tables/public/renewals.md) | table | sim | 4 | 17 | não |  |
| [public.retencao_execucoes](tables/public/retencao_execucoes.md) | table | sim | 1 | 4 | não | Registro de cada rodada de retencao (etapa 255): classe, linhas apagadas e horario. |
| [public.rh_colaboradores_espelho](tables/public/rh_colaboradores_espelho.md) | table | sim | 1 | 16 | não | Espelho somente-leitura de public.colaboradores (Departamento Pessoal V3). Dono do dado: DP V3. |
| [public.rh_colaboradores_espelho_estado](tables/public/rh_colaboradores_espelho_estado.md) | table | sim | 1 | 6 | não | Marca d'agua do espelho de colaboradores (uma linha). Dono: edge sync-colaboradores-dp. |
| [public.ring_group_members](tables/public/ring_group_members.md) | table | sim | 2 | 8 | não |  |
| [public.ring_groups](tables/public/ring_groups.md) | table | sim | 2 | 13 | não |  |
| [public.rls_audit_logs](tables/public/rls_audit_logs.md) | table | sim | 1 | 7 | não |  |
| [public.role_permissions](tables/public/role_permissions.md) | table | sim | 2 | 4 | não |  |
| [public.routing_rules](tables/public/routing_rules.md) | table | sim | 2 | 13 | não |  |
| [public.saved_filters](tables/public/saved_filters.md) | table | sim | 4 | 8 | não | Filtros salvos por usuários para diferentes entidades |
| [public.scheduled_callbacks](tables/public/scheduled_callbacks.md) | table | sim | 5 | 15 | sim |  |
| [public.schema_migrations](tables/public/schema_migrations.md) | table | sim | 0 | 7 | não | Ledger de migrations aplicadas. Escrito pelo workflow de deploy, nao por migration. Deny-all para anon e authenticated por decisao do achado A-217 (gate: supabase/tests/internal_tables_rls_test.sql). |
| [public.scorecard_criteria](tables/public/scorecard_criteria.md) | table | sim | 2 | 8 | não |  |
| [public.scorecard_responses](tables/public/scorecard_responses.md) | table | sim | 3 | 6 | não |  |
| [public.scorecard_templates](tables/public/scorecard_templates.md) | table | sim | 2 | 7 | não |  |
| [public.security_alerts](tables/public/security_alerts.md) | table | sim | 3 | 12 | sim |  |
| [public.shift_swap_suggestions](tables/public/shift_swap_suggestions.md) | table | sim | 1 | 13 | não |  |
| [public.shift_templates](tables/public/shift_templates.md) | table | sim | 2 | 11 | não |  |
| [public.skills](tables/public/skills.md) | table | sim | 2 | 7 | não |  |
| [public.sla_policies](tables/public/sla_policies.md) | table | sim | 2 | 12 | não |  |
| [public.success_plan_milestones](tables/public/success_plan_milestones.md) | table | sim | 4 | 12 | não |  |
| [public.success_plans](tables/public/success_plans.md) | table | sim | 4 | 18 | não |  |
| [public.survey_responses](tables/public/survey_responses.md) | table | sim | 5 | 14 | não |  |
| [public.surveys](tables/public/surveys.md) | table | sim | 2 | 10 | não |  |
| [public.system_settings](tables/public/system_settings.md) | table | sim | 2 | 5 | não |  |
| [public.time_off_requests](tables/public/time_off_requests.md) | table | sim | 4 | 13 | não |  |
| [public.toll_free_numbers](tables/public/toll_free_numbers.md) | table | sim | 2 | 10 | não |  |
| [public.topic_detections](tables/public/topic_detections.md) | table | sim | 4 | 8 | não |  |
| [public.topic_trends](tables/public/topic_trends.md) | table | sim | 2 | 9 | não |  |
| [public.tracker_matches](tables/public/tracker_matches.md) | table | sim | 5 | 8 | não |  |
| [public.trackers](tables/public/trackers.md) | table | sim | 2 | 11 | não |  |
| [public.transcricao_gastos](tables/public/transcricao_gastos.md) | table | sim | 1 | 7 | não | Um registro por envio ao servico de transcricao. Reservado e incerto contam no teto do mes: na duvida, foi cobrado. |
| [public.transcricao_meses](tables/public/transcricao_meses.md) | table | sim | 1 | 6 | não | Avisos de transcricao ja enviados. Um por mes: perto do teto e no teto. Um por dia: servico recusando, teto mal configurado e ligacao que falhou tres vezes. |
| [public.transcricoes_antigas](tables/public/transcricoes_antigas.md) | table | sim | 0 | 7 | não | Texto das ligacoes do sistema anterior. Leitura so por transcricao_antiga(); escrita so pela carga. |
| [public.user_allowed_ips](tables/public/user_allowed_ips.md) | table | sim | 2 | 6 | não |  |
| [public.user_ip_restrictions](tables/public/user_ip_restrictions.md) | table | sim | 2 | 5 | não |  |
| [public.user_mfa_settings](tables/public/user_mfa_settings.md) | table | sim | 5 | 9 | não |  |
| [public.user_passkeys](tables/public/user_passkeys.md) | table | sim | 4 | 11 | não |  |
| [public.user_preferences](tables/public/user_preferences.md) | table | sim | 3 | 13 | não | Preferências de notificação e áudio por usuário (E076/E077) |
| [public.user_profiles](tables/public/user_profiles.md) | table | sim | 6 | 23 | sim |  |
| [public.user_roles](tables/public/user_roles.md) | table | sim | 2 | 9 | não |  |
| [public.video_conferences](tables/public/video_conferences.md) | table | sim | 5 | 16 | não |  |
| [public.virtual_fax](tables/public/virtual_fax.md) | table | sim | 5 | 17 | não |  |
| [public.voice_prints](tables/public/voice_prints.md) | table | sim | 2 | 12 | não |  |
| [public.voicemail_messages](tables/public/voicemail_messages.md) | table | sim | 4 | 12 | não |  |
| [public.voip_monitoring_settings](tables/public/voip_monitoring_settings.md) | table | sim | 2 | 6 | não |  |
| [public.voip_quality_alerts](tables/public/voip_quality_alerts.md) | table | sim | 4 | 11 | não |  |
| [public.voip_recommendation_actions](tables/public/voip_recommendation_actions.md) | table | sim | 3 | 10 | não |  |
| [public.voip_trunk_health_checks](tables/public/voip_trunk_health_checks.md) | table | sim | 2 | 7 | não |  |
| [public.voip_trunk_usage_metrics](tables/public/voip_trunk_usage_metrics.md) | table | sim | 4 | 11 | sim |  |
| [public.voip_trunks](tables/public/voip_trunks.md) | table | sim | 5 | 23 | sim |  |
| [public.webauthn_challenges](tables/public/webauthn_challenges.md) | table | sim | 5 | 6 | não |  |
| [public.webhook_flush_metrics](tables/public/webhook_flush_metrics.md) | table | sim | 2 | 10 | não |  |
| [public.webhook_inbox](tables/public/webhook_inbox.md) | table | sim | 0 | 12 | não | Entrada dos webhooks externos (etapa 226). Chave de idempotencia (provider, event_id): o mesmo evento reenviado nao cria linha nova. Payload de cliente — apenas service_role acessa. |
| [public.webhook_secrets](tables/public/webhook_secrets.md) | table | sim | 1 | 5 | não |  |
| [public.whisper_messages](tables/public/whisper_messages.md) | table | sim | 5 | 8 | sim |  |
