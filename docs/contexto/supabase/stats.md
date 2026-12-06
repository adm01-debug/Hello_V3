# Métricas (voláteis — mudam sem alteração de schema)

Valores aproximados de propósito, para não gerar commits a cada coleta. Fora de `snapshot.json`; o bruto está em `stats.json`.

## Banco

| métrica | valor |
|---|---|
| tamanho | 82.9 MB |
| schema public | 42.1 MB |


## Tabelas (ordenadas por tamanho)

| tabela | linhas (~) | total | heap | índices | linhas mortas (~) | seq scans (~) | idx scans (~) | último autovacuum |
|---|---|---|---|---|---|---|---|---|
| public.performance_metrics | ~62.6k | 23.0 MB | 17.1 MB | 5.8 MB | 0 | ~70 | ~30 | 2026-12-05 |
| public.rate_limit_logs | ~14.9k | 5.0 MB | 2.4 MB | 2.5 MB | ~60 | ~40 | ~30.9k | 2026-12-04 |
| public.client_errors | ~1.5k | 2.4 MB | 1.9 MB | 504.0 KB | ~160 | ~230 | ~1.3k | 2026-12-04 |
| public.login_attempts | ~1.3k | 784.0 KB | 320.0 KB | 424.0 KB | ~250 | ~40 | ~150 | 2026-12-05 |
| public.audit_logs | ~340 | 680.0 KB | 344.0 KB | 296.0 KB | ~100 | ~860 | ~8.2k | 2026-12-06 |
| public.notifications | ~510 | 616.0 KB | 360.0 KB | 216.0 KB | ~20 | ~9.9k | ~14k | 2026-12-06 |
| public.call_sessions | ~100 | 368.0 KB | 24.0 KB | 304.0 KB | ~30 | ~10.4k | ~56k | 2026-12-06 |
| public.call_control_audit_logs | ~100 | 312.0 KB | 176.0 KB | 96.0 KB | 0 | ~50 | 8 | 2026-12-06 |
| public.contacts | ~100 | 264.0 KB | 24.0 KB | 200.0 KB | ~40 | ~35.7k | ~3.8k | 2026-12-05 |
| public.kb_articles | 0 | 192.0 KB | 8.0 KB | 160.0 KB | ~10 | ~590 | ~90 | 2026-12-06 |
| public.account_lockouts | ~210 | 168.0 KB | 32.0 KB | 96.0 KB | ~80 | ~1.4k | ~4.2k | 2026-12-05 |
| public.voip_trunk_usage_metrics | 3 | 160.0 KB | 8.0 KB | 144.0 KB | 0 | ~880 | 0 |  |
| public.call_quality_metrics | 0 | 144.0 KB | 8.0 KB | 112.0 KB | ~20 | ~20.2k | ~2.1k | 2026-12-06 |
| public.conversations | 1 | 144.0 KB | 8.0 KB | 128.0 KB | 3 | ~3.1k | ~1.8k |  |
| public.cadence_enrollments | 0 | 128.0 KB | 8.0 KB | 96.0 KB | ~20 | ~5.1k | ~300 | 2026-12-06 |
| public.coaching_assignments | 4 | 128.0 KB | 8.0 KB | 80.0 KB | ~20 | ~530 | ~30 | 2026-12-06 |
| public.deals | ~100 | 128.0 KB | 16.0 KB | 80.0 KB | 3 | ~2.7k | ~20 |  |
| public.dialer_queue | 0 | 120.0 KB | 0 B | 96.0 KB | 0 | ~2.9k | ~1.7k | 2026-12-06 |
| public.user_roles | 5 | 120.0 KB | 8.0 KB | 80.0 KB | ~50 | ~4.6M | 8 | 2026-12-06 |
| public.call_alerts | ~50 | 112.0 KB | 16.0 KB | 64.0 KB | 0 | ~20 | ~58.1k |  |
| public.conversation_messages | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~40 | ~680 | 7 | 2026-12-06 |
| public.dnc_list | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~40 | ~21k | ~1.2k | 2026-12-06 |
| public.geo_access_logs | 0 | 112.0 KB | 8.0 KB | 96.0 KB | 6 | ~20 | 6 |  |
| public.parked_calls | 0 | 112.0 KB | 8.0 KB | 96.0 KB | 3 | ~50 | ~230 |  |
| public.saved_filters | 0 | 104.0 KB | 8.0 KB | 88.0 KB | 1 | ~10 | ~20 |  |
| public.accounts | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~10 | ~2k | ~110 |  |
| public.chat_sessions | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 0 | ~20 | 1 |  |
| public.consent_records | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 3 | ~6.8k | 0 |  |
| public.hold_events | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~40 | ~16k | ~60 | 2026-12-05 |
| public.learning_completions | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~30 | ~20 | ~650 | 2026-12-05 |
| public.live_assist_signals | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 0 | ~1.7k | ~210 |  |
| public.optimistic_lock_conflicts | ~20 | 96.0 KB | 8.0 KB | 48.0 KB | 2 | ~11.3k | ~26.2k | 2026-11-29 |
| public.playlist_items | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 2 | ~20 | ~210 |  |
| public.survey_responses | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~10 | ~30 | ~210 |  |
| public.voip_quality_alerts | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~30 | ~130 | ~200 | 2026-12-06 |
| public.webhook_inbox | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~20 | ~1.3k | ~500 | 2026-12-06 |
| public.agent_weekly_stats | 4 | 88.0 KB | 8.0 KB | 48.0 KB | ~50 | ~1.5k | ~2.3k | 2026-12-06 |
| public.data_lake_exports | ~50 | 88.0 KB | 16.0 KB | 32.0 KB | ~30 | ~260 | ~30 | 2026-11-27 |
| public.renewals | 0 | 88.0 KB | 8.0 KB | 56.0 KB | ~20 | ~30 | ~1.7k | 2026-12-06 |
| public.active_sessions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 0 | ~20 | ~10 |  |
| public.agent_shifts | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 2 | ~20 | 7 |  |
| public.agents | 1 | 80.0 KB | 8.0 KB | 32.0 KB | ~10 | ~1M | 0 | 2026-12-06 |
| public.cadence_steps | 0 | 80.0 KB | 8.0 KB | 48.0 KB | 2 | ~2.4k | ~190 | 2026-12-06 |
| public.call_scorecards | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 3 | ~840 | ~490 |  |
| public.compliance_rules | 6 | 80.0 KB | 8.0 KB | 32.0 KB | ~40 | ~60 | 1 | 2026-12-06 |
| public.crm_field_suggestions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 0 | ~20 | ~210 |  |
| public.dialer_campaigns | 0 | 80.0 KB | 16.0 KB | 32.0 KB | ~30 | ~16.6k | ~10.7k | 2026-12-06 |
| public.entity_versions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 2 | ~30 | 4 |  |
| public.geo_restrictions | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~30 | ~50 | ~230 | 2026-12-05 |
| public.holidays | ~10 | 80.0 KB | 8.0 KB | 32.0 KB | ~20 | ~2.5k | ~40 | 2026-12-06 |
| public.kb_article_history | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~10 | ~450 | ~40 | 2026-12-06 |
| public.redaction_log | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~10 | ~730 | 4 | 2026-12-05 |
| public.rls_audit_logs | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 5 | ~910 | 0 |  |
| public.user_profiles | 5 | 80.0 KB | 8.0 KB | 32.0 KB | ~20 | ~1M | ~51.4k | 2026-12-06 |
| public.agent_badges | 0 | 72.0 KB | 8.0 KB | 64.0 KB | 9 | ~30 | ~660 |  |
| public.call_queues | 0 | 72.0 KB | 0 B | 64.0 KB | 0 | ~20 | 0 |  |
| public.crm_sync_queue | 0 | 72.0 KB | 0 B | 48.0 KB | 0 | ~5.8k | ~1.4k | 2026-12-06 |
| public.schema_migrations | ~50 | 72.0 KB | 24.0 KB | 16.0 KB | 0 | ~470 | ~230 |  |
| public.bot_conversations | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~20 | 1 |  |
| public.cadence_step_runs | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~20 | ~180 | ~50 | 2026-12-06 |
| public.call_key_moments | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~1.7k | ~220 |  |
| public.call_park_orbits | 1 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~40 | 0 |  |
| public.call_recordings | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~70 | ~210 |  |
| public.calling_hours_config | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~30 | ~360 | ~23k |  |
| public.churn_risk_signals | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~10 | ~60 | ~3.4k |  |
| public.geo_settings | 1 | 64.0 KB | 8.0 KB | 16.0 KB | 6 | ~1.8k | ~20 | 2026-12-06 |
| public.meeting_summaries | 0 | 64.0 KB | 0 B | 56.0 KB | 0 | ~180 | ~1.9k |  |
| public.retencao_execucoes | ~20 | 64.0 KB | 8.0 KB | 16.0 KB | ~10 | ~80 | 4 | 2026-12-06 |
| public.scorecard_responses | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~20 | 4 |  |
| public.time_off_requests | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~30 | 5 |  |
| public.voip_trunk_health_checks | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~620 | 1 |  |
| public.voip_trunks | 1 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~50 | 0 |  |
| public.webhook_secrets | 0 | 64.0 KB | 8.0 KB | 32.0 KB | 9 | ~290 | ~350 | 2026-12-05 |
| public.call_transcripts_searchable | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~20 | ~210 |  |
| public.deal_pipeline_snapshots | ~10 | 56.0 KB | 8.0 KB | 16.0 KB | ~30 | ~2.6k | ~1.2k | 2026-12-06 |
| public.index_drop_audit | ~40 | 56.0 KB | 8.0 KB | 40.0 KB | 0 | ~20 | 0 |  |
| public.shift_swap_suggestions | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~20 | ~1.3k |  |
| public.user_preferences | 0 | 56.0 KB | 8.0 KB | 32.0 KB | ~40 | ~320 | ~810 | 2026-12-04 |
| public.agent_goals | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 3 | ~1.7k | 1 |  |
| public.agent_ring_settings | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | ~30 | 0 |  |
| public.bitrix_departments | 0 | 48.0 KB | 8.0 KB | 16.0 KB | ~40 | ~1.3k | ~50 | 2026-12-06 |
| public.cadences | 0 | 48.0 KB | 8.0 KB | 16.0 KB | ~20 | ~5.8k | ~420 | 2026-12-06 |
| public.call_playlists | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 5 | ~30 | 7 |  |
| public.call_summaries | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~20 | ~2k | ~271.3k |  |
| public.compliance_settings | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~20 | ~20k |  |
| public.contact_alerts | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~33.3k |  |
| public.contact_interactions | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~420 | ~220 |  |
| public.learning_modules | 0 | 48.0 KB | 8.0 KB | 16.0 KB | ~10 | ~360 | ~310 | 2026-12-05 |
| public.scheduled_callbacks | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~23.1k |  |
| public.scorecard_criteria | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 3 | ~20 | 6 |  |
| public.agent_skills | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | 0 |  |
| public.agent_trunk_assignments | 0 | 40.0 KB | 0 B | 40.0 KB | 0 | ~200 | ~650 |  |
| public.blocked_access_logs | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~20 |  |
| public.call_transcriptions | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~1.1k |  |
| public.call_translations | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~1.9k |  |
| public.contact_engagement_patterns | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~1.8k | 0 |  |
| public.dialer_favorites | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~3.6k |  |
| public.email_tickets | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | 1 |  |
| public.fraud_signals | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~210 |  |
| public.kb_article_views | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | 1 |  |
| public.objection_library | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~30 | 0 |  |
| public.ring_groups | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | 0 |  |
| public.tracker_matches | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~210 |  |
| public.user_passkeys | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~80 |  |
| public.webhook_flush_metrics | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~1.5k |  |
| public.agent_devices | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~380 | 1 |  |
| public.badges | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~20 | ~80 | ~10 |  |
| public.battle_card_triggers | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 1 |  |
| public.call_queue_members | 0 | 32.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~650 |  |
| public.call_records | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 9 | 0 |  |
| public.coaching_timestamps | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~210 |  |
| public.consent_history | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 0 |  |
| public.deal_revenue_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 3 |  |
| public.email_verification_tokens | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~220 | ~10 |  |
| public.goal_violations | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~30 | 0 |  |
| public.kb_categories | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 0 |  |
| public.live_sentiment_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~210 |  |
| public.password_reset_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~220 | 0 |  |
| public.password_reset_tokens | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~220 | ~20 |  |
| public.queue_audio_prompts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 0 |  |
| public.queue_skill_requirements | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 0 |  |
| public.rate_limit_alerts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~30 |  |
| public.ring_group_members | 0 | 32.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~650 |  |
| public.scorecard_templates | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~30 | 5 |  |
| public.success_plans | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 1 |  |
| public.surveys | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 6 | ~70 | ~20 |  |
| public.system_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~20 | ~10 |  |
| public.toll_free_numbers | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 0 |  |
| public.user_allowed_ips | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~10 |  |
| public.user_mfa_settings | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~29.2k |  |
| public.virtual_fax | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 0 |  |
| public.voice_prints | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~14.8k | ~20 |  |
| public.voip_recommendation_actions | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 5 |  |
| public.webauthn_challenges | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~10 |  |
| public.account_journey_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 2 |  |
| public.barge_in_sessions | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~8.4k | ~210 |  |
| public.call_analyses | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~210 |  |
| public.coaching_recommendations | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~650 |  |
| public.cultural_hints | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.customer_journey_stages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.ip_whitelist | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.manager_alerts | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~210 |  |
| public.notification_preferences | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~16.3k |  |
| public.permissions | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~30 | 2 |  |
| public.queue_items | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 6 | 0 |  |
| public.queue_metrics_settings | 0 | 24.0 KB | 8.0 KB | 16.0 KB | 0 | ~1k | 0 |  |
| public.rate_limit_settings | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~15.7k | 1 |  |
| public.role_permissions | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | ~30 | 0 |  |
| public.routing_rules | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.skills | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.sla_policies | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 3 |  |
| public.success_plan_milestones | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.topic_detections | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~210 |  |
| public.user_ip_restrictions | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~20 |  |
| public.whisper_messages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~4.2k | ~210 |  |
| public.battle_cards | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.bitrix_users | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.call_flows | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 1 |  |
| public.dashboard_goals | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~1.7k | 0 |  |
| public.dnc_import_logs | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.hot_desking_stations | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.migration_rollbacks | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~10 | 0 |  |
| public.number_porting_requests | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.security_alerts | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~140 | 0 |  |
| public.shift_templates | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.topic_trends | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.trackers | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.video_conferences | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.voicemail_messages | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.hold_alert_settings | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | ~4.2k | 1 |  |
| public.voip_monitoring_settings | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |


## Índices nunca usados (candidatos a remoção; ignore PK/UNIQUE)

| índice | tabela | tamanho |
|---|---|---|
| idx_client_errors_open | public.client_errors | 88.0 KB |
| idx_client_errors_route_trgm | public.client_errors | 88.0 KB |
| idx_perf_metrics_created_at | public.performance_metrics | 2.5 MB |


## Storage

| bucket | objetos (~) | tamanho |
|---|---|---|
| data-lake-exports | 4 | 81.0 KB |


## Auth (agregados)

| métrica | valor |
|---|---|
| usuários (~) | ~10 |
| confirmados (~) | 8 |
| criados últimos 30d (~) | 8 |

| provider | usuários (~) |
|---|---|
| email | ~10 |
| google | 1 |


## Consultas mais custosas (pg_stat_statements, desde o último reset)
| role | chamadas (~) | total ms (~) | média ms | query |
|---|---|---|---|---|
| postgres | ~400 | ~2.3M | 5801.11 | `SELECT schema, "table", column_name, grantee, string_agg(privilege_type, $1 ORDER BY privilege_type) AS privileges FROM ( SELECT n.nspname AS schema, c.relname AS "table", a.attname AS column_name, COALESCE(g.rolname, $2` |
| authenticator | ~690 | ~543k | 783.55 | `SELECT name FROM pg_timezone_names` |
| service_role | ~15.7k | ~328k | 20.88 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_ip_address", "_endpoint", "_user_id" FROM json_to_record(pgrst_payload.json_data) AS _("_ip_address" tex` |
| authenticated | ~64.4k | ~321.2k | 4.99 | `WITH pgrst_source AS (INSERT INTO "public"."performance_metrics"("metric_name", "metric_value", "navigation_type", "rating", "url", "user_agent", "user_id") SELECT "pgrst_body"."metric_name", "pgrst_body"."metric_value",` |
| authenticated | ~16.8k | ~292.6k | 17.46 | `WITH pgrst_source AS ( SELECT "public"."contacts".* FROM "public"."contacts" ORDER BY "public"."contacts"."updated_at" DESC , "public"."contacts"."id" DESC LIMIT $1 OFFSET $2 ) , pgrst_source_count AS (SELECT $3 FROM "pu` |
| postgres | 2 | ~264.9k | 132452.35 | `SELECT count(*) FROM information_schema.column_privileges cp WHERE grantee NOT IN ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) AND NOT EXISTS (SELECT $16 FROM information_schema.role_table_grants g WHERE g.table_` |
| postgres | 2 | ~263k | 131503.84 | `SELECT table_schema, table_name, column_name, grantee, privilege_type FROM information_schema.column_privileges cp WHERE grantee NOT IN ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) AND NOT EXISTS (SELECT $16 FROM` |
| postgres | ~15.6k | ~232k | 14.90 | `SELECT net.http_post( url := public.edge_function_url($1), headers := jsonb_build_object( $2, $3, $4, $5 \|\| ( SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = $6 ) ), body := jsonb_build_object($7, $8) )` |
| postgres | ~240 | ~200.4k | 841.95 | `SELECT public.check_cron_health()` |
| authenticator | ~690 | ~159.7k | 230.06 | `WITH -- Recursively get the base types of domains base_types AS ( WITH RECURSIVE recurse AS ( SELECT oid, typbasetype, typnamespace AS base_namespace, COALESCE(NULLIF(typbasetype, $2), oid) AS base_type FROM pg_type UNIO` |
| postgres | 1 | ~117.3k | 117288.34 | `SELECT table_schema, table_name, column_name, grantee, privilege_type FROM information_schema.column_privileges cp WHERE grantee NOT IN ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) AND table_schema NOT IN ($16,$1` |
| postgres | ~400 | ~107.7k | 268.48 | `SELECT e.extname AS name, e.extversion AS version, n.nspname AS schema, (SELECT default_version FROM pg_available_extensions a WHERE a.name = e.extname) AS available_version FROM pg_extension e JOIN pg_namespace n ON n.o` |
| postgres | ~400 | ~93.3k | 232.63 | `SELECT n.nspname AS schema, c.relname AS "table", a.attnum AS position, a.attname AS name, format_type(a.atttypid, a.atttypmod) AS type, NOT a.attnotnull AS nullable, pg_get_expr(d.adbin, d.adrelid) AS "default", NULLIF(` |
| authenticated | ~4.1k | ~89.7k | 21.62 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT "public"."get_call_volume_stats"() pgrst_scalar) pgrst_call) SELECT $3::bigint AS total_result_set, $4 AS page_total, coalesce(json_agg(_postgrest_t.pgrst` |
| postgres | ~5.7k | ~88.8k | 15.49 | `SELECT net.http_post( url := $1, headers := jsonb_build_object( $2, $3, $4, $5 \|\| ( SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = $6 ) ), body := jsonb_build_object($7, $8) )` |


## Conexões
| usuário | estado | n |
|---|---|---|
| authenticator | idle | 11 |
| pgbouncer | idle | 1 |
| postgres | active | 1 |
| postgres | idle | 1 |
| supabase_admin | idle | 2 |
| supabase_admin |  | 1 |
