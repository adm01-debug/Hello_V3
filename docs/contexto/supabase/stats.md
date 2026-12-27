# Métricas (voláteis — mudam sem alteração de schema)

Valores aproximados de propósito, para não gerar commits a cada coleta. Fora de `snapshot.json`; o bruto está em `stats.json`.

## Banco

| métrica | valor |
|---|---|
| tamanho | 164.0 MB |
| schema public | 99.9 MB |


## Tabelas (ordenadas por tamanho)

| tabela | linhas (~) | total | heap | índices | linhas mortas (~) | seq scans (~) | idx scans (~) | último autovacuum |
|---|---|---|---|---|---|---|---|---|
| public.performance_metrics | ~80.2k | 35.8 MB | 26.4 MB | 9.4 MB | ~9k | ~120 | ~70 | 2026-12-26 |
| public.call_quality_metrics | 0 | 21.9 MB | 0 B | 21.9 MB | 0 | ~39.5k | ~7k | 2026-12-27 |
| public.audit_logs | ~5.8k | 9.8 MB | 7.4 MB | 2.3 MB | ~410 | ~1.5k | ~23.8k | 2026-12-23 |
| public.client_errors | ~5.4k | 7.8 MB | 6.2 MB | 1.5 MB | ~120 | ~240 | ~2.1k | 2026-12-12 |
| public.rate_limit_logs | ~1.8k | 6.9 MB | 1.6 MB | 5.2 MB | 9 | ~50 | ~70.7k | 2026-12-27 |
| public.notifications | ~2.9k | 2.7 MB | 1.9 MB | 784.0 KB | ~460 | ~11.8k | ~48.6k | 2026-12-13 |
| public.login_attempts | ~4.9k | 2.4 MB | 1.1 MB | 1.2 MB | ~150 | ~50 | ~910 | 2026-12-12 |
| public.voip_trunk_health_checks | ~5k | 1.5 MB | 760.0 KB | 752.0 KB | ~50 | ~2.5k | ~3k | 2026-12-22 |
| public.account_lockouts | ~850 | 432.0 KB | 128.0 KB | 264.0 KB | ~90 | ~1.4k | ~15.3k | 2026-12-21 |
| public.call_sessions | 0 | 352.0 KB | 8.0 KB | 320.0 KB | ~30 | ~39.6k | ~109.8k | 2026-12-27 |
| public.call_control_audit_logs | ~120 | 344.0 KB | 208.0 KB | 96.0 KB | 0 | ~210 | ~30 | 2026-12-27 |
| public.kb_articles | ~20 | 320.0 KB | 40.0 KB | 224.0 KB | ~50 | ~820 | ~410 | 2026-12-13 |
| public.contacts | 1 | 256.0 KB | 16.0 KB | 200.0 KB | 8 | ~83.2k | ~13k | 2026-12-27 |
| public.voip_trunk_usage_metrics | 3 | 160.0 KB | 8.0 KB | 144.0 KB | 0 | ~1.9k | 0 |  |
| public.conversations | 1 | 152.0 KB | 8.0 KB | 136.0 KB | 5 | ~10.5k | ~1.8k |  |
| public.coaching_assignments | 4 | 144.0 KB | 8.0 KB | 96.0 KB | ~40 | ~1.2k | ~30 | 2026-12-13 |
| public.call_alerts | 0 | 136.0 KB | 0 B | 112.0 KB | 0 | ~53.6k | ~74.3k | 2026-12-12 |
| public.optimistic_lock_conflicts | ~190 | 136.0 KB | 32.0 KB | 64.0 KB | ~10 | ~11.5k | ~68.7k | 2026-11-29 |
| public.cadence_enrollments | 0 | 128.0 KB | 8.0 KB | 96.0 KB | ~40 | ~9.5k | ~300 | 2026-12-26 |
| public.dialer_queue | 0 | 128.0 KB | 8.0 KB | 96.0 KB | ~30 | ~5.9k | ~3.6k | 2026-12-27 |
| public.index_drop_audit | ~220 | 120.0 KB | 48.0 KB | 40.0 KB | 0 | ~240 | 0 |  |
| public.parked_calls | 0 | 120.0 KB | 8.0 KB | 104.0 KB | 3 | ~70 | ~720 |  |
| public.user_roles | 5 | 120.0 KB | 8.0 KB | 80.0 KB | ~30 | ~15.4M | 8 | 2026-12-26 |
| public.agent_status_history | 1 | 112.0 KB | 8.0 KB | 64.0 KB | ~40 | ~420 | 0 | 2026-12-26 |
| public.contact_interactions | 0 | 112.0 KB | 8.0 KB | 80.0 KB | 8 | ~1.1k | ~610 | 2026-12-27 |
| public.conversation_messages | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~20 | ~1.4k | 7 | 2026-12-26 |
| public.crm_sync_queue | 0 | 112.0 KB | 0 B | 88.0 KB | 0 | ~14.7k | ~2.3k | 2026-12-27 |
| public.dnc_list | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~20 | ~47.9k | ~1.9k | 2026-12-26 |
| public.geo_access_logs | 0 | 112.0 KB | 8.0 KB | 96.0 KB | 6 | ~50 | 6 |  |
| public.hold_events | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~50 | ~28.5k | ~2.9k | 2026-12-21 |
| public.kb_article_history | ~20 | 112.0 KB | 24.0 KB | 48.0 KB | ~50 | ~710 | ~70 | 2026-12-13 |
| public.deals | 0 | 104.0 KB | 0 B | 80.0 KB | 0 | ~5.6k | ~280 | 2026-12-12 |
| public.evento_publicacao_falha | 0 | 104.0 KB | 24.0 KB | 48.0 KB | ~40 | ~30 | 3 |  |
| public.saved_filters | 0 | 104.0 KB | 8.0 KB | 88.0 KB | 1 | ~40 | ~20 |  |
| public.accounts | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~10 | ~4.5k | ~260 |  |
| public.cadence_step_runs | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~30 | ~340 | ~80 | 2026-12-23 |
| public.chat_sessions | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 6 | ~50 | ~10 |  |
| public.consent_records | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 3 | ~14.5k | ~200 |  |
| public.data_lake_exports | ~140 | 96.0 KB | 24.0 KB | 32.0 KB | ~20 | ~340 | ~90 | 2026-12-20 |
| public.learning_completions | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~20 | ~40 | ~1.2k | 2026-12-23 |
| public.live_assist_signals | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 1 | ~3.7k | ~700 |  |
| public.outbox | 0 | 96.0 KB | 16.0 KB | 48.0 KB | ~30 | ~40 | ~160 |  |
| public.playlist_items | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 5 | ~50 | ~700 |  |
| public.survey_responses | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~20 | ~50 | ~900 |  |
| public.voip_quality_alerts | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~20 | ~1.2k | ~200 | 2026-12-23 |
| public.voip_trunks | 2 | 96.0 KB | 8.0 KB | 48.0 KB | ~20 | ~21.9k | ~80 | 2026-12-22 |
| public.webhook_inbox | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~10 | ~4.3k | ~940 | 2026-12-27 |
| public.agent_weekly_stats | 4 | 88.0 KB | 8.0 KB | 48.0 KB | ~50 | ~2.7k | ~4.2k | 2026-12-26 |
| public.call_scorecards | 0 | 88.0 KB | 8.0 KB | 72.0 KB | 3 | ~1.6k | ~1.1k |  |
| public.entity_versions | 0 | 88.0 KB | 8.0 KB | 72.0 KB | 2 | ~60 | 4 |  |
| public.renewals | 0 | 88.0 KB | 8.0 KB | 56.0 KB | ~20 | ~120 | ~3.6k | 2026-12-15 |
| public.webhook_flush_metrics | 0 | 88.0 KB | 8.0 KB | 56.0 KB | ~30 | ~1.5k | ~3.2k | 2026-12-21 |
| public.active_sessions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 0 | ~40 | ~10 |  |
| public.agent_shifts | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 2 | ~50 | 7 |  |
| public.agents | 1 | 80.0 KB | 8.0 KB | 32.0 KB | ~10 | ~2.1M | ~120 | 2026-12-27 |
| public.cadence_steps | 0 | 80.0 KB | 8.0 KB | 48.0 KB | 2 | ~4.3k | ~190 | 2026-12-27 |
| public.call_park_orbits | 1 | 80.0 KB | 8.0 KB | 64.0 KB | 0 | ~60 | 0 |  |
| public.compliance_rules | 6 | 80.0 KB | 8.0 KB | 32.0 KB | ~50 | ~80 | 1 | 2026-12-21 |
| public.crm_field_suggestions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 1 | ~40 | ~900 |  |
| public.geo_restrictions | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~10 | ~70 | ~370 | 2026-12-21 |
| public.holidays | ~10 | 80.0 KB | 8.0 KB | 32.0 KB | ~50 | ~4.6k | ~40 | 2026-12-22 |
| public.redaction_log | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~40 | ~1.8k | 4 | 2026-12-12 |
| public.rls_audit_logs | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 5 | ~1.6k | 0 |  |
| public.schema_migrations | ~120 | 80.0 KB | 32.0 KB | 16.0 KB | 6 | ~1.3k | ~540 |  |
| public.user_profiles | ~10 | 80.0 KB | 8.0 KB | 32.0 KB | ~30 | ~2.1M | ~130.7k | 2026-12-27 |
| public.voip_recommendation_actions | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~10 | ~70 | ~70 | 2026-12-21 |
| public.agent_badges | 0 | 72.0 KB | 8.0 KB | 64.0 KB | 9 | ~50 | ~1.2k |  |
| public.call_queues | 0 | 72.0 KB | 0 B | 64.0 KB | 0 | ~50 | 0 |  |
| public.retencao_execucoes | ~140 | 72.0 KB | 16.0 KB | 16.0 KB | ~60 | ~360 | 5 | 2026-12-21 |
| public.role_permissions | 0 | 72.0 KB | 8.0 KB | 48.0 KB | 0 | ~130 | ~510 | 2026-12-12 |
| public.bitrix_departments | 0 | 64.0 KB | 8.0 KB | 32.0 KB | 6 | ~2.1k | ~50 | 2026-12-27 |
| public.bot_conversations | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~40 | 3 |  |
| public.call_key_moments | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 5 | ~3.7k | ~710 |  |
| public.call_recordings | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~130 | ~700 |  |
| public.calling_hours_config | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~540 | ~51.8k |  |
| public.churn_risk_signals | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~10 | ~240 | ~7.2k |  |
| public.geo_settings | 1 | 64.0 KB | 8.0 KB | 16.0 KB | ~20 | ~8.2k | ~20 | 2026-12-22 |
| public.kb_categories | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~10 | ~50 | ~130 |  |
| public.meeting_summaries | 0 | 64.0 KB | 0 B | 56.0 KB | 0 | ~340 | ~4.4k |  |
| public.outbox_entregas | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~30 | ~10 | ~19.2k |  |
| public.permissions | 0 | 64.0 KB | 8.0 KB | 32.0 KB | 0 | ~2.1k | ~250 | 2026-12-12 |
| public.rh_colaboradores_espelho | ~20 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~160 | ~5.6k |  |
| public.rh_colaboradores_espelho_estado | 1 | 64.0 KB | 8.0 KB | 16.0 KB | 0 | ~30 | ~360 | 2026-12-27 |
| public.scorecard_responses | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~50 | 4 |  |
| public.time_off_requests | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~50 | 5 |  |
| public.user_preferences | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~30 | ~15.6k | ~1.2k | 2026-12-20 |
| public.webhook_secrets | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~30 | ~680 | ~600 | 2026-12-13 |
| public.call_transcripts_searchable | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~40 | ~700 |  |
| public.deal_pipeline_snapshots | ~30 | 56.0 KB | 8.0 KB | 16.0 KB | ~10 | ~3.5k | ~3.4k | 2026-12-26 |
| public.dialer_campaigns | 0 | 56.0 KB | 0 B | 32.0 KB | 0 | ~53.8k | ~10.8k | 2026-12-27 |
| public.shift_swap_suggestions | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~40 | ~2.4k |  |
| public.agent_goals | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 3 | ~3.7k | 1 |  |
| public.agent_ring_settings | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | ~50 | 0 |  |
| public.cadences | 0 | 48.0 KB | 8.0 KB | 16.0 KB | ~30 | ~11.4k | ~420 | 2026-12-22 |
| public.call_playlists | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 5 | ~60 | 7 |  |
| public.call_summaries | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~20 | ~4.1k | ~489.7k |  |
| public.compliance_settings | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~40 | ~46.5k |  |
| public.contact_alerts | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~40 | ~75.7k |  |
| public.learning_modules | 0 | 48.0 KB | 8.0 KB | 16.0 KB | ~40 | ~780 | ~440 | 2026-12-13 |
| public.scheduled_callbacks | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~40 | ~36.7k |  |
| public.scorecard_criteria | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 3 | ~40 | 6 |  |
| public.agent_skills | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | 0 |  |
| public.agent_trunk_assignments | 0 | 40.0 KB | 0 B | 40.0 KB | 0 | ~910 | ~1.2k |  |
| public.ai_call_triage | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~30 | 0 |  |
| public.blocked_access_logs | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~20 |  |
| public.call_transcriptions | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~50 | ~1.6k |  |
| public.call_translations | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~50 | ~4.3k |  |
| public.contact_engagement_patterns | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~3.9k | ~200 |  |
| public.dialer_favorites | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~8.1k |  |
| public.email_tickets | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | 3 |  |
| public.fraud_signals | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~50 | ~700 |  |
| public.kb_article_views | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | 3 |  |
| public.objection_library | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~50 | 0 |  |
| public.queue_skill_requirements | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~10 | 0 |  |
| public.ring_groups | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | 0 |  |
| public.tracker_matches | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~700 |  |
| public.user_passkeys | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~180 |  |
| public.agent_devices | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~1.2k | 1 |  |
| public.badges | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~20 | ~260 | ~10 |  |
| public.battle_card_triggers | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 1 |  |
| public.call_queue_members | 0 | 32.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~1.2k |  |
| public.call_records | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~200 |  |
| public.coaching_timestamps | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~700 |  |
| public.consent_history | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~200 |  |
| public.deal_revenue_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~200 |  |
| public.evento_destinos | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~30 | ~160 | ~60 |  |
| public.goal_violations | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~60 | 0 |  |
| public.live_sentiment_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~700 |  |
| public.password_reset_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~400 | 0 |  |
| public.queue_audio_prompts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 0 |  |
| public.rate_limit_alerts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~30 |  |
| public.ring_group_members | 0 | 32.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~1.2k |  |
| public.scorecard_templates | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~50 | 5 |  |
| public.success_plans | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 1 |  |
| public.surveys | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 6 | ~250 | ~20 |  |
| public.system_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~40 | ~20 |  |
| public.toll_free_numbers | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 0 |  |
| public.user_allowed_ips | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~10 |  |
| public.user_mfa_settings | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~50.5k |  |
| public.virtual_fax | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 0 |  |
| public.voice_prints | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~35.9k | ~20 |  |
| public.webauthn_challenges | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~10 |  |
| public.account_journey_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~50 | 2 |  |
| public.barge_in_sessions | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~16k | ~700 |  |
| public.call_analyses | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~50 | ~700 |  |
| public.coaching_recommendations | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~50 | ~1.2k |  |
| public.cultural_hints | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.customer_journey_stages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.evento_inbox | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~10 | 0 |  |
| public.ip_whitelist | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.manager_alerts | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~700 |  |
| public.notification_preferences | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~35.4k |  |
| public.queue_items | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~30 | 0 |  |
| public.queue_metrics_settings | 0 | 24.0 KB | 8.0 KB | 16.0 KB | 0 | ~14.9k | 0 |  |
| public.rate_limit_settings | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~37.2k | 1 |  |
| public.routing_rules | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 2 |  |
| public.skills | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.sla_policies | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~2.8k |  |
| public.success_plan_milestones | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.topic_detections | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~700 |  |
| public.user_ip_restrictions | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~20 |  |
| public.whisper_messages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~8k | ~700 |  |
| public.battle_cards | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~50 | 0 |  |
| public.bitrix_users | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~50 | 0 |  |
| public.call_flows | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 1 |  |
| public.dashboard_goals | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~3.7k | 0 |  |
| public.dnc_import_logs | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.hot_desking_stations | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.migration_rollbacks | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.number_porting_requests | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.security_alerts | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~300 | 0 |  |
| public.shift_templates | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.topic_trends | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.trackers | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.video_conferences | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.voicemail_messages | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.hold_alert_settings | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | ~8k | 1 |  |
| public.voip_monitoring_settings | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |


