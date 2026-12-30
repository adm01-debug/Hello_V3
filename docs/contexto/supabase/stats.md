# Métricas (voláteis — mudam sem alteração de schema)

Valores aproximados de propósito, para não gerar commits a cada coleta. Fora de `snapshot.json`; o bruto está em `stats.json`.

## Banco

| métrica | valor |
|---|---|
| tamanho | 228.0 MB |
| schema public | 155.2 MB |


## Tabelas (ordenadas por tamanho)

| tabela | linhas (~) | total | heap | índices | linhas mortas (~) | seq scans (~) | idx scans (~) | último autovacuum |
|---|---|---|---|---|---|---|---|---|
| public.call_sessions | ~43.3k | 53.0 MB | 19.7 MB | 33.3 MB | ~20 | ~45.8k | ~154.5k | 2026-12-29 |
| public.performance_metrics | ~80.6k | 35.8 MB | 26.4 MB | 9.4 MB | 0 | ~200 | ~90 | 2026-12-26 |
| public.call_quality_metrics | 0 | 21.9 MB | 0 B | 21.9 MB | 0 | ~41.3k | ~7k | 2026-12-27 |
| public.audit_logs | ~6.4k | 10.9 MB | 8.3 MB | 2.6 MB | ~280 | ~1.6k | ~24.5k | 2026-12-23 |
| public.client_errors | ~5.4k | 8.4 MB | 6.8 MB | 1.6 MB | ~130 | ~240 | ~2.1k | 2026-12-12 |
| public.rate_limit_logs | ~3.1k | 6.9 MB | 1.6 MB | 5.2 MB | ~20 | ~70 | ~73.4k | 2026-12-27 |
| public.notifications | ~3k | 2.9 MB | 2.1 MB | 816.0 KB | ~110 | ~12k | ~51.4k | 2026-12-13 |
| public.login_attempts | ~5.5k | 2.7 MB | 1.2 MB | 1.5 MB | ~30 | ~60 | ~3.7k | 2026-12-12 |
| public.voip_trunk_health_checks | ~6.3k | 1.7 MB | 888.0 KB | 856.0 KB | 0 | ~2.6k | ~3.2k | 2026-12-29 |
| public.account_lockouts | ~900 | 448.0 KB | 136.0 KB | 272.0 KB | ~170 | ~1.4k | ~16k | 2026-12-21 |
| public.call_control_audit_logs | ~120 | 360.0 KB | 224.0 KB | 96.0 KB | ~70 | ~250 | ~30 | 2026-12-27 |
| public.kb_articles | ~20 | 320.0 KB | 40.0 KB | 224.0 KB | 0 | ~820 | ~440 | 2026-12-27 |
| public.contacts | 1 | 256.0 KB | 16.0 KB | 200.0 KB | ~30 | ~84.9k | ~14.7k | 2026-12-27 |
| public.voip_trunk_usage_metrics | 3 | 160.0 KB | 8.0 KB | 144.0 KB | 0 | ~2k | 0 |  |
| public.conversations | 1 | 152.0 KB | 8.0 KB | 136.0 KB | 5 | ~11.1k | ~1.8k |  |
| public.call_alerts | 0 | 144.0 KB | 8.0 KB | 112.0 KB | 0 | ~58.7k | ~74.4k | 2026-12-12 |
| public.coaching_assignments | 4 | 144.0 KB | 8.0 KB | 96.0 KB | ~50 | ~1.2k | ~30 | 2026-12-13 |
| public.optimistic_lock_conflicts | ~190 | 144.0 KB | 32.0 KB | 72.0 KB | ~10 | ~11.5k | ~71.9k | 2026-11-29 |
| public.cadence_enrollments | 0 | 128.0 KB | 8.0 KB | 96.0 KB | ~40 | ~9.8k | ~300 | 2026-12-27 |
| public.dialer_queue | 0 | 128.0 KB | 8.0 KB | 96.0 KB | ~30 | ~6k | ~3.7k | 2026-12-27 |
| public.index_drop_audit | ~220 | 128.0 KB | 56.0 KB | 40.0 KB | 0 | ~260 | 1 |  |
| public.parked_calls | 0 | 120.0 KB | 8.0 KB | 104.0 KB | 3 | ~80 | ~730 |  |
| public.user_roles | 5 | 120.0 KB | 8.0 KB | 80.0 KB | ~20 | ~15.8M | 8 | 2026-12-27 |
| public.agent_status_history | 1 | 112.0 KB | 8.0 KB | 64.0 KB | ~20 | ~450 | 0 | 2026-12-27 |
| public.contact_interactions | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~30 | ~1.1k | ~610 | 2026-12-27 |
| public.conversation_messages | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~40 | ~1.4k | 7 | 2026-12-26 |
| public.crm_sync_queue | 0 | 112.0 KB | 0 B | 88.0 KB | 0 | ~15.8k | ~2.3k | 2026-12-27 |
| public.dnc_list | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~40 | ~49.9k | ~1.9k | 2026-12-26 |
| public.geo_access_logs | 0 | 112.0 KB | 8.0 KB | 96.0 KB | 6 | ~50 | 7 |  |
| public.hold_events | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~20 | ~29.6k | ~2.9k | 2026-12-27 |
| public.deals | 0 | 104.0 KB | 0 B | 80.0 KB | 0 | ~5.8k | ~280 | 2026-12-12 |
| public.kb_article_history | ~20 | 104.0 KB | 16.0 KB | 48.0 KB | 0 | ~720 | ~80 | 2026-12-27 |
| public.outbox | 0 | 104.0 KB | 24.0 KB | 48.0 KB | ~40 | ~60 | ~200 |  |
| public.saved_filters | 0 | 104.0 KB | 8.0 KB | 88.0 KB | 1 | ~40 | ~30 |  |
| public.accounts | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~10 | ~4.7k | ~270 |  |
| public.chat_sessions | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 6 | ~60 | ~10 |  |
| public.consent_records | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 3 | ~15.1k | ~200 |  |
| public.data_lake_exports | ~140 | 96.0 KB | 24.0 KB | 32.0 KB | ~30 | ~360 | ~100 | 2026-12-20 |
| public.learning_completions | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~30 | ~50 | ~1.2k | 2026-12-23 |
| public.live_assist_signals | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 1 | ~3.8k | ~700 |  |
| public.playlist_items | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 5 | ~50 | ~700 |  |
| public.survey_responses | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~20 | ~60 | ~900 |  |
| public.voip_quality_alerts | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~20 | ~1.2k | ~200 | 2026-12-23 |
| public.voip_trunks | 2 | 96.0 KB | 8.0 KB | 48.0 KB | ~20 | ~26.2k | ~80 | 2026-12-22 |
| public.webhook_inbox | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~50 | ~4.5k | ~960 | 2026-12-27 |
| public.agent_weekly_stats | 4 | 88.0 KB | 8.0 KB | 48.0 KB | ~50 | ~2.7k | ~4.2k | 2026-12-27 |
| public.cadence_step_runs | 0 | 88.0 KB | 0 B | 64.0 KB | 0 | ~350 | ~80 | 2026-12-27 |
| public.call_scorecards | 0 | 88.0 KB | 8.0 KB | 72.0 KB | 3 | ~1.8k | ~1.1k |  |
| public.entity_versions | 0 | 88.0 KB | 8.0 KB | 72.0 KB | 2 | ~70 | 5 |  |
| public.renewals | 0 | 88.0 KB | 8.0 KB | 56.0 KB | ~30 | ~130 | ~3.7k | 2026-12-15 |
| public.schema_migrations | ~170 | 88.0 KB | 40.0 KB | 16.0 KB | 6 | ~1.3k | ~810 |  |
| public.webhook_flush_metrics | 0 | 88.0 KB | 8.0 KB | 56.0 KB | ~50 | ~1.7k | ~3.2k | 2026-12-21 |
| public.active_sessions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 0 | ~50 | ~10 |  |
| public.agent_shifts | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 2 | ~60 | 7 |  |
| public.agents | 1 | 80.0 KB | 8.0 KB | 32.0 KB | ~40 | ~2.3M | ~130 | 2026-12-27 |
| public.cadence_steps | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~10 | ~4.4k | ~190 | 2026-12-27 |
| public.call_park_orbits | 1 | 80.0 KB | 8.0 KB | 64.0 KB | 0 | ~70 | 0 |  |
| public.call_recordings | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 3 | ~580 | ~710 |  |
| public.compliance_rules | 6 | 80.0 KB | 8.0 KB | 32.0 KB | ~20 | ~90 | 1 | 2026-12-27 |
| public.crm_field_suggestions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 1 | ~50 | ~900 |  |
| public.evento_publicacao_falha | 0 | 80.0 KB | 8.0 KB | 48.0 KB | 8 | ~50 | 3 | 2026-12-27 |
| public.geo_restrictions | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~20 | ~80 | ~370 | 2026-12-21 |
| public.holidays | ~10 | 80.0 KB | 8.0 KB | 32.0 KB | ~20 | ~4.7k | ~40 | 2026-12-27 |
| public.redaction_log | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~50 | ~1.8k | 4 | 2026-12-12 |
| public.rls_audit_logs | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 5 | ~1.7k | 0 |  |
| public.user_profiles | ~10 | 80.0 KB | 8.0 KB | 32.0 KB | ~30 | ~2.2M | ~137.1k | 2026-12-27 |
| public.voip_recommendation_actions | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~10 | ~80 | ~70 | 2026-12-21 |
| public.agent_badges | 0 | 72.0 KB | 8.0 KB | 64.0 KB | 9 | ~60 | ~1.2k |  |
| public.call_queues | 0 | 72.0 KB | 0 B | 64.0 KB | 0 | ~60 | 0 |  |
| public.retencao_execucoes | ~140 | 72.0 KB | 16.0 KB | 16.0 KB | 0 | ~380 | 5 | 2026-12-27 |
| public.rh_colaboradores_espelho | ~20 | 72.0 KB | 8.0 KB | 56.0 KB | ~20 | ~340 | ~6.8k |  |
| public.role_permissions | 0 | 72.0 KB | 8.0 KB | 48.0 KB | 0 | ~140 | ~530 | 2026-12-12 |
| public.bitrix_departments | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~20 | ~2.2k | ~50 | 2026-12-27 |
| public.bot_conversations | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~60 | 3 |  |
| public.call_key_moments | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 5 | ~3.8k | ~710 |  |
| public.calling_hours_config | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~30 | ~550 | ~53.8k |  |
| public.churn_risk_signals | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~10 | ~290 | ~7.5k |  |
| public.dialer_campaigns | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~40 | ~58.6k | ~10.8k | 2026-12-27 |
| public.geo_settings | 1 | 64.0 KB | 8.0 KB | 16.0 KB | ~20 | ~8.7k | ~20 | 2026-12-22 |
| public.kb_categories | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~10 | ~60 | ~130 |  |
| public.meeting_summaries | 0 | 64.0 KB | 0 B | 56.0 KB | 0 | ~360 | ~4.5k |  |
| public.outbox_entregas | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~40 | ~30 | ~28.1k |  |
| public.permissions | 0 | 64.0 KB | 8.0 KB | 32.0 KB | 0 | ~2.3k | ~250 | 2026-12-12 |
| public.rh_colaboradores_espelho_estado | 1 | 64.0 KB | 8.0 KB | 16.0 KB | ~20 | ~40 | ~430 | 2026-12-29 |
| public.scorecard_responses | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~60 | 4 |  |
| public.time_off_requests | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~60 | 5 |  |
| public.user_preferences | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~40 | ~17.5k | ~1.2k | 2026-12-20 |
| public.webhook_secrets | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~30 | ~700 | ~600 | 2026-12-13 |
| public.call_transcripts_searchable | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~50 | ~700 |  |
| public.deal_pipeline_snapshots | ~30 | 56.0 KB | 8.0 KB | 16.0 KB | ~20 | ~3.5k | ~3.6k | 2026-12-26 |
| public.shift_swap_suggestions | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~60 | ~2.4k |  |
| public.agent_goals | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 4 | ~3.8k | 2 |  |
| public.agent_ring_settings | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | ~60 | 0 |  |
| public.cadences | 0 | 48.0 KB | 8.0 KB | 16.0 KB | ~40 | ~11.9k | ~420 | 2026-12-22 |
| public.call_playlists | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 5 | ~70 | 7 |  |
| public.call_summaries | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~20 | ~4.2k | ~489.8k |  |
| public.call_transcriptions | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~70 | ~1.6k |  |
| public.compliance_settings | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~50 | ~48.5k |  |
| public.contact_alerts | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~50 | ~78.9k |  |
| public.learning_modules | 0 | 48.0 KB | 8.0 KB | 16.0 KB | ~40 | ~810 | ~450 | 2026-12-13 |
| public.scheduled_callbacks | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~50 | ~37.6k |  |
| public.scorecard_criteria | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 3 | ~50 | 6 |  |
| public.agent_skills | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~50 | 0 |  |
| public.agent_trunk_assignments | 0 | 40.0 KB | 0 B | 40.0 KB | 0 | ~1k | ~1.2k |  |
| public.ai_call_triage | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | 8 |  |
| public.blocked_access_logs | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~50 | ~20 |  |
| public.call_translations | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~60 | ~4.5k |  |
| public.contact_engagement_patterns | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~4.1k | ~200 |  |
| public.dialer_favorites | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~50 | ~8.4k |  |
| public.email_tickets | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~50 | 3 |  |
| public.fraud_signals | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~60 | ~700 |  |
| public.kb_article_views | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~50 | 3 |  |
| public.objection_library | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~60 | 0 |  |
| public.queue_skill_requirements | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | 0 |  |
| public.ring_groups | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~50 | 0 |  |
| public.tracker_matches | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~50 | ~700 |  |
| public.user_passkeys | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~50 | ~200 |  |
| public.agent_devices | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~1.3k | 1 |  |
| public.badges | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~20 | ~300 | ~10 |  |
| public.battle_card_triggers | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~50 | 1 |  |
| public.bitrix_users | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~190 | ~40 |  |
| public.call_queue_members | 0 | 32.0 KB | 0 B | 32.0 KB | 0 | ~50 | ~1.2k |  |
| public.call_records | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~50 | ~200 |  |
| public.coaching_timestamps | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~50 | ~700 |  |
| public.consent_history | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~50 | ~200 |  |
| public.deal_revenue_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~50 | ~200 |  |
| public.evento_destinos | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~40 | ~240 | ~80 |  |
| public.goal_violations | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~70 | 0 |  |
| public.gravacao_escutas | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~10 | 0 |  |
| public.live_sentiment_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~50 | ~700 |  |
| public.password_reset_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~440 | 8 |  |
| public.queue_audio_prompts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~50 | 0 |  |
| public.rate_limit_alerts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~50 | ~40 |  |
| public.ring_group_members | 0 | 32.0 KB | 0 B | 32.0 KB | 0 | ~50 | ~1.2k |  |
| public.scorecard_templates | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~60 | 5 |  |
| public.success_plans | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~50 | 1 |  |
| public.surveys | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 6 | ~290 | ~20 |  |
| public.system_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~60 | ~430 |  |
| public.toll_free_numbers | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~50 | 0 |  |
| public.transcricao_gastos | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~420 | 0 |  |
| public.user_allowed_ips | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~50 | ~20 |  |
| public.user_mfa_settings | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~50 | ~52.1k |  |
| public.virtual_fax | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~50 | 0 |  |
| public.voice_prints | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~37.5k | ~20 |  |
| public.webauthn_challenges | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~50 | ~20 |  |
| public.account_journey_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~60 | 2 |  |
| public.barge_in_sessions | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~16.6k | ~700 |  |
| public.call_analyses | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~60 | ~700 |  |
| public.coaching_recommendations | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~60 | ~1.2k |  |
| public.cultural_hints | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~50 | 0 |  |
| public.customer_journey_stages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~50 | 0 |  |
| public.evento_inbox | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~30 | 1 |  |
| public.ip_whitelist | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~50 | 0 |  |
| public.manager_alerts | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~50 | ~700 |  |
| public.notification_preferences | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~50 | ~36.9k |  |
| public.queue_items | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.queue_metrics_settings | 0 | 24.0 KB | 8.0 KB | 16.0 KB | 0 | ~16.4k | 0 |  |
| public.rate_limit_settings | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~38.7k | 1 |  |
| public.routing_rules | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~50 | 2 |  |
| public.skills | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~50 | 0 |  |
| public.sla_policies | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~50 | ~3.2k |  |
| public.success_plan_milestones | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~50 | 0 |  |
| public.topic_detections | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~50 | ~700 |  |
| public.user_ip_restrictions | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | ~50 | ~20 |  |
| public.whisper_messages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~8.3k | ~700 |  |
| public.battle_cards | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~60 | 0 |  |
| public.call_flows | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~50 | 1 |  |
| public.dashboard_goals | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~3.8k | 0 |  |
| public.dnc_import_logs | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~50 | 0 |  |
| public.gravacao_transcricoes | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~10 | 0 |  |
| public.hot_desking_stations | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~50 | 0 |  |
| public.ia_uso_diario | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | 8 | 0 |  |
| public.migration_rollbacks | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~50 | 0 |  |
| public.number_porting_requests | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~50 | 0 |  |
| public.security_alerts | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~340 | 0 |  |
| public.shift_templates | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~50 | 0 |  |
| public.topic_trends | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~50 | 0 |  |
| public.trackers | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~50 | 0 |  |
| public.transcricoes_antigas | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | 4 | 0 |  |
| public.video_conferences | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~50 | 0 |  |
| public.voicemail_messages | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~50 | 0 |  |
| public.hold_alert_settings | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | ~8.3k | 1 |  |
| public.transcricao_meses | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | 4 | 0 |  |
| public.voip_monitoring_settings | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | ~50 | 0 |  |


