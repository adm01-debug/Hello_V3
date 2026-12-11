# Métricas (voláteis — mudam sem alteração de schema)

Valores aproximados de propósito, para não gerar commits a cada coleta. Fora de `snapshot.json`; o bruto está em `stats.json`.

## Banco

| métrica | valor |
|---|---|
| tamanho | 106.4 MB |
| schema public | 59.8 MB |


## Tabelas (ordenadas por tamanho)

| tabela | linhas (~) | total | heap | índices | linhas mortas (~) | seq scans (~) | idx scans (~) | último autovacuum |
|---|---|---|---|---|---|---|---|---|
| public.performance_metrics | ~83.3k | 30.5 MB | 22.4 MB | 8.0 MB | 0 | ~90 | ~30 | 2026-12-07 |
| public.rate_limit_logs | ~24.3k | 7.5 MB | 3.1 MB | 4.3 MB | ~40 | ~40 | ~50.5k | 2026-12-08 |
| public.client_errors | ~3.5k | 5.2 MB | 4.2 MB | 1008.0 KB | ~60 | ~230 | ~1.6k | 2026-12-07 |
| public.audit_logs | ~1.3k | 3.3 MB | 2.5 MB | 712.0 KB | ~260 | ~1.2k | ~11.5k | 2026-12-09 |
| public.login_attempts | ~3k | 1.8 MB | 952.0 KB | 848.0 KB | ~140 | ~40 | ~390 | 2026-12-08 |
| public.notifications | ~1.2k | 1.2 MB | 832.0 KB | 392.0 KB | ~70 | ~10.4k | ~29.4k | 2026-12-09 |
| public.call_sessions | ~100 | 368.0 KB | 24.0 KB | 304.0 KB | ~20 | ~16.3k | ~87.2k | 2026-12-09 |
| public.account_lockouts | ~550 | 312.0 KB | 80.0 KB | 192.0 KB | ~120 | ~1.4k | ~9.7k | 2026-12-08 |
| public.call_control_audit_logs | ~100 | 312.0 KB | 176.0 KB | 96.0 KB | ~20 | ~110 | 8 | 2026-12-11 |
| public.voip_trunk_health_checks | ~940 | 304.0 KB | 104.0 KB | 168.0 KB | 0 | ~1.7k | ~1.3k |  |
| public.contacts | ~100 | 264.0 KB | 24.0 KB | 200.0 KB | 0 | ~62.4k | ~4.8k | 2026-12-11 |
| public.call_alerts | ~480 | 232.0 KB | 88.0 KB | 112.0 KB | 0 | ~24.5k | ~70.2k |  |
| public.kb_articles | 0 | 192.0 KB | 8.0 KB | 160.0 KB | ~50 | ~720 | ~90 | 2026-12-07 |
| public.voip_trunk_usage_metrics | 3 | 160.0 KB | 8.0 KB | 144.0 KB | 0 | ~1.2k | 0 |  |
| public.conversations | 1 | 152.0 KB | 8.0 KB | 136.0 KB | 5 | ~6.5k | ~1.8k |  |
| public.call_quality_metrics | 0 | 144.0 KB | 8.0 KB | 112.0 KB | ~40 | ~29.6k | ~4.4k | 2026-12-09 |
| public.cadence_enrollments | 0 | 128.0 KB | 8.0 KB | 96.0 KB | ~40 | ~6.5k | ~300 | 2026-12-09 |
| public.coaching_assignments | 4 | 128.0 KB | 8.0 KB | 80.0 KB | ~30 | ~690 | ~30 | 2026-12-07 |
| public.deals | ~100 | 128.0 KB | 16.0 KB | 80.0 KB | 3 | ~3.9k | ~30 |  |
| public.dialer_queue | 0 | 120.0 KB | 0 B | 96.0 KB | 0 | ~3.9k | ~2.4k | 2026-12-11 |
| public.user_roles | 5 | 120.0 KB | 8.0 KB | 80.0 KB | ~10 | ~10.1M | 8 | 2026-12-09 |
| public.conversation_messages | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~20 | ~900 | 7 | 2026-12-09 |
| public.crm_sync_queue | 0 | 112.0 KB | 0 B | 88.0 KB | 0 | ~8.1k | ~1.7k | 2026-12-11 |
| public.dnc_list | 0 | 112.0 KB | 8.0 KB | 80.0 KB | 8 | ~34.6k | ~1.5k | 2026-12-09 |
| public.geo_access_logs | 0 | 112.0 KB | 8.0 KB | 96.0 KB | 6 | ~20 | 6 |  |
| public.hold_events | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~40 | ~22.2k | ~1.4k | 2026-12-08 |
| public.parked_calls | 0 | 112.0 KB | 8.0 KB | 96.0 KB | 3 | ~50 | ~330 |  |
| public.saved_filters | 0 | 104.0 KB | 8.0 KB | 88.0 KB | 1 | ~20 | ~20 |  |
| public.accounts | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~10 | ~3.2k | ~160 |  |
| public.agent_status_history | 1 | 96.0 KB | 8.0 KB | 48.0 KB | ~40 | ~40 | 0 | 2026-12-09 |
| public.chat_sessions | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 6 | ~30 | ~10 |  |
| public.consent_records | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 3 | ~10.8k | 0 |  |
| public.learning_completions | 0 | 96.0 KB | 8.0 KB | 64.0 KB | 6 | ~20 | ~820 | 2026-12-09 |
| public.live_assist_signals | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 0 | ~2.7k | ~310 |  |
| public.optimistic_lock_conflicts | ~20 | 96.0 KB | 8.0 KB | 48.0 KB | ~10 | ~11.4k | ~47.9k | 2026-11-29 |
| public.playlist_items | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 2 | ~20 | ~310 |  |
| public.survey_responses | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~10 | ~30 | ~310 |  |
| public.voip_quality_alerts | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~50 | ~410 | ~200 | 2026-12-08 |
| public.agent_weekly_stats | 4 | 88.0 KB | 8.0 KB | 48.0 KB | 0 | ~1.9k | ~2.9k | 2026-12-11 |
| public.data_lake_exports | ~80 | 88.0 KB | 16.0 KB | 32.0 KB | ~50 | ~270 | ~40 | 2026-11-27 |
| public.renewals | 0 | 88.0 KB | 8.0 KB | 56.0 KB | ~20 | ~40 | ~2.7k | 2026-12-07 |
| public.webhook_inbox | 0 | 88.0 KB | 0 B | 64.0 KB | 0 | ~2k | ~650 | 2026-12-11 |
| public.active_sessions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 0 | ~20 | ~10 |  |
| public.agent_shifts | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 2 | ~30 | 7 |  |
| public.agents | 1 | 80.0 KB | 8.0 KB | 32.0 KB | ~30 | ~1.6M | 0 | 2026-12-09 |
| public.cadence_steps | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~10 | ~3.1k | ~190 | 2026-12-09 |
| public.call_scorecards | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 3 | ~1.1k | ~650 |  |
| public.compliance_rules | 6 | 80.0 KB | 8.0 KB | 32.0 KB | ~40 | ~60 | 1 | 2026-12-08 |
| public.crm_field_suggestions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 0 | ~20 | ~310 |  |
| public.entity_versions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 2 | ~40 | 4 |  |
| public.geo_restrictions | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~20 | ~50 | ~280 | 2026-12-07 |
| public.holidays | ~10 | 80.0 KB | 8.0 KB | 32.0 KB | 6 | ~3.2k | ~40 | 2026-12-10 |
| public.kb_article_history | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~50 | ~540 | ~40 | 2026-12-07 |
| public.redaction_log | 0 | 80.0 KB | 8.0 KB | 48.0 KB | 6 | ~1k | 4 | 2026-12-09 |
| public.rls_audit_logs | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 5 | ~1.2k | 0 |  |
| public.schema_migrations | ~120 | 80.0 KB | 32.0 KB | 16.0 KB | 6 | ~740 | ~290 |  |
| public.user_profiles | 5 | 80.0 KB | 8.0 KB | 32.0 KB | 9 | ~1.5M | ~89.4k | 2026-12-11 |
| public.agent_badges | 0 | 72.0 KB | 8.0 KB | 64.0 KB | 9 | ~30 | ~830 |  |
| public.call_queues | 0 | 72.0 KB | 0 B | 64.0 KB | 0 | ~20 | 0 |  |
| public.bot_conversations | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~20 | 3 |  |
| public.cadence_step_runs | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~20 | ~230 | ~60 | 2026-12-09 |
| public.call_key_moments | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~2.7k | ~320 |  |
| public.call_park_orbits | 1 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~40 | 0 |  |
| public.call_recordings | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~80 | ~310 |  |
| public.calling_hours_config | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~30 | ~420 | ~37.3k |  |
| public.churn_risk_signals | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~10 | ~120 | ~5.4k |  |
| public.dialer_campaigns | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~20 | ~26.5k | ~10.7k | 2026-12-10 |
| public.geo_settings | 1 | 64.0 KB | 8.0 KB | 16.0 KB | ~40 | ~5k | ~20 | 2026-12-07 |
| public.meeting_summaries | 0 | 64.0 KB | 0 B | 56.0 KB | 0 | ~220 | ~3k |  |
| public.retencao_execucoes | ~30 | 64.0 KB | 8.0 KB | 16.0 KB | ~40 | ~160 | 4 | 2026-12-09 |
| public.scorecard_responses | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~20 | 4 |  |
| public.time_off_requests | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~30 | 5 |  |
| public.voip_trunks | 1 | 64.0 KB | 8.0 KB | 48.0 KB | 5 | ~4.3k | 0 |  |
| public.webhook_secrets | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~50 | ~420 | ~430 | 2026-12-05 |
| public.call_transcripts_searchable | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~20 | ~310 |  |
| public.deal_pipeline_snapshots | ~10 | 56.0 KB | 8.0 KB | 16.0 KB | ~30 | ~2.9k | ~2.3k | 2026-12-08 |
| public.index_drop_audit | ~40 | 56.0 KB | 8.0 KB | 40.0 KB | 0 | ~20 | 0 |  |
| public.shift_swap_suggestions | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~20 | ~1.7k |  |
| public.user_preferences | 0 | 56.0 KB | 8.0 KB | 32.0 KB | ~20 | ~3k | ~970 | 2026-12-08 |
| public.agent_goals | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 3 | ~2.7k | 1 |  |
| public.agent_ring_settings | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | ~30 | 0 |  |
| public.bitrix_departments | 0 | 48.0 KB | 8.0 KB | 16.0 KB | 9 | ~1.6k | ~50 | 2026-12-09 |
| public.cadences | 0 | 48.0 KB | 8.0 KB | 16.0 KB | ~30 | ~7.6k | ~420 | 2026-12-08 |
| public.call_playlists | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 5 | ~40 | 7 |  |
| public.call_summaries | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~20 | ~3k | ~441.6k |  |
| public.compliance_settings | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~20 | ~33.5k |  |
| public.contact_alerts | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~54.8k |  |
| public.contact_interactions | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~470 | ~320 |  |
| public.learning_modules | 0 | 48.0 KB | 8.0 KB | 16.0 KB | 3 | ~500 | ~360 | 2026-12-09 |
| public.scheduled_callbacks | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~20 | ~29.9k |  |
| public.scorecard_criteria | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 3 | ~20 | 6 |  |
| public.agent_skills | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | 0 |  |
| public.agent_trunk_assignments | 0 | 40.0 KB | 0 B | 40.0 KB | 0 | ~530 | ~830 |  |
| public.blocked_access_logs | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~20 |  |
| public.call_transcriptions | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~30 | ~1.2k |  |
| public.call_translations | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~3k |  |
| public.contact_engagement_patterns | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~2.9k | 0 |  |
| public.dialer_favorites | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~5.9k |  |
| public.email_tickets | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | 3 |  |
| public.fraud_signals | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~30 | ~310 |  |
| public.kb_article_views | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | 3 |  |
| public.objection_library | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~30 | 0 |  |
| public.ring_groups | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | 0 |  |
| public.tracker_matches | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~310 |  |
| public.user_passkeys | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~130 |  |
| public.webhook_flush_metrics | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~30 | ~2.7k |  |
| public.agent_devices | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~740 | 1 |  |
| public.badges | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~20 | ~140 | ~10 |  |
| public.battle_card_triggers | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 1 |  |
| public.call_queue_members | 0 | 32.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~830 |  |
| public.call_records | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~10 | 0 |  |
| public.coaching_timestamps | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~310 |  |
| public.consent_history | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 0 |  |
| public.deal_revenue_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 3 |  |
| public.email_verification_tokens | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~280 | ~10 |  |
| public.goal_violations | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 0 |  |
| public.kb_categories | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 0 |  |
| public.live_sentiment_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~310 |  |
| public.password_reset_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~280 | 0 |  |
| public.password_reset_tokens | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~280 | ~20 |  |
| public.queue_audio_prompts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 0 |  |
| public.queue_skill_requirements | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 0 |  |
| public.rate_limit_alerts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~30 |  |
| public.rh_colaboradores_espelho | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | 4 | 0 |  |
| public.ring_group_members | 0 | 32.0 KB | 0 B | 32.0 KB | 0 | ~20 | ~830 |  |
| public.scorecard_templates | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~30 | 5 |  |
| public.success_plans | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 1 |  |
| public.surveys | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 6 | ~120 | ~20 |  |
| public.system_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~20 | ~10 |  |
| public.toll_free_numbers | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 0 |  |
| public.user_allowed_ips | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~10 |  |
| public.user_mfa_settings | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~40.1k |  |
| public.virtual_fax | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | 0 |  |
| public.voice_prints | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~25.6k | ~20 |  |
| public.voip_recommendation_actions | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 5 |  |
| public.webauthn_challenges | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~10 |  |
| public.account_journey_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 2 |  |
| public.ai_call_triage | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 3 | 0 |  |
| public.barge_in_sessions | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~12.3k | ~310 |  |
| public.call_analyses | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~30 | ~310 |  |
| public.coaching_recommendations | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~830 |  |
| public.cultural_hints | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.customer_journey_stages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.ip_whitelist | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.manager_alerts | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~310 |  |
| public.notification_preferences | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~26.1k |  |
| public.permissions | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~30 | 2 |  |
| public.queue_items | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | 0 |  |
| public.queue_metrics_settings | 0 | 24.0 KB | 8.0 KB | 16.0 KB | 0 | ~6.5k | 0 |  |
| public.rate_limit_settings | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~26.7k | 1 |  |
| public.role_permissions | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | ~30 | 0 |  |
| public.routing_rules | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 2 |  |
| public.skills | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.sla_policies | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~520 |  |
| public.success_plan_milestones | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.topic_detections | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | ~310 |  |
| public.user_ip_restrictions | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | ~20 | ~20 |  |
| public.whisper_messages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~6.1k | ~310 |  |
| public.battle_cards | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.bitrix_users | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.call_flows | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 1 |  |
| public.dashboard_goals | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~2.7k | 0 |  |
| public.dnc_import_logs | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.hot_desking_stations | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.migration_rollbacks | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.number_porting_requests | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.rh_colaboradores_espelho_estado | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | 1 | 0 |  |
| public.security_alerts | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~190 | 0 |  |
| public.shift_templates | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.topic_trends | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.trackers | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.video_conferences | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.voicemail_messages | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |
| public.hold_alert_settings | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | ~6.2k | 1 |  |
| public.voip_monitoring_settings | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | ~20 | 0 |  |


