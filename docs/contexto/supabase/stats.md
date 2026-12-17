# Métricas (voláteis — mudam sem alteração de schema)

Valores aproximados de propósito, para não gerar commits a cada coleta. Fora de `snapshot.json`; o bruto está em `stats.json`.

## Banco

| métrica | valor |
|---|---|
| tamanho | 166.3 MB |
| schema public | 114.9 MB |


## Tabelas (ordenadas por tamanho)

| tabela | linhas (~) | total | heap | índices | linhas mortas (~) | seq scans (~) | idx scans (~) | último autovacuum |
|---|---|---|---|---|---|---|---|---|
| public.call_quality_metrics | 0 | 42.8 MB | 20.8 MB | 21.9 MB | 0 | ~37.4k | ~6.4k | 2026-12-15 |
| public.performance_metrics | ~100.3k | 35.4 MB | 26.2 MB | 9.1 MB | 0 | ~110 | ~60 | 2026-12-12 |
| public.rate_limit_logs | ~8.9k | 9.1 MB | 3.9 MB | 5.2 MB | ~860 | ~50 | ~66.3k | 2026-12-16 |
| public.client_errors | ~4.8k | 7.0 MB | 5.7 MB | 1.3 MB | ~80 | ~230 | ~2k | 2026-12-12 |
| public.audit_logs | ~2.8k | 5.2 MB | 3.9 MB | 1.3 MB | ~140 | ~1.4k | ~20.7k | 2026-12-13 |
| public.login_attempts | ~4.4k | 2.3 MB | 1.1 MB | 1.1 MB | ~110 | ~40 | ~770 | 2026-12-12 |
| public.notifications | ~1.8k | 1.9 MB | 1.3 MB | 568.0 KB | ~380 | ~11.3k | ~42.6k | 2026-12-13 |
| public.voip_trunk_health_checks | ~2.6k | 768.0 KB | 336.0 KB | 392.0 KB | 0 | ~2.3k | ~2.6k | 2026-12-16 |
| public.account_lockouts | ~790 | 400.0 KB | 112.0 KB | 248.0 KB | ~170 | ~1.4k | ~14.1k | 2026-12-13 |
| public.call_control_audit_logs | ~120 | 360.0 KB | 224.0 KB | 96.0 KB | ~70 | ~180 | ~30 | 2026-12-15 |
| public.call_sessions | 0 | 336.0 KB | 8.0 KB | 304.0 KB | ~40 | ~28k | ~106k | 2026-12-13 |
| public.kb_articles | ~20 | 320.0 KB | 40.0 KB | 224.0 KB | 6 | ~810 | ~350 | 2026-12-13 |
| public.contacts | 1 | 256.0 KB | 16.0 KB | 200.0 KB | ~30 | ~80.4k | ~10.7k | 2026-12-13 |
| public.voip_trunk_usage_metrics | 3 | 160.0 KB | 8.0 KB | 144.0 KB | 0 | ~1.8k | 0 |  |
| public.conversations | 1 | 152.0 KB | 8.0 KB | 136.0 KB | 5 | ~9.7k | ~1.8k |  |
| public.call_alerts | 0 | 136.0 KB | 0 B | 112.0 KB | 0 | ~46.7k | ~74.2k | 2026-12-12 |
| public.cadence_enrollments | 0 | 128.0 KB | 8.0 KB | 96.0 KB | ~10 | ~8.9k | ~300 | 2026-12-15 |
| public.coaching_assignments | 4 | 128.0 KB | 8.0 KB | 80.0 KB | ~10 | ~1.1k | ~30 | 2026-12-13 |
| public.dialer_queue | 0 | 120.0 KB | 0 B | 96.0 KB | 0 | ~5.5k | ~3.4k | 2026-12-15 |
| public.index_drop_audit | ~220 | 120.0 KB | 48.0 KB | 40.0 KB | 0 | ~230 | 0 |  |
| public.user_roles | 5 | 120.0 KB | 8.0 KB | 80.0 KB | ~30 | ~14.9M | 8 | 2026-12-13 |
| public.contact_interactions | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~30 | ~990 | ~610 | 2026-12-13 |
| public.conversation_messages | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~20 | ~1.3k | 7 | 2026-12-13 |
| public.crm_sync_queue | 0 | 112.0 KB | 0 B | 88.0 KB | 0 | ~11.2k | ~2.2k | 2026-12-15 |
| public.geo_access_logs | 0 | 112.0 KB | 8.0 KB | 96.0 KB | 6 | ~40 | 6 |  |
| public.hold_events | 0 | 112.0 KB | 8.0 KB | 80.0 KB | 5 | ~27.1k | ~2.7k | 2026-12-15 |
| public.optimistic_lock_conflicts | ~190 | 112.0 KB | 24.0 KB | 48.0 KB | ~10 | ~11.4k | ~64.2k | 2026-11-29 |
| public.parked_calls | 0 | 112.0 KB | 8.0 KB | 96.0 KB | 3 | ~70 | ~680 |  |
| public.deals | 0 | 104.0 KB | 0 B | 80.0 KB | 0 | ~5.2k | ~280 | 2026-12-12 |
| public.dnc_list | 0 | 104.0 KB | 0 B | 80.0 KB | 0 | ~45.1k | ~1.8k | 2026-12-15 |
| public.kb_article_history | ~20 | 104.0 KB | 16.0 KB | 48.0 KB | 6 | ~670 | ~70 | 2026-12-13 |
| public.saved_filters | 0 | 104.0 KB | 8.0 KB | 88.0 KB | 1 | ~40 | ~20 |  |
| public.accounts | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~10 | ~4.2k | ~240 |  |
| public.agent_status_history | 1 | 96.0 KB | 8.0 KB | 48.0 KB | ~40 | ~340 | 0 | 2026-12-13 |
| public.chat_sessions | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 6 | ~40 | ~10 |  |
| public.consent_records | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 3 | ~13.7k | ~200 |  |
| public.data_lake_exports | ~110 | 96.0 KB | 24.0 KB | 32.0 KB | ~70 | ~310 | ~60 | 2026-11-27 |
| public.learning_completions | 0 | 96.0 KB | 8.0 KB | 64.0 KB | 9 | ~40 | ~1.1k | 2026-12-13 |
| public.live_assist_signals | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 1 | ~3.5k | ~660 |  |
| public.playlist_items | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 5 | ~40 | ~660 |  |
| public.survey_responses | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~20 | ~50 | ~860 |  |
| public.voip_quality_alerts | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~10 | ~1.1k | ~200 | 2026-12-13 |
| public.voip_trunks | 2 | 96.0 KB | 8.0 KB | 48.0 KB | ~30 | ~10.9k | ~60 | 2026-12-13 |
| public.webhook_inbox | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~40 | ~3.7k | ~880 | 2026-12-13 |
| public.agent_weekly_stats | 4 | 88.0 KB | 8.0 KB | 48.0 KB | ~50 | ~2.5k | ~3.9k | 2026-12-13 |
| public.webhook_flush_metrics | 0 | 88.0 KB | 8.0 KB | 56.0 KB | ~20 | ~990 | ~3.2k | 2026-12-13 |
| public.active_sessions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 0 | ~40 | ~10 |  |
| public.agent_shifts | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 2 | ~40 | 7 |  |
| public.agents | 1 | 80.0 KB | 8.0 KB | 32.0 KB | ~40 | ~2M | ~80 | 2026-12-13 |
| public.cadence_steps | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~10 | ~4k | ~190 | 2026-12-13 |
| public.call_scorecards | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 3 | ~1.5k | ~1.1k |  |
| public.compliance_rules | 6 | 80.0 KB | 8.0 KB | 32.0 KB | ~50 | ~80 | 1 | 2026-12-13 |
| public.crm_field_suggestions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 1 | ~40 | ~860 |  |
| public.entity_versions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 2 | ~60 | 4 |  |
| public.geo_restrictions | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~40 | ~70 | ~350 | 2026-12-12 |
| public.holidays | ~10 | 80.0 KB | 8.0 KB | 32.0 KB | ~40 | ~4.3k | ~40 | 2026-12-13 |
| public.redaction_log | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~20 | ~1.6k | 4 | 2026-12-12 |
| public.renewals | 0 | 80.0 KB | 0 B | 56.0 KB | 0 | ~100 | ~3.4k | 2026-12-15 |
| public.rls_audit_logs | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 5 | ~1.5k | 0 |  |
| public.schema_migrations | ~120 | 80.0 KB | 32.0 KB | 16.0 KB | 6 | ~1.2k | ~460 |  |
| public.user_profiles | ~10 | 80.0 KB | 8.0 KB | 32.0 KB | ~40 | ~2M | ~121.1k | 2026-12-13 |
| public.agent_badges | 0 | 72.0 KB | 8.0 KB | 64.0 KB | 9 | ~50 | ~1.1k |  |
| public.call_queues | 0 | 72.0 KB | 0 B | 64.0 KB | 0 | ~40 | 0 |  |
| public.retencao_execucoes | ~70 | 72.0 KB | 16.0 KB | 16.0 KB | 6 | ~320 | 5 | 2026-12-15 |
| public.role_permissions | 0 | 72.0 KB | 8.0 KB | 48.0 KB | 0 | ~100 | ~410 | 2026-12-12 |
| public.bot_conversations | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~40 | 3 |  |
| public.cadence_step_runs | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~30 | ~310 | ~70 | 2026-12-13 |
| public.call_key_moments | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 5 | ~3.5k | ~660 |  |
| public.call_park_orbits | 1 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~60 | 0 |  |
| public.call_recordings | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~120 | ~660 |  |
| public.calling_hours_config | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~30 | ~510 | ~48.7k |  |
| public.churn_risk_signals | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~10 | ~220 | ~6.9k |  |
| public.dialer_campaigns | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~20 | ~38.4k | ~10.8k | 2026-12-15 |
| public.geo_settings | 1 | 64.0 KB | 8.0 KB | 16.0 KB | ~30 | ~7.5k | ~20 | 2026-12-13 |
| public.kb_categories | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~10 | ~40 | ~130 |  |
| public.meeting_summaries | 0 | 64.0 KB | 0 B | 56.0 KB | 0 | ~310 | ~4.1k |  |
| public.permissions | 0 | 64.0 KB | 8.0 KB | 32.0 KB | 0 | ~1.4k | ~250 | 2026-12-12 |
| public.rh_colaboradores_espelho | ~20 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~60 | ~1.8k |  |
| public.rh_colaboradores_espelho_estado | 1 | 64.0 KB | 8.0 KB | 16.0 KB | ~20 | ~20 | ~120 | 2026-12-16 |
| public.scorecard_responses | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~40 | 4 |  |
| public.time_off_requests | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~40 | 5 |  |
| public.user_preferences | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~50 | ~12.9k | ~1.2k | 2026-12-12 |
| public.voip_recommendation_actions | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~40 | ~70 | ~50 |  |
| public.webhook_secrets | 0 | 64.0 KB | 8.0 KB | 32.0 KB | 8 | ~620 | ~560 | 2026-12-13 |
| public.call_transcripts_searchable | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~40 | ~660 |  |
| public.deal_pipeline_snapshots | ~20 | 56.0 KB | 8.0 KB | 16.0 KB | ~20 | ~3.4k | ~3.2k | 2026-12-13 |
| public.shift_swap_suggestions | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~40 | ~2.2k |  |
| public.agent_goals | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 3 | ~3.5k | 1 |  |
| public.agent_ring_settings | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | ~50 | 0 |  |
| public.bitrix_departments | 0 | 48.0 KB | 8.0 KB | 16.0 KB | ~40 | ~2k | ~50 | 2026-12-13 |
| public.cadences | 0 | 48.0 KB | 8.0 KB | 16.0 KB | ~10 | ~10k | ~420 | 2026-12-13 |
| public.call_playlists | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 5 | ~60 | 7 |  |
| public.call_summaries | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~20 | ~3.8k | ~489.6k |  |
| public.compliance_settings | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~40 | ~43.7k |  |
| public.contact_alerts | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~40 | ~71.3k |  |
| public.learning_modules | 0 | 48.0 KB | 8.0 KB | 16.0 KB | ~20 | ~720 | ~420 | 2026-12-13 |
| public.scheduled_callbacks | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~40 | ~35.3k |  |
| public.scorecard_criteria | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 3 | ~40 | 6 |  |
| public.agent_skills | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | 0 |  |
| public.agent_trunk_assignments | 0 | 40.0 KB | 0 B | 40.0 KB | 0 | ~790 | ~1.1k |  |
| public.blocked_access_logs | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~20 |  |
| public.call_transcriptions | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~1.6k |  |
| public.call_translations | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~4.1k |  |
| public.contact_engagement_patterns | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~3.7k | ~200 |  |
| public.dialer_favorites | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~7.7k |  |
| public.email_tickets | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | 3 |  |
| public.fraud_signals | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~660 |  |
| public.kb_article_views | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | 3 |  |
| public.objection_library | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~50 | 0 |  |
| public.queue_skill_requirements | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | 8 | 0 |  |
| public.ring_groups | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | 0 |  |
| public.tracker_matches | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~660 |  |
| public.user_passkeys | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~170 |  |
| public.agent_devices | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~1.1k | 1 |  |
| public.badges | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~20 | ~230 | ~10 |  |
| public.battle_card_triggers | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 1 |  |
| public.call_queue_members | 0 | 32.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~1.1k |  |
| public.call_records | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~30 | ~200 |  |
| public.coaching_timestamps | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~660 |  |
| public.consent_history | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~200 |  |
| public.deal_revenue_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~200 |  |
| public.goal_violations | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~60 | 0 |  |
| public.live_sentiment_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~660 |  |
| public.password_reset_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~370 | 0 |  |
| public.queue_audio_prompts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 0 |  |
| public.rate_limit_alerts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~30 |  |
| public.ring_group_members | 0 | 32.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~1.1k |  |
| public.scorecard_templates | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~40 | 5 |  |
| public.success_plans | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 1 |  |
| public.surveys | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 6 | ~220 | ~20 |  |
| public.system_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~40 | ~10 |  |
| public.toll_free_numbers | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 0 |  |
| public.user_allowed_ips | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~10 |  |
| public.user_mfa_settings | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~48.3k |  |
| public.virtual_fax | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 0 |  |
| public.voice_prints | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~33.7k | ~20 |  |
| public.webauthn_challenges | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~10 |  |
| public.account_journey_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 2 |  |
| public.ai_call_triage | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.barge_in_sessions | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~15.2k | ~660 |  |
| public.call_analyses | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~660 |  |
| public.coaching_recommendations | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~1.1k |  |
| public.cultural_hints | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.customer_journey_stages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.ip_whitelist | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.manager_alerts | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~660 |  |
| public.notification_preferences | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~33.4k |  |
| public.queue_items | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~30 | 0 |  |
| public.queue_metrics_settings | 0 | 24.0 KB | 8.0 KB | 16.0 KB | 0 | ~11.2k | 0 |  |
| public.rate_limit_settings | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~35k | 1 |  |
| public.routing_rules | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 2 |  |
| public.skills | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.sla_policies | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~1.3k |  |
| public.success_plan_milestones | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.topic_detections | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~660 |  |
| public.user_ip_restrictions | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~20 |  |
| public.whisper_messages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~7.6k | ~660 |  |
| public.battle_cards | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.bitrix_users | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.call_flows | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 1 |  |
| public.dashboard_goals | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~3.5k | 0 |  |
| public.dnc_import_logs | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.hot_desking_stations | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.migration_rollbacks | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.number_porting_requests | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.security_alerts | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~280 | 0 |  |
| public.shift_templates | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.topic_trends | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.trackers | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.video_conferences | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.voicemail_messages | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.hold_alert_settings | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | ~7.7k | 1 |  |
| public.voip_monitoring_settings | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |


## Índices nunca usados (candidatos a remoção; ignore PK/UNIQUE)

| índice | tabela | tamanho |
|---|---|---|
| idx_client_errors_open | public.client_errors | 224.0 KB |
| idx_client_errors_route_trgm | public.client_errors | 248.0 KB |
| idx_kb_articles_search | public.kb_articles | 88.0 KB |
| idx_notifications_unread_user | public.notifications | 128.0 KB |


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
| postgres | ~80 | ~470.5k | 6190.89 | `SELECT schema, "table", column_name, grantee, string_agg(privilege_type, $1 ORDER BY privilege_type) AS privileges FROM ( SELECT n.nspname AS schema, c.relname AS "table", a.attname AS column_name, COALESCE(g.rolname, $2` |
| postgres | ~20 | ~179.6k | 10567.35 | `insert into public.call_quality_metrics (agent_name, mos_avg, quality_label, created_at) select $1 \|\| (g % $2), ($3 + (g % $4) * $5)::numeric(3,2), $6, now() - (g % $7) * interval $8 from generate_series($9, $10) g` |
| postgres | ~8.6k | ~138.7k | 16.12 | `SELECT net.http_post( url := public.edge_function_url('?'), headers := jsonb_build_object( '?', '?', '?', '?' \|\| ( SELECT decrypted_secret FROM vault.decrypted` |
| postgres | ~100 | ~138k | 1437.27 | `SELECT public.check_cron_health()` |
| service_role | ~1.1k | ~89.5k | 78.00 | `WITH pgrst_source AS (UPDATE "public"."voip_trunks" SET "last_health_checked_at" = "pgrst_body"."last_health_checked_at", "last_health_latency_ms" = "pgrst_body"."last_health_latency_ms", "last_health_status" = "pgrst_bo` |
| postgres | ~80 | ~72.4k | 953.09 | `SELECT jobid, runid, status, start_time, end_time, EXTRACT($2 FROM (end_time - start_time))::numeric(10,2) AS seconds, left(return_message, $3) AS return_message FROM (SELECT *, row_number() OVER (PARTITION BY jobid ORDE` |
| authenticated | ~4.5k | ~45.6k | 10.08 | `WITH pgrst_source AS (INSERT INTO "public"."performance_metrics"("metric_name", "metric_value", "navigation_type", "rating", "url", "user_agent", "user_id") SELECT "pgrst_body"."metric_name", "pgrst_body"."metric_value",` |
| authenticated | ~60 | ~35.9k | 570.41 | `WITH pgrst_source AS ( SELECT "public"."audit_logs".* FROM "public"."audit_logs" ORDER BY "public"."audit_logs"."created_at" DESC LIMIT $1 OFFSET $2 ) SELECT $3::bigint AS total_result_set, pg_catalog.count(_postgrest_t)` |
| authenticated | ~380 | ~28.3k | 73.43 | `WITH pgrst_source AS (INSERT INTO "public"."client_errors"("correlation_id", "error_type", "message", "route", "stack", "user_agent", "user_id") SELECT "pgrst_body"."correlation_id", "pgrst_body"."error_type", "pgrst_bod` |
| service_role | ~2.1k | ~27.7k | 12.96 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_ip_address", "_endpoint", "_user_id" FROM json_to_record(pgrst_payload.json_data) AS _("_ip_address" tex` |
| service_role | ~1.1k | ~24.7k | 21.57 | `WITH pgrst_source AS (INSERT INTO "public"."voip_trunk_health_checks"("error_message", "latency_ms", "reachable", "trunk_id") SELECT "pgrst_body"."error_message", "pgrst_body"."latency_ms", "pgrst_body"."reachable", "pgr` |
| authenticated | ~2.1k | ~24.1k | 11.43 | `WITH pgrst_source AS ( SELECT "public"."optimistic_lock_conflicts"."id" FROM "public"."optimistic_lock_conflicts" WHERE "public"."optimistic_lock_conflicts"."attempted_at" >= $1 LIMIT $2 OFFSET $3 ) , pgrst_source_count ` |
| service_role | ~5.7k | ~23.8k | 4.15 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT "public"."apply_predictive_pacing"() pgrst_scalar) pgrst_call) SELECT $3::bigint AS total_result_set, $4 AS page_total, coalesce(json_agg(_postgrest_t.pgr` |
| postgres | ~80 | ~23.5k | 309.36 | `SELECT e.extname AS name, e.extversion AS version, n.nspname AS schema, (SELECT default_version FROM pg_available_extensions a WHERE a.name = e.extname) AS available_version FROM pg_extension e JOIN pg_namespace n ON n.o` |
| service_role | ~8.6k | ~23.1k | 2.68 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "p_nome", "p_token" FROM json_to_record(pgrst_payload.json_data) AS _("p_nome" text, "p_token" text) LIMIT` |


## Conexões
| usuário | estado | n |
|---|---|---|
| authenticator | idle | 11 |
| pgbouncer | idle | 2 |
| postgres | active | 1 |
| postgres | idle | 1 |
| supabase_admin | active | 1 |
| supabase_admin | idle | 8 |
| supabase_admin |  | 1 |
| supabase_storage_admin | idle | 1 |


## Saúde dos serviços
```json
[
  {
    "healthy": true,
    "info": {
      "description": "GoTrue is a user registration and authentication API",
      "name": "GoTrue",
      "version": "v2.199.0"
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
      "db_connected": true,
      "healthy": true,
      "node": "realtime@2600:1f1c:c90:ad00:e85:4a72:caca:bf91",
      "region": "us-west-1",
      "replication_connected": true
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