## Índices nunca usados (candidatos a remoção; ignore PK/UNIQUE)

| índice | tabela | tamanho |
|---|---|---|
| idx_call_sessions_atendente | public.call_sessions | 3.0 MB |
| idx_call_sessions_caller_name_trgm | public.call_sessions | 6.7 MB |
| idx_call_sessions_caller_phone_trgm | public.call_sessions | 4.7 MB |
| idx_call_sessions_origem | public.call_sessions | 1.9 MB |
| idx_client_errors_open | public.client_errors | 248.0 KB |
| idx_client_errors_route_trgm | public.client_errors | 272.0 KB |
| idx_kb_articles_search | public.kb_articles | 88.0 KB |
| idx_notifications_unread_user | public.notifications | 192.0 KB |


## Storage

| bucket | objetos (~) | tamanho |
|---|---|---|
| data-lake-exports | 4 | 81.0 KB |


## Auth (agregados)

| métrica | valor |
|---|---|
| usuários (~) | ~10 |
| confirmados (~) | 8 |
| criados últimos 30d (~) | 1 |

| provider | usuários (~) |
|---|---|
| email | ~10 |
| google | 1 |


## Consultas mais custosas (pg_stat_statements, desde o último reset)
| role | chamadas (~) | total ms (~) | média ms | query |
|---|---|---|---|---|
| postgres | ~70 | ~456.9k | 6435.57 | `SELECT schema, "table", column_name, grantee, string_agg(privilege_type, $1 ORDER BY privilege_type) AS privileges FROM ( SELECT n.nspname AS schema, c.relname AS "table", a.attname AS column_name, COALESCE(g.rolname, $2` |
| service_role | ~890 | ~219.6k | 246.21 | `WITH pgrst_source AS ( SELECT "public"."call_sessions"."id" FROM "public"."call_sessions" ORDER BY "public"."call_sessions"."created_at" DESC LIMIT $1 OFFSET $2 ) SELECT $3::bigint AS total_result_set, pg_catalog.count(_` |
| postgres | ~80 | ~204.3k | 2724.58 | `SELECT public.check_cron_health()` |
| postgres | ~70 | ~168.2k | 2368.79 | `SELECT jobid, runid, status, start_time, end_time, EXTRACT($2 FROM (end_time - start_time))::numeric(10,2) AS seconds, left(return_message, $3) AS return_message FROM (SELECT *, row_number() OVER (PARTITION BY jobid ORDE` |
| authenticated | ~3.5k | ~119.5k | 34.33 | `WITH pgrst_source AS (INSERT INTO "public"."performance_metrics"("metric_name", "metric_value", "navigation_type", "rating", "url", "user_agent", "user_id") SELECT "pgrst_body"."metric_name", "pgrst_body"."metric_value",` |
| postgres | ~6.7k | ~111.5k | 16.65 | `SELECT net.http_post( url := public.edge_function_url($1), headers := jsonb_build_object( $2, $3, $4, $5 \|\| ( SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = $6 ) ), body := jsonb_build_object($7, $8) )` |
| service_role | ~1.5k | ~79.5k | 52.41 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_ip_address", "_endpoint", "_user_id" FROM json_to_record(pgrst_payload.json_data) AS _("_ip_address" tex` |
| authenticated | ~40 | ~77.9k | 1730.13 | `WITH pgrst_source AS ( SELECT "public"."audit_logs".* FROM "public"."audit_logs" ORDER BY "public"."audit_logs"."created_at" DESC LIMIT $1 OFFSET $2 ) SELECT $3::bigint AS total_result_set, pg_catalog.count(_postgrest_t)` |
| authenticated | ~280 | ~70.3k | 247.47 | `WITH pgrst_source AS (INSERT INTO "public"."client_errors"("correlation_id", "error_type", "message", "route", "stack", "user_agent", "user_id") SELECT "pgrst_body"."correlation_id", "pgrst_body"."error_type", "pgrst_bod` |
| service_role | ~890 | ~60.7k | 68.01 | `WITH pgrst_source AS (UPDATE "public"."voip_trunks" SET "last_health_checked_at" = "pgrst_body"."last_health_checked_at", "last_health_latency_ms" = "pgrst_body"."last_health_latency_ms", "last_health_status" = "pgrst_bo` |
| postgres | 5 | ~54.2k | 10848.36 | `insert into public.call_quality_metrics (agent_name, mos_avg, quality_label, created_at) select $1 \|\| (g % $2), ($3 + (g % $4) * $5)::numeric(3,2), $6, now() - (g % $7) * interval $8 from generate_series($9, $10) g` |
| supabase_read_only_user | 1 | ~28.2k | 28239.11 | `select (select count(*) from pg_policies where (coalesce(qual,$1)\|\|coalesce(with_check,$2)) ~ $3) policies_com_user_roles_direto, (select count(*) from pg_policies where (coalesce(qual,$4)\|\|coalesce(with_check,$5)) ~ $6)` |
| authenticated | ~1.6k | ~26.3k | 16.23 | `WITH pgrst_source AS ( SELECT "public"."contacts".* FROM "public"."contacts" ORDER BY "public"."contacts"."updated_at" DESC , "public"."contacts"."id" DESC LIMIT $1 OFFSET $2 ) , pgrst_source_count AS (SELECT $3 FROM "pu` |
| authenticated | ~1.6k | ~25.8k | 15.89 | `WITH pgrst_source AS ( SELECT "public"."optimistic_lock_conflicts"."id" FROM "public"."optimistic_lock_conflicts" WHERE "public"."optimistic_lock_conflicts"."attempted_at" >= $1 LIMIT $2 OFFSET $3 ) , pgrst_source_count ` |
| authenticated | ~280 | ~24.7k | 86.56 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT "public"."get_call_volume_stats"() pgrst_scalar) pgrst_call) SELECT $3::bigint AS total_result_set, $4 AS page_total, coalesce(json_agg(_postgrest_t.pgrst` |


## Conexões
| usuário | estado | n |
|---|---|---|
| authenticator | idle | 4 |
| pgbouncer | idle | 1 |
| postgres | active | 1 |
| postgres | idle | 1 |
| supabase_admin | idle | 2 |
| supabase_admin |  | 1 |


## Saúde dos serviços
```json
[
  {
    "healthy": true,
    "info": {
      "description": "GoTrue is a user registration and authentication API",
      "name": "GoTrue",
      "version": "v2.201.0"
    },
    "name": "auth",
    "status": "ACTIVE_HEALTHY"
  },
  {
    "healthy": true,
    "name": "db",
    "status": "ACTIVE_HEALTHY"
  },
  {
    "healthy": true,
    "name": "pooler",
    "status": "ACTIVE_HEALTHY"
  },
  {
    "healthy": true,
    "info": {
      "connected_cluster": 0,
      "db_connected": false,
      "healthy": true,
      "node": "realtime@2600:1f18:67fc:ac01:13fc:1eae:9dd9:fcfe",
      "region": "us-east-1",
      "replication_connected": false
    },
    "name": "realtime",
    "status": "ACTIVE_HEALTHY"
  },
  {
    "healthy": true,
    "info": {
      "db_schema": "public,graphql_public"
    },
    "name": "rest",
    "status": "ACTIVE_HEALTHY"
  },
  {
    "healthy": true,
    "name": "storage",
    "status": "ACTIVE_HEALTHY"
  }
]
```