## Índices nunca usados (candidatos a remoção; ignore PK/UNIQUE)

| índice | tabela | tamanho |
|---|---|---|
| idx_client_errors_open | public.client_errors | 240.0 KB |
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
| postgres | 1 | ~13.1k | 13114.37 | `SELECT jobid, runid, status, start_time, end_time, EXTRACT($2 FROM (end_time - start_time))::numeric(10,2) AS seconds, left(return_message, $3) AS return_message FROM (SELECT *, row_number() OVER (PARTITION BY jobid ORDE` |
| service_role | ~60 | ~11.5k | 176.81 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_ip_address", "_endpoint", "_user_id" FROM json_to_record(pgrst_payload.json_data) AS _("_ip_address" tex` |
| postgres | 1 | ~7.1k | 7144.49 | `SELECT schema, "table", column_name, grantee, string_agg(privilege_type, $1 ORDER BY privilege_type) AS privileges FROM ( SELECT n.nspname AS schema, c.relname AS "table", a.attname AS column_name, COALESCE(g.rolname, $2` |
| authenticated | ~90 | ~6.5k | 73.77 | `WITH pgrst_source AS (INSERT INTO "public"."performance_metrics"("metric_name", "metric_value", "navigation_type", "rating", "url", "user_agent", "user_id") SELECT "pgrst_body"."metric_name", "pgrst_body"."metric_value",` |
| authenticated | ~1.3k | ~3.6k | 2.67 | `select set_config('?', $1, true), set_config($2, $3, true), set_config('?', $4, true), set_config('?', $5, true), set_config('?', $6, true), set_config('?', $7, true)` |
| postgres | 1 | ~3.5k | 3489.66 | `SELECT n.nspname AS schema, p.proname AS name, pg_get_function_identity_arguments(p.oid) AS args FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE p.prosecdef AND n.nspname NOT IN ($1, $2, $3, $4, $5, $6` |
| authenticated | ~40 | ~3.3k | 81.48 | `WITH pgrst_source AS ( SELECT "public"."voip_trunks"."id", "public"."voip_trunks"."name", "public"."voip_trunks"."failover_count", "public"."voip_trunks"."failover_reason" FROM "public"."voip_trunks" ORDER BY "public"."v` |
| postgres | 1 | ~3k | 3005.86 | `SELECT n.nspname AS schema, c.relname AS name, GREATEST(c.reltuples::bigint, $1) AS est_rows, pg_total_relation_size(c.oid) AS total_bytes, pg_relation_size(c.oid) AS heap_bytes, pg_indexes_size(c.oid) AS index_bytes, s.` |
| postgres | 1 | ~2.6k | 2605.92 | `SELECT public.check_cron_health()` |
| postgres | 1 | ~2.4k | 2423.48 | `select public.retencao_limpar_cron_detalhes($1)` |
| authenticated | 1 | ~1.9k | 1949.07 | `WITH pgrst_source AS ( SELECT "public"."audit_logs".* FROM "public"."audit_logs" ORDER BY "public"."audit_logs"."created_at" DESC LIMIT $1 OFFSET $2 ) SELECT $3::bigint AS total_result_set, pg_catalog.count(_postgrest_t)` |
| authenticated | ~40 | ~1.9k | 46.35 | `WITH pgrst_source AS ( SELECT "public"."optimistic_lock_conflicts"."id" FROM "public"."optimistic_lock_conflicts" WHERE "public"."optimistic_lock_conflicts"."attempted_at" >= $1 LIMIT $2 OFFSET $3 ) , pgrst_source_count ` |
| postgres | 1 | ~1.5k | 1488.66 | `SELECT schemaname AS schema, tablename AS "table", policyname AS name, coalesce(qual, $1) \|\| $2 \|\| coalesce(with_check, $3) AS expr FROM pg_policies WHERE schemaname NOT IN ($4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $1` |
| service_role | 4 | ~1.4k | 347.88 | `WITH pgrst_source AS (UPDATE "public"."voip_trunks" SET "last_health_checked_at" = "pgrst_body"."last_health_checked_at", "last_health_latency_ms" = "pgrst_body"."last_health_latency_ms", "last_health_status" = "pgrst_bo` |
| postgres | 1 | ~1.3k | 1321.74 | `SELECT n.nspname AS schema, c.relname AS "table", a.attnum AS position, a.attname AS name, format_type(a.atttypid, a.atttypmod) AS type, NOT a.attnotnull AS nullable, pg_get_expr(d.adbin, d.adrelid) AS "default", NULLIF(` |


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
| supabase_auth_admin | idle | 7 |
| supabase_storage_admin | idle | 1 |
