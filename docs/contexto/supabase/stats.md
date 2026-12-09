# Métricas (voláteis — mudam sem alteração de schema)

Valores aproximados de propósito, para não gerar commits a cada coleta. Fora de `snapshot.json`; o bruto está em `stats.json`.

## Banco

| métrica | valor |
|---|---|
| tamanho | 102.4 MB |
| schema public | 56.6 MB |


## Tabelas (ordenadas por tamanho)

| tabela | linhas (~) | total | heap | índices | linhas mortas (~) | seq scans (~) | idx scans (~) | último autovacuum |
|---|---|---|---|---|---|---|---|---|
| public.performance_metrics | ~83.3k | 30.2 MB | 22.4 MB | 7.7 MB | 0 | ~90 | ~30 | 2026-12-07 |
| public.rate_limit_logs | ~24.3k | 7.3 MB | 3.1 MB | 4.1 MB | ~40 | ~40 | ~47.6k | 2026-12-08 |
| public.client_errors | ~3.1k | 4.8 MB | 3.8 MB | 960.0 KB | ~40 | ~230 | ~1.5k | 2026-12-07 |
| public.login_attempts | ~3k | 1.8 MB | 952.0 KB | 808.0 KB | ~90 | ~40 | ~340 | 2026-12-08 |
| public.audit_logs | ~640 | 1.5 MB | 1.1 MB | 416.0 KB | ~170 | ~1.1k | ~10.9k | 2026-12-08 |
| public.notifications | ~870 | 912.0 KB | 600.0 KB | 272.0 KB | ~150 | ~10.3k | ~25.7k | 2026-12-08 |
| public.call_sessions | ~100 | 368.0 KB | 24.0 KB | 304.0 KB | ~30 | ~15k | ~81.6k | 2026-12-08 |
| public.call_control_audit_logs | ~100 | 344.0 KB | 208.0 KB | 96.0 KB | ~60 | ~100 | 8 | 2026-12-08 |
| public.account_lockouts | ~500 | 296.0 KB | 72.0 KB | 184.0 KB | ~40 | ~1.4k | ~8.9k | 2026-12-08 |
| public.contacts | ~100 | 264.0 KB | 24.0 KB | 200.0 KB | ~50 | ~56.7k | ~4.6k | 2026-12-07 |
| public.kb_articles | 0 | 192.0 KB | 8.0 KB | 160.0 KB | ~30 | ~700 | ~90 | 2026-12-07 |
| public.voip_trunk_health_checks | ~310 | 168.0 KB | 40.0 KB | 96.0 KB | 0 | ~1.6k | ~460 |  |
| public.voip_trunk_usage_metrics | 3 | 160.0 KB | 8.0 KB | 144.0 KB | 0 | ~1.1k | 0 |  |
| public.call_alerts | ~240 | 152.0 KB | 56.0 KB | 64.0 KB | 0 | ~21.4k | ~67.2k |  |
| public.call_quality_metrics | 0 | 144.0 KB | 8.0 KB | 112.0 KB | ~50 | ~28.1k | ~4.2k | 2026-12-08 |
| public.conversations | 1 | 144.0 KB | 8.0 KB | 128.0 KB | 3 | ~6k | ~1.8k |  |
| public.cadence_enrollments | 0 | 128.0 KB | 8.0 KB | 96.0 KB | ~10 | ~6.3k | ~300 | 2026-12-08 |
| public.coaching_assignments | 4 | 128.0 KB | 8.0 KB | 80.0 KB | ~20 | ~660 | ~30 | 2026-12-07 |
| public.deals | ~100 | 128.0 KB | 16.0 KB | 80.0 KB | 3 | ~3.8k | ~20 |  |
| public.dialer_queue | 0 | 128.0 KB | 8.0 KB | 96.0 KB | ~30 | ~3.8k | ~2.3k | 2026-12-08 |
| public.user_roles | 5 | 120.0 KB | 8.0 KB | 80.0 KB | ~20 | ~8.8M | 8 | 2026-12-08 |
| public.conversation_messages | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~40 | ~860 | 7 | 2026-12-08 |
| public.crm_sync_queue | 0 | 112.0 KB | 0 B | 88.0 KB | 0 | ~7.2k | ~1.7k | 2026-12-09 |
| public.dnc_list | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~30 | ~32.7k | ~1.4k | 2026-12-08 |
| public.geo_access_logs | 0 | 112.0 KB | 8.0 KB | 96.0 KB | 6 | ~20 | 6 |  |
| public.hold_events | 0 | 112.0 KB | 8.0 KB | 80.0 KB | 5 | ~21.6k | ~800 | 2026-12-08 |
| public.parked_calls | 0 | 112.0 KB | 8.0 KB | 96.0 KB | 3 | ~50 | ~320 |  |
| public.saved_filters | 0 | 104.0 KB | 8.0 KB | 88.0 KB | 1 | ~20 | ~20 |  |
| public.accounts | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~10 | ~3k | ~160 |  |
| public.chat_sessions | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 0 | ~20 | 1 |  |
| public.consent_records | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 3 | ~10.2k | 0 |  |
| public.learning_completions | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~40 | ~20 | ~800 | 2026-12-07 |
| public.live_assist_signals | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 0 | ~2.6k | ~290 |  |
| public.optimistic_lock_conflicts | ~20 | 96.0 KB | 8.0 KB | 48.0 KB | ~10 | ~11.3k | ~44.8k | 2026-11-29 |
| public.playlist_items | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 2 | ~20 | ~300 |  |
| public.survey_responses | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~10 | ~30 | ~300 |  |
| public.voip_quality_alerts | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~20 | ~370 | ~200 | 2026-12-08 |
| public.webhook_inbox | 0 | 96.0 KB | 8.0 KB | 64.0 KB | 7 | ~1.8k | ~630 | 2026-12-08 |
| public.agent_weekly_stats | 4 | 88.0 KB | 8.0 KB | 48.0 KB | ~50 | ~1.8k | ~2.8k | 2026-12-08 |
| public.data_lake_exports | ~80 | 88.0 KB | 16.0 KB | 32.0 KB | ~40 | ~260 | ~30 | 2026-11-27 |
| public.renewals | 0 | 88.0 KB | 8.0 KB | 56.0 KB | ~20 | ~40 | ~2.5k | 2026-12-07 |
| public.active_sessions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 0 | ~20 | ~10 |  |
| public.agent_shifts | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 2 | ~30 | 7 |  |
| public.agents | 1 | 80.0 KB | 8.0 KB | 32.0 KB | ~50 | ~1.5M | 0 | 2026-12-08 |
| public.cadence_steps | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~50 | ~3k | ~190 | 2026-12-07 |
| public.call_scorecards | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 3 | ~1.1k | ~630 |  |
| public.compliance_rules | 6 | 80.0 KB | 8.0 KB | 32.0 KB | ~10 | ~60 | 1 | 2026-12-08 |
| public.crm_field_suggestions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 0 | ~20 | ~300 |  |
| public.entity_versions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 2 | ~40 | 4 |  |
| public.geo_restrictions | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~20 | ~50 | ~270 | 2026-12-07 |
| public.holidays | ~10 | 80.0 KB | 8.0 KB | 32.0 KB | ~20 | ~3.1k | ~40 | 2026-12-08 |
| public.kb_article_history | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~30 | ~520 | ~40 | 2026-12-07 |
| public.redaction_log | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~50 | ~960 | 4 | 2026-12-05 |
| public.rls_audit_logs | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 5 | ~1.2k | 0 |  |
| public.schema_migrations | ~120 | 80.0 KB | 32.0 KB | 16.0 KB | 0 | ~690 | ~280 |  |
| public.user_profiles | 5 | 80.0 KB | 8.0 KB | 32.0 KB | ~30 | ~1.5M | ~84k | 2026-12-08 |
| public.agent_badges | 0 | 72.0 KB | 8.0 KB | 64.0 KB | 9 | ~30 | ~800 |  |
| public.call_queues | 0 | 72.0 KB | 0 B | 64.0 KB | 0 | ~20 | 0 |  |
| public.agent_status_history | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~30 | ~20 | 0 |  |
| public.bot_conversations | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~20 | 1 |  |
| public.cadence_step_runs | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~40 | ~220 | ~60 | 2026-12-08 |
| public.call_key_moments | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~2.6k | ~300 |  |
| public.call_park_orbits | 1 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~40 | 0 |  |
| public.call_recordings | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~70 | ~300 |  |
| public.calling_hours_config | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~410 | ~35.3k |  |
| public.churn_risk_signals | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~10 | ~120 | ~5.1k |  |
| public.dialer_campaigns | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~20 | ~22.7k | ~10.7k | 2026-12-08 |
| public.geo_settings | 1 | 64.0 KB | 8.0 KB | 16.0 KB | ~30 | ~4.6k | ~20 | 2026-12-07 |
| public.meeting_summaries | 0 | 64.0 KB | 0 B | 56.0 KB | 0 | ~220 | ~2.9k |  |
| public.retencao_execucoes | ~30 | 64.0 KB | 8.0 KB | 16.0 KB | 0 | ~150 | 4 | 2026-12-09 |
| public.scorecard_responses | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~20 | 4 |  |
| public.time_off_requests | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~30 | 5 |  |
| public.voip_trunks | 1 | 64.0 KB | 8.0 KB | 48.0 KB | 7 | ~1.4k | 0 |  |
| public.webhook_secrets | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~40 | ~390 | ~420 | 2026-12-05 |
| public.call_transcripts_searchable | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~20 | ~300 |  |
| public.deal_pipeline_snapshots | ~10 | 56.0 KB | 8.0 KB | 16.0 KB | ~20 | ~2.9k | ~2.1k | 2026-12-08 |
| public.index_drop_audit | ~40 | 56.0 KB | 8.0 KB | 40.0 KB | 0 | ~20 | 0 |  |
| public.shift_swap_suggestions | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~20 | ~1.6k |  |
| public.user_preferences | 0 | 56.0 KB | 8.0 KB | 32.0 KB | 4 | ~1.5k | ~940 | 2026-12-08 |
| public.agent_goals | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 3 | ~2.6k | 1 |  |
| public.agent_ring_settings | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | ~30 | 0 |  |
| public.bitrix_departments | 0 | 48.0 KB | 8.0 KB | 16.0 KB | ~40 | ~1.6k | ~50 | 2026-12-08 |
| public.cadences | 0 | 48.0 KB | 8.0 KB | 16.0 KB | ~10 | ~7.2k | ~420 | 2026-12-08 |
| public.call_playlists | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 5 | ~40 | 7 |  |
| public.call_summaries | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~20 | ~2.8k | ~418.5k |  |
| public.compliance_settings | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~20 | ~31.7k |  |
| public.contact_alerts | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~51.8k |  |
| public.contact_interactions | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~460 | ~300 |  |
| public.learning_modules | 0 | 48.0 KB | 8.0 KB | 16.0 KB | ~50 | ~470 | ~350 | 2026-12-05 |
| public.scheduled_callbacks | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~29k |  |
| public.scorecard_criteria | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 3 | ~20 | 6 |  |
| public.agent_skills | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | 0 |  |
| public.agent_trunk_assignments | 0 | 40.0 KB | 0 B | 40.0 KB | 0 | ~480 | ~800 |  |
| public.blocked_access_logs | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~20 |  |
| public.call_transcriptions | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~30 | ~1.2k |  |
| public.call_translations | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~2.8k |  |
| public.contact_engagement_patterns | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~2.7k | 0 |  |
| public.dialer_favorites | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~5.6k |  |
| public.email_tickets | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | 1 |  |
| public.fraud_signals | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~30 | ~300 |  |
| public.kb_article_views | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | 1 |  |
| public.objection_library | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~30 | 0 |  |
| public.ring_groups | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | 0 |  |
| public.tracker_matches | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~290 |  |
| public.user_passkeys | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~120 |  |
| public.webhook_flush_metrics | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~30 | ~2.5k |  |
| public.agent_devices | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~680 | 1 |  |
| public.badges | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~20 | ~130 | ~10 |  |
| public.battle_card_triggers | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 1 |  |
| public.call_queue_members | 0 | 32.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~800 |  |
| public.call_records | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~10 | 0 |  |
| public.coaching_timestamps | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~290 |  |
| public.consent_history | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 0 |  |
| public.deal_revenue_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 3 |  |
| public.email_verification_tokens | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~270 | ~10 |  |
| public.goal_violations | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 0 |  |
| public.kb_categories | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 0 |  |
| public.live_sentiment_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~300 |  |
| public.password_reset_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~270 | 0 |  |
| public.password_reset_tokens | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~270 | ~20 |  |
| public.queue_audio_prompts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 0 |  |
| public.queue_skill_requirements | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 0 |  |
| public.rate_limit_alerts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~30 |  |
| public.rh_colaboradores_espelho | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 3 | 0 |  |
| public.ring_group_members | 0 | 32.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~800 |  |
| public.scorecard_templates | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~30 | 5 |  |
| public.success_plans | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 1 |  |
| public.surveys | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 6 | ~120 | ~20 |  |
| public.system_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~20 | ~10 |  |
| public.toll_free_numbers | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 0 |  |
| public.user_allowed_ips | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~10 |  |
| public.user_mfa_settings | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~38.5k |  |
| public.virtual_fax | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 0 |  |
| public.voice_prints | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~24.1k | ~20 |  |
| public.voip_recommendation_actions | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 5 |  |
| public.webauthn_challenges | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~10 |  |
| public.account_journey_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 2 |  |
| public.ai_call_triage | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 2 | 0 |  |
| public.barge_in_sessions | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~11.7k | ~290 |  |
| public.call_analyses | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~30 | ~290 |  |
| public.coaching_recommendations | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~800 |  |
| public.cultural_hints | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.customer_journey_stages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.ip_whitelist | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.manager_alerts | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~290 |  |
| public.notification_preferences | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~24.7k |  |
| public.permissions | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~30 | 2 |  |
| public.queue_items | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 9 | 0 |  |
| public.queue_metrics_settings | 0 | 24.0 KB | 8.0 KB | 16.0 KB | 0 | ~5.2k | 0 |  |
| public.rate_limit_settings | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~25.2k | 1 |  |
| public.role_permissions | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | ~30 | 0 |  |
| public.routing_rules | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.skills | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.sla_policies | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~170 |  |
| public.success_plan_milestones | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.topic_detections | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~290 |  |
| public.user_ip_restrictions | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~20 |  |
| public.whisper_messages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~5.9k | ~290 |  |
| public.battle_cards | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.bitrix_users | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.call_flows | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 1 |  |
| public.dashboard_goals | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~2.6k | 0 |  |
| public.dnc_import_logs | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.hot_desking_stations | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.migration_rollbacks | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~10 | 0 |  |
| public.number_porting_requests | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.rh_colaboradores_espelho_estado | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | 1 | 0 |  |
| public.security_alerts | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~180 | 0 |  |
| public.shift_templates | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.topic_trends | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.trackers | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.video_conferences | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.voicemail_messages | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.hold_alert_settings | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | ~5.9k | 1 |  |
| public.voip_monitoring_settings | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |


## Índices nunca usados (candidatos a remoção; ignore PK/UNIQUE)

| índice | tabela | tamanho |
|---|---|---|
| idx_client_errors_open | public.client_errors | 152.0 KB |
| idx_client_errors_route_trgm | public.client_errors | 216.0 KB |
| idx_perf_metrics_created_at | public.performance_metrics | 3.3 MB |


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
| postgres | ~400 | ~2.3M | 5807.72 | `SELECT schema, "table", column_name, grantee, string_agg(privilege_type, $1 ORDER BY privilege_type) AS privileges FROM ( SELECT n.nspname AS schema, c.relname AS "table", a.attname AS column_name, COALESCE(g.rolname, $2` |
| authenticator | ~710 | ~552.2k | 778.80 | `SELECT name FROM pg_timezone_names` |
| authenticated | ~84.1k | ~542.7k | 6.45 | `WITH pgrst_source AS (INSERT INTO "public"."performance_metrics"("metric_name", "metric_value", "navigation_type", "rating", "url", "user_agent", "user_id") SELECT "pgrst_body"."metric_name", "pgrst_body"."metric_value",` |
| service_role | ~25.1k | ~517.8k | 20.60 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_ip_address", "_endpoint", "_user_id" FROM json_to_record(pgrst_payload.json_data) AS _("_ip_address" tex` |
| authenticated | ~26.1k | ~483.2k | 18.55 | `WITH pgrst_source AS ( SELECT "public"."contacts".* FROM "public"."contacts" ORDER BY "public"."contacts"."updated_at" DESC , "public"."contacts"."id" DESC LIMIT $1 OFFSET $2 ) , pgrst_source_count AS (SELECT $3 FROM "pu` |
| postgres | ~21k | ~349.4k | 16.66 | `SELECT net.http_post( url := public.edge_function_url($1), headers := jsonb_build_object( $2, $3, $4, $5 \|\| ( SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = $6 ) ), body := jsonb_build_object($7, $8) )` |
| postgres | ~300 | ~273.6k | 911.96 | `SELECT public.check_cron_health()` |
| postgres | 2 | ~264.9k | 132452.35 | `SELECT count(*) FROM information_schema.column_privileges cp WHERE grantee NOT IN ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) AND NOT EXISTS (SELECT $16 FROM information_schema.role_table_grants g WHERE g.table_` |
| postgres | 2 | ~263k | 131503.84 | `SELECT table_schema, table_name, column_name, grantee, privilege_type FROM information_schema.column_privileges cp WHERE grantee NOT IN ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) AND NOT EXISTS (SELECT $16 FROM` |
| authenticated | ~27.8k | ~190k | 6.83 | `WITH pgrst_source AS ( SELECT "public"."call_alerts".* FROM "public"."call_alerts" ORDER BY "public"."call_alerts"."created_at" DESC LIMIT $1 OFFSET $2 ) SELECT $3::bigint AS total_result_set, pg_catalog.count(_postgrest` |
| authenticated | ~3.3k | ~171.4k | 52.22 | `WITH pgrst_source AS (INSERT INTO "public"."client_errors"("correlation_id", "error_type", "message", "route", "stack", "user_agent", "user_id") SELECT "pgrst_body"."correlation_id", "pgrst_body"."error_type", "pgrst_bod` |
| authenticator | ~710 | ~162.2k | 228.42 | `WITH -- Recursively get the base types of domains base_types AS ( WITH RECURSIVE recurse AS ( SELECT oid, typbasetype, typnamespace AS base_namespace, COALESCE(NULLIF(typbasetype, $2), oid) AS base_type FROM pg_type UNIO` |
| authenticated | ~5.8k | ~149.4k | 25.66 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT "public"."get_call_volume_stats"() pgrst_scalar) pgrst_call) SELECT $3::bigint AS total_result_set, $4 AS page_total, coalesce(json_agg(_postgrest_t.pgrst` |
| postgres | 1 | ~117.3k | 117288.34 | `SELECT table_schema, table_name, column_name, grantee, privilege_type FROM information_schema.column_privileges cp WHERE grantee NOT IN ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) AND table_schema NOT IN ($16,$1` |
| authenticated | ~5.8k | ~113.6k | 19.51 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT "public"."get_queue_stats"() pgrst_scalar) pgrst_call) SELECT $3::bigint AS total_result_set, $4 AS page_total, coalesce(json_agg(_postgrest_t.pgrst_scala` |


## Conexões
| usuário | estado | n |
|---|---|---|
| authenticator | idle | 11 |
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
      "db_connected": false,
      "healthy": true,
      "node": "realtime@2600:1f1c:c90:ad01:1ba2:cb76:1342:8619",
      "region": "us-west-1",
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