## Índices nunca usados (candidatos a remoção; ignore PK/UNIQUE)

| índice | tabela | tamanho |
|---|---|---|
| idx_client_errors_open | public.client_errors | 160.0 KB |
| idx_client_errors_route_trgm | public.client_errors | 224.0 KB |
| idx_notifications_unread_user | public.notifications | 88.0 KB |
| idx_perf_metrics_created_at | public.performance_metrics | 3.4 MB |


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
| postgres | ~410 | ~2.4M | 5812.10 | `SELECT schema, "table", column_name, grantee, string_agg(privilege_type, $1 ORDER BY privilege_type) AS privileges FROM ( SELECT n.nspname AS schema, c.relname AS "table", a.attname AS column_name, COALESCE(g.rolname, $2` |
| authenticated | ~87.4k | ~575.5k | 6.59 | `WITH pgrst_source AS (INSERT INTO "public"."performance_metrics"("metric_name", "metric_value", "navigation_type", "rating", "url", "user_agent", "user_id") SELECT "pgrst_body"."metric_name", "pgrst_body"."metric_value",` |
| authenticator | ~710 | ~553.4k | 779.38 | `SELECT name FROM pg_timezone_names` |
| service_role | ~26.7k | ~533k | 19.99 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_ip_address", "_endpoint", "_user_id" FROM json_to_record(pgrst_payload.json_data) AS _("_ip_address" tex` |
| authenticated | ~27.6k | ~511.3k | 18.55 | `WITH pgrst_source AS ( SELECT "public"."contacts".* FROM "public"."contacts" ORDER BY "public"."contacts"."updated_at" DESC , "public"."contacts"."id" DESC LIMIT $1 OFFSET $2 ) , pgrst_source_count AS (SELECT $3 FROM "pu` |
| postgres | ~26.3k | ~434.4k | 16.54 | `SELECT net.http_post( url := public.edge_function_url($1), headers := jsonb_build_object( $2, $3, $4, $5 \|\| ( SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = $6 ) ), body := jsonb_build_object($7, $8) )` |
| postgres | ~360 | ~359.3k | 1003.75 | `SELECT public.check_cron_health()` |
| postgres | 2 | ~264.9k | 132452.35 | `SELECT count(*) FROM information_schema.column_privileges cp WHERE grantee NOT IN ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) AND NOT EXISTS (SELECT $16 FROM information_schema.role_table_grants g WHERE g.table_` |
| postgres | 2 | ~263k | 131503.84 | `SELECT table_schema, table_name, column_name, grantee, privilege_type FROM information_schema.column_privileges cp WHERE grantee NOT IN ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) AND NOT EXISTS (SELECT $16 FROM` |
| authenticated | ~29.3k | ~243.4k | 8.30 | `WITH pgrst_source AS ( SELECT "public"."call_alerts".* FROM "public"."call_alerts" ORDER BY "public"."call_alerts"."created_at" DESC LIMIT $1 OFFSET $2 ) SELECT $3::bigint AS total_result_set, pg_catalog.count(_postgrest` |
| authenticated | ~3.6k | ~190k | 53.45 | `WITH pgrst_source AS (INSERT INTO "public"."client_errors"("correlation_id", "error_type", "message", "route", "stack", "user_agent", "user_id") SELECT "pgrst_body"."correlation_id", "pgrst_body"."error_type", "pgrst_bod` |
| authenticator | ~710 | ~162.6k | 228.68 | `WITH -- Recursively get the base types of domains base_types AS ( WITH RECURSIVE recurse AS ( SELECT oid, typbasetype, typnamespace AS base_namespace, COALESCE(NULLIF(typbasetype, $2), oid) AS base_type FROM pg_type UNIO` |
| authenticated | ~6.1k | ~158.8k | 26.04 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT "public"."get_call_volume_stats"() pgrst_scalar) pgrst_call) SELECT $3::bigint AS total_result_set, $4 AS page_total, coalesce(json_agg(_postgrest_t.pgrst` |
| authenticated | ~6.1k | ~122.9k | 20.16 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT "public"."get_queue_stats"() pgrst_scalar) pgrst_call) SELECT $3::bigint AS total_result_set, $4 AS page_total, coalesce(json_agg(_postgrest_t.pgrst_scala` |
| postgres | 1 | ~117.3k | 117288.34 | `SELECT table_schema, table_name, column_name, grantee, privilege_type FROM information_schema.column_privileges cp WHERE grantee NOT IN ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) AND table_schema NOT IN ($16,$1` |


## Conexões
| usuário | estado | n |
|---|---|---|
| authenticator | idle | 11 |
| pgbouncer | idle | 2 |
| postgres | active | 1 |
| postgres | idle | 1 |
| supabase_admin | idle | 6 |
| supabase_admin |  | 1 |
| supabase_auth_admin | idle | 1 |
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
      "db_connected": false,
      "healthy": true,
      "node": "realtime@2600:1f18:67fc:ac00:6636:3d06:e20a:d4d9",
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
