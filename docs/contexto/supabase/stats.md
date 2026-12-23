# Métricas (voláteis — mudam sem alteração de schema)

Valores aproximados de propósito, para não gerar commits a cada coleta. Fora de `snapshot.json`; o bruto está em `stats.json`.

## Banco

| métrica | valor |
|---|---|
| tamanho | 153.6 MB |
| schema public | 97.4 MB |


## Tabelas (ordenadas por tamanho)

| tabela | linhas (~) | total | heap | índices | linhas mortas (~) | seq scans (~) | idx scans (~) | último autovacuum |
|---|---|---|---|---|---|---|---|---|
| public.performance_metrics | ~105.2k | 35.5 MB | 26.2 MB | 9.2 MB | ~4k | ~120 | ~70 | 2026-12-12 |
| public.call_quality_metrics | 0 | 22.0 MB | 8.0 KB | 21.9 MB | 2 | ~38.6k | ~6.9k | 2026-12-22 |
| public.audit_logs | ~4.7k | 8.6 MB | 6.6 MB | 1.9 MB | ~780 | ~1.5k | ~22.5k | 2026-12-18 |
| public.client_errors | ~5.2k | 7.6 MB | 6.1 MB | 1.5 MB | ~100 | ~240 | ~2k | 2026-12-12 |
| public.rate_limit_logs | ~1.8k | 6.9 MB | 1.6 MB | 5.2 MB | ~180 | ~50 | ~69.1k | 2026-12-21 |
| public.notifications | ~2.6k | 2.4 MB | 1.6 MB | 720.0 KB | ~260 | ~11.6k | ~46.3k | 2026-12-13 |
| public.login_attempts | ~4.9k | 2.3 MB | 1.1 MB | 1.2 MB | ~90 | ~50 | ~860 | 2026-12-12 |
| public.voip_trunk_health_checks | ~4.2k | 1.2 MB | 600.0 KB | 568.0 KB | ~10 | ~2.5k | ~2.8k | 2026-12-22 |
| public.account_lockouts | ~830 | 424.0 KB | 128.0 KB | 256.0 KB | ~70 | ~1.4k | ~14.8k | 2026-12-21 |
| public.call_control_audit_logs | ~120 | 360.0 KB | 224.0 KB | 96.0 KB | ~70 | ~200 | ~30 | 2026-12-22 |
| public.call_sessions | 0 | 352.0 KB | 8.0 KB | 320.0 KB | ~30 | ~35.5k | ~108.2k | 2026-12-22 |
| public.kb_articles | ~20 | 320.0 KB | 40.0 KB | 224.0 KB | ~30 | ~820 | ~390 | 2026-12-13 |
| public.contacts | 1 | 256.0 KB | 16.0 KB | 200.0 KB | ~30 | ~82.1k | ~12.2k | 2026-12-20 |
| public.voip_trunk_usage_metrics | 3 | 160.0 KB | 8.0 KB | 144.0 KB | 0 | ~1.9k | 0 |  |
| public.conversations | 1 | 152.0 KB | 8.0 KB | 136.0 KB | 5 | ~10.2k | ~1.8k |  |
| public.coaching_assignments | 4 | 144.0 KB | 8.0 KB | 96.0 KB | ~30 | ~1.2k | ~30 | 2026-12-13 |
| public.call_alerts | 0 | 136.0 KB | 0 B | 112.0 KB | 0 | ~51k | ~74.2k | 2026-12-12 |
| public.optimistic_lock_conflicts | ~190 | 136.0 KB | 32.0 KB | 64.0 KB | ~10 | ~11.5k | ~67k | 2026-11-29 |
| public.dialer_queue | 0 | 128.0 KB | 8.0 KB | 96.0 KB | ~30 | ~5.7k | ~3.5k | 2026-12-22 |
| public.cadence_enrollments | 0 | 120.0 KB | 0 B | 96.0 KB | 0 | ~9.3k | ~300 | 2026-12-22 |
| public.index_drop_audit | ~220 | 120.0 KB | 48.0 KB | 40.0 KB | 0 | ~240 | 0 |  |
| public.parked_calls | 0 | 120.0 KB | 8.0 KB | 104.0 KB | 3 | ~70 | ~710 |  |
| public.user_roles | 5 | 120.0 KB | 8.0 KB | 80.0 KB | 0 | ~15.2M | 8 | 2026-12-22 |
| public.agent_status_history | 1 | 112.0 KB | 8.0 KB | 64.0 KB | 0 | ~390 | 0 | 2026-12-22 |
| public.contact_interactions | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~30 | ~1.1k | ~610 | 2026-12-20 |
| public.conversation_messages | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~30 | ~1.3k | 7 | 2026-12-20 |
| public.crm_sync_queue | 0 | 112.0 KB | 0 B | 88.0 KB | 0 | ~13.4k | ~2.2k | 2026-12-22 |
| public.dnc_list | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~40 | ~46.9k | ~1.8k | 2026-12-15 |
| public.geo_access_logs | 0 | 112.0 KB | 8.0 KB | 96.0 KB | 6 | ~50 | 6 |  |
| public.hold_events | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~10 | ~27.9k | ~2.9k | 2026-12-21 |
| public.deals | 0 | 104.0 KB | 0 B | 80.0 KB | 0 | ~5.4k | ~280 | 2026-12-12 |
| public.kb_article_history | ~20 | 104.0 KB | 16.0 KB | 48.0 KB | ~30 | ~700 | ~70 | 2026-12-13 |
| public.saved_filters | 0 | 104.0 KB | 8.0 KB | 88.0 KB | 1 | ~40 | ~20 |  |
| public.accounts | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~10 | ~4.4k | ~260 |  |
| public.cadence_step_runs | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~40 | ~330 | ~80 | 2026-12-20 |
| public.chat_sessions | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 6 | ~50 | ~10 |  |
| public.consent_records | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 3 | ~14.2k | ~200 |  |
| public.data_lake_exports | ~120 | 96.0 KB | 24.0 KB | 32.0 KB | ~10 | ~330 | ~80 | 2026-12-20 |
| public.learning_completions | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~40 | ~40 | ~1.1k | 2026-12-13 |
| public.live_assist_signals | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 1 | ~3.6k | ~680 |  |
| public.playlist_items | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 5 | ~50 | ~680 |  |
| public.survey_responses | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~20 | ~50 | ~880 |  |
| public.voip_quality_alerts | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~40 | ~1.2k | ~200 | 2026-12-13 |
| public.voip_trunks | 2 | 96.0 KB | 8.0 KB | 48.0 KB | ~10 | ~17.9k | ~70 | 2026-12-22 |
| public.webhook_inbox | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~10 | ~4.1k | ~920 | 2026-12-21 |
| public.agent_weekly_stats | 4 | 88.0 KB | 8.0 KB | 48.0 KB | ~50 | ~2.6k | ~4.1k | 2026-12-21 |
| public.call_scorecards | 0 | 88.0 KB | 8.0 KB | 72.0 KB | 3 | ~1.6k | ~1.1k |  |
| public.entity_versions | 0 | 88.0 KB | 8.0 KB | 72.0 KB | 2 | ~60 | 4 |  |
| public.renewals | 0 | 88.0 KB | 8.0 KB | 56.0 KB | ~10 | ~120 | ~3.5k | 2026-12-15 |
| public.webhook_flush_metrics | 0 | 88.0 KB | 8.0 KB | 56.0 KB | 6 | ~1.3k | ~3.2k | 2026-12-21 |
| public.active_sessions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 0 | ~40 | ~10 |  |
| public.agent_shifts | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 2 | ~50 | 7 |  |
| public.agents | 1 | 80.0 KB | 8.0 KB | 32.0 KB | ~10 | ~2.1M | ~110 | 2026-12-21 |
| public.cadence_steps | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~40 | ~4.2k | ~190 | 2026-12-13 |
| public.call_park_orbits | 1 | 80.0 KB | 8.0 KB | 64.0 KB | 0 | ~60 | 0 |  |
| public.compliance_rules | 6 | 80.0 KB | 8.0 KB | 32.0 KB | ~10 | ~80 | 1 | 2026-12-21 |
| public.crm_field_suggestions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 1 | ~40 | ~880 |  |
| public.geo_restrictions | 0 | 80.0 KB | 8.0 KB | 48.0 KB | 5 | ~70 | ~360 | 2026-12-21 |
| public.holidays | ~10 | 80.0 KB | 8.0 KB | 32.0 KB | 0 | ~4.5k | ~40 | 2026-12-22 |
| public.redaction_log | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~40 | ~1.7k | 4 | 2026-12-12 |
| public.rls_audit_logs | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 5 | ~1.6k | 0 |  |
| public.schema_migrations | ~120 | 80.0 KB | 32.0 KB | 16.0 KB | 6 | ~1.2k | ~510 |  |
| public.user_profiles | ~10 | 80.0 KB | 8.0 KB | 32.0 KB | ~30 | ~2.1M | ~127.1k | 2026-12-22 |
| public.voip_recommendation_actions | 0 | 80.0 KB | 8.0 KB | 48.0 KB | 2 | ~70 | ~60 | 2026-12-21 |
| public.agent_badges | 0 | 72.0 KB | 8.0 KB | 64.0 KB | 9 | ~50 | ~1.2k |  |
| public.call_queues | 0 | 72.0 KB | 0 B | 64.0 KB | 0 | ~50 | 0 |  |
| public.retencao_execucoes | ~110 | 72.0 KB | 16.0 KB | 16.0 KB | ~10 | ~350 | 5 | 2026-12-21 |
| public.role_permissions | 0 | 72.0 KB | 8.0 KB | 48.0 KB | 0 | ~120 | ~470 | 2026-12-12 |
| public.bitrix_departments | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~30 | ~2.1k | ~50 | 2026-12-20 |
| public.bot_conversations | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~40 | 3 |  |
| public.call_key_moments | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 5 | ~3.6k | ~690 |  |
| public.call_recordings | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~120 | ~680 |  |
| public.calling_hours_config | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~30 | ~530 | ~50.6k |  |
| public.churn_risk_signals | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~10 | ~240 | ~7.1k |  |
| public.dialer_campaigns | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~50 | ~48.1k | ~10.8k | 2026-12-20 |
| public.evento_publicacao_falha | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~10 | ~20 | 3 |  |
| public.geo_settings | 1 | 64.0 KB | 8.0 KB | 16.0 KB | 0 | ~7.9k | ~20 | 2026-12-22 |
| public.kb_categories | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~10 | ~50 | ~130 |  |
| public.meeting_summaries | 0 | 64.0 KB | 0 B | 56.0 KB | 0 | ~330 | ~4.3k |  |
| public.outbox | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~20 | ~90 |  |
| public.outbox_entregas | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~10 | ~8.5k |  |
| public.permissions | 0 | 64.0 KB | 8.0 KB | 32.0 KB | 0 | ~1.9k | ~250 | 2026-12-12 |
| public.rh_colaboradores_espelho | ~20 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~120 | ~4.2k |  |
| public.rh_colaboradores_espelho_estado | 1 | 64.0 KB | 8.0 KB | 16.0 KB | ~10 | ~30 | ~270 | 2026-12-22 |
| public.scorecard_responses | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~50 | 4 |  |
| public.time_off_requests | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~50 | 5 |  |
| public.user_preferences | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~20 | ~14.6k | ~1.2k | 2026-12-20 |
| public.webhook_secrets | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~20 | ~660 | ~580 | 2026-12-13 |
| public.call_transcripts_searchable | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~40 | ~680 |  |
| public.deal_pipeline_snapshots | ~20 | 56.0 KB | 8.0 KB | 16.0 KB | ~50 | ~3.5k | ~3.3k | 2026-12-13 |
| public.shift_swap_suggestions | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~40 | ~2.3k |  |
| public.agent_goals | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 3 | ~3.6k | 1 |  |
| public.agent_ring_settings | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | ~50 | 0 |  |
| public.cadences | 0 | 48.0 KB | 8.0 KB | 16.0 KB | 3 | ~10.9k | ~420 | 2026-12-22 |
| public.call_playlists | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 5 | ~60 | 7 |  |
| public.call_summaries | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~20 | ~4k | ~489.7k |  |
| public.compliance_settings | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~40 | ~45.5k |  |
| public.contact_alerts | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~40 | ~74k |  |
| public.learning_modules | 0 | 48.0 KB | 8.0 KB | 16.0 KB | ~30 | ~760 | ~440 | 2026-12-13 |
| public.scheduled_callbacks | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~40 | ~36.1k |  |
| public.scorecard_criteria | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 3 | ~40 | 6 |  |
| public.agent_skills | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | 0 |  |
| public.agent_trunk_assignments | 0 | 40.0 KB | 0 B | 40.0 KB | 0 | ~860 | ~1.2k |  |
| public.ai_call_triage | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~30 | 0 |  |
| public.blocked_access_logs | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~20 |  |
| public.call_transcriptions | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~50 | ~1.6k |  |
| public.call_translations | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~50 | ~4.2k |  |
| public.contact_engagement_patterns | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~3.8k | ~200 |  |
| public.dialer_favorites | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~7.9k |  |
| public.email_tickets | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | 3 |  |
| public.fraud_signals | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~50 | ~680 |  |
| public.kb_article_views | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | 3 |  |
| public.objection_library | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~50 | 0 |  |
| public.queue_skill_requirements | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~10 | 0 |  |
| public.ring_groups | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | 0 |  |
| public.tracker_matches | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~680 |  |
| public.user_passkeys | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~180 |  |
| public.agent_devices | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~1.2k | 1 |  |
| public.badges | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~20 | ~250 | ~10 |  |
| public.battle_card_triggers | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 1 |  |
| public.call_queue_members | 0 | 32.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~1.1k |  |
| public.call_records | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~200 |  |
| public.coaching_timestamps | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~680 |  |
| public.consent_history | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~200 |  |
| public.deal_revenue_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~200 |  |
| public.evento_destinos | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~20 | ~80 | ~30 |  |
| public.goal_violations | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~60 | 0 |  |
| public.live_sentiment_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~680 |  |
| public.password_reset_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~390 | 0 |  |
| public.queue_audio_prompts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 0 |  |
| public.rate_limit_alerts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~30 |  |
| public.ring_group_members | 0 | 32.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~1.1k |  |
| public.scorecard_templates | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~50 | 5 |  |
| public.success_plans | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 1 |  |
| public.surveys | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 6 | ~240 | ~20 |  |
| public.system_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~40 | ~20 |  |
| public.toll_free_numbers | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 0 |  |
| public.user_allowed_ips | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~10 |  |
| public.user_mfa_settings | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~49.7k |  |
| public.virtual_fax | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 0 |  |
| public.voice_prints | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~35.1k | ~20 |  |
| public.webauthn_challenges | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~10 |  |
| public.account_journey_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~50 | 2 |  |
| public.barge_in_sessions | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~15.7k | ~680 |  |
| public.call_analyses | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~50 | ~680 |  |
| public.coaching_recommendations | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~50 | ~1.1k |  |
| public.cultural_hints | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.customer_journey_stages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.evento_inbox | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 6 | 0 |  |
| public.ip_whitelist | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.manager_alerts | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~680 |  |
| public.notification_preferences | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~34.7k |  |
| public.queue_items | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~30 | 0 |  |
| public.queue_metrics_settings | 0 | 24.0 KB | 8.0 KB | 16.0 KB | 0 | ~13.5k | 0 |  |
| public.rate_limit_settings | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~36.4k | 1 |  |
| public.routing_rules | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 2 |  |
| public.skills | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.sla_policies | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~2.2k |  |
| public.success_plan_milestones | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.topic_detections | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~680 |  |
| public.user_ip_restrictions | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~20 |  |
| public.whisper_messages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~7.9k | ~680 |  |
| public.battle_cards | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~50 | 0 |  |
| public.bitrix_users | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.call_flows | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 1 |  |
| public.dashboard_goals | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~3.6k | 0 |  |
| public.dnc_import_logs | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.hot_desking_stations | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.migration_rollbacks | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.number_porting_requests | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.security_alerts | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~290 | 0 |  |
| public.shift_templates | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.topic_trends | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.trackers | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.video_conferences | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.voicemail_messages | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
| public.hold_alert_settings | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | ~7.9k | 1 |  |
| public.voip_monitoring_settings | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |


## Índices nunca usados (candidatos a remoção; ignore PK/UNIQUE)

| índice | tabela | tamanho |
|---|---|---|
| idx_client_errors_open | public.client_errors | 232.0 KB |
| idx_client_errors_route_trgm | public.client_errors | 248.0 KB |
| idx_kb_articles_search | public.kb_articles | 88.0 KB |
| idx_notifications_unread_user | public.notifications | 160.0 KB |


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
| postgres | ~80 | ~503.9k | 6299.38 | `SELECT schema, "table", column_name, grantee, string_agg(privilege_type, $1 ORDER BY privilege_type) AS privileges FROM ( SELECT n.nspname AS schema, c.relname AS "table", a.attname AS column_name, COALESCE(g.rolname, $2` |
| postgres | ~80 | ~127.6k | 1595.20 | `SELECT public.check_cron_health()` |
| postgres | ~10 | ~124.5k | 11315.39 | `insert into public.call_quality_metrics (agent_name, mos_avg, quality_label, created_at) select $1 \|\| (g % $2), ($3 + (g % $4) * $5)::numeric(3,2), $6, now() - (g % $7) * interval $8 from generate_series($9, $10) g` |
| postgres | ~7.1k | ~106k | 14.85 | `SELECT net.http_post( url := public.edge_function_url($1), headers := jsonb_build_object( $2, $3, $4, $5 \|\| ( SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = $6 ) ), body := jsonb_build_object($7, $8) )` |
| postgres | ~80 | ~88.6k | 1108.06 | `SELECT jobid, runid, status, start_time, end_time, EXTRACT($2 FROM (end_time - start_time))::numeric(10,2) AS seconds, left(return_message, $3) AS return_message FROM (SELECT *, row_number() OVER (PARTITION BY jobid ORDE` |
| service_role | ~950 | ~62.5k | 65.64 | `WITH pgrst_source AS (UPDATE "public"."voip_trunks" SET "last_health_checked_at" = "pgrst_body"."last_health_checked_at", "last_health_latency_ms" = "pgrst_body"."last_health_latency_ms", "last_health_status" = "pgrst_bo` |
| authenticated | ~30 | ~30.1k | 1004.77 | `WITH pgrst_source AS ( SELECT "public"."audit_logs".* FROM "public"."audit_logs" ORDER BY "public"."audit_logs"."created_at" DESC LIMIT $1 OFFSET $2 ) SELECT $3::bigint AS total_result_set, pg_catalog.count(_postgrest_t)` |
| postgres | ~80 | ~29.5k | 368.98 | `SELECT n.nspname AS schema, c.relname AS "table", a.attnum AS position, a.attname AS name, format_type(a.atttypid, a.atttypmod) AS type, NOT a.attnotnull AS nullable, pg_get_expr(d.adbin, d.adrelid) AS "default", NULLIF(` |
| postgres | ~80 | ~26.7k | 333.80 | `SELECT e.extname AS name, e.extversion AS version, n.nspname AS schema, (SELECT default_version FROM pg_available_extensions a WHERE a.name = e.extname) AS available_version FROM pg_extension e JOIN pg_namespace n ON n.o` |
| authenticated | ~2.2k | ~25.4k | 11.70 | `WITH pgrst_source AS (INSERT INTO "public"."performance_metrics"("metric_name", "metric_value", "navigation_type", "rating", "url", "user_agent", "user_id") SELECT "pgrst_body"."metric_name", "pgrst_body"."metric_value",` |
| service_role | ~1k | ~21.9k | 21.74 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_ip_address", "_endpoint", "_user_id" FROM json_to_record(pgrst_payload.json_data) AS _("_ip_address" tex` |
| service_role | ~7.1k | ~16.7k | 2.34 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "p_nome", "p_token" FROM json_to_record(pgrst_payload.json_data) AS _("p_nome" text, "p_token" text) LIMIT` |
| service_role | ~950 | ~16.6k | 17.44 | `WITH pgrst_source AS (INSERT INTO "public"."voip_trunk_health_checks"("error_message", "latency_ms", "reachable", "trunk_id") SELECT "pgrst_body"."error_message", "pgrst_body"."latency_ms", "pgrst_body"."reachable", "pgr` |
| postgres | ~80 | ~16.2k | 201.92 | `SELECT n.nspname AS schema, p.proname AS name, pg_get_function_identity_arguments(p.oid) AS args, pg_get_function_result(p.oid) AS returns, l.lanname AS language, CASE p.prokind WHEN $1 THEN $2 WHEN $3 THEN $4 WHEN $5 TH` |
| postgres | ~80 | ~15.8k | 197.43 | `SELECT public.check_queue_health()` |


## Conexões
| usuário | estado | n |
|---|---|---|
| authenticator | idle | 11 |
| pgbouncer | idle | 1 |
| postgres | active | 1 |
| postgres | idle | 1 |
| supabase_admin | idle | 2 |
| supabase_admin |  | 1 |
