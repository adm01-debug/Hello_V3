# Métricas (voláteis — mudam sem alteração de schema)

Valores aproximados de propósito, para não gerar commits a cada coleta. Fora de `snapshot.json`; o bruto está em `stats.json`.

## Banco

| métrica | valor |
|---|---|
| tamanho | 150.9 MB |
| schema public | 96.2 MB |


## Tabelas (ordenadas por tamanho)

| tabela | linhas (~) | total | heap | índices | linhas mortas (~) | seq scans (~) | idx scans (~) | último autovacuum |
|---|---|---|---|---|---|---|---|---|
| public.performance_metrics | ~105.2k | 35.5 MB | 26.2 MB | 9.2 MB | ~2.1k | ~110 | ~70 | 2026-12-12 |
| public.call_quality_metrics | 0 | 21.9 MB | 0 B | 21.9 MB | 0 | ~38.1k | ~6.9k | 2026-12-21 |
| public.audit_logs | ~4.2k | 8.0 MB | 6.2 MB | 1.8 MB | ~640 | ~1.5k | ~22.2k | 2026-12-18 |
| public.client_errors | ~4.8k | 7.3 MB | 6.0 MB | 1.3 MB | ~100 | ~230 | ~2k | 2026-12-12 |
| public.rate_limit_logs | ~1.4k | 6.9 MB | 1.6 MB | 5.2 MB | ~80 | ~50 | ~68.3k | 2026-12-21 |
| public.login_attempts | ~4.9k | 2.3 MB | 1.1 MB | 1.2 MB | ~70 | ~40 | ~840 | 2026-12-12 |
| public.notifications | ~2.3k | 2.3 MB | 1.5 MB | 696.0 KB | ~220 | ~11.6k | ~45.5k | 2026-12-13 |
| public.voip_trunk_health_checks | ~4.2k | 1.1 MB | 560.0 KB | 552.0 KB | 0 | ~2.4k | ~2.8k | 2026-12-22 |
| public.account_lockouts | ~820 | 408.0 KB | 112.0 KB | 256.0 KB | ~20 | ~1.4k | ~14.6k | 2026-12-21 |
| public.call_control_audit_logs | ~120 | 360.0 KB | 224.0 KB | 96.0 KB | ~70 | ~200 | ~30 | 2026-12-21 |
| public.call_sessions | 0 | 352.0 KB | 8.0 KB | 320.0 KB | ~50 | ~34.1k | ~107.6k | 2026-12-21 |
| public.kb_articles | ~20 | 320.0 KB | 40.0 KB | 224.0 KB | ~30 | ~810 | ~380 | 2026-12-13 |
| public.contacts | 1 | 256.0 KB | 16.0 KB | 200.0 KB | ~20 | ~81.7k | ~11.7k | 2026-12-20 |
| public.voip_trunk_usage_metrics | 3 | 160.0 KB | 8.0 KB | 144.0 KB | 0 | ~1.9k | 0 |  |
| public.conversations | 1 | 152.0 KB | 8.0 KB | 136.0 KB | 5 | ~10.1k | ~1.8k |  |
| public.call_alerts | 0 | 136.0 KB | 0 B | 112.0 KB | 0 | ~49.8k | ~74.2k | 2026-12-12 |
| public.cadence_enrollments | 0 | 128.0 KB | 8.0 KB | 96.0 KB | ~40 | ~9.2k | ~300 | 2026-12-21 |
| public.coaching_assignments | 4 | 128.0 KB | 8.0 KB | 80.0 KB | ~30 | ~1.2k | ~30 | 2026-12-13 |
| public.dialer_queue | 0 | 128.0 KB | 8.0 KB | 96.0 KB | ~30 | ~5.7k | ~3.5k | 2026-12-21 |
| public.index_drop_audit | ~220 | 120.0 KB | 48.0 KB | 40.0 KB | 0 | ~240 | 0 |  |
| public.optimistic_lock_conflicts | ~190 | 120.0 KB | 32.0 KB | 48.0 KB | ~10 | ~11.5k | ~66.2k | 2026-11-29 |
| public.user_roles | 5 | 120.0 KB | 8.0 KB | 80.0 KB | ~30 | ~15.1M | 8 | 2026-12-21 |
| public.contact_interactions | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~20 | ~1.1k | ~610 | 2026-12-20 |
| public.conversation_messages | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~20 | ~1.3k | 7 | 2026-12-20 |
| public.crm_sync_queue | 0 | 112.0 KB | 0 B | 88.0 KB | 0 | ~13.1k | ~2.2k | 2026-12-21 |
| public.dnc_list | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~40 | ~46.3k | ~1.8k | 2026-12-15 |
| public.geo_access_logs | 0 | 112.0 KB | 8.0 KB | 96.0 KB | 6 | ~40 | 6 |  |
| public.parked_calls | 0 | 112.0 KB | 8.0 KB | 96.0 KB | 3 | ~70 | ~700 |  |
| public.deals | 0 | 104.0 KB | 0 B | 80.0 KB | 0 | ~5.4k | ~280 | 2026-12-12 |
| public.hold_events | 0 | 104.0 KB | 0 B | 80.0 KB | 0 | ~27.7k | ~2.9k | 2026-12-21 |
| public.kb_article_history | ~20 | 104.0 KB | 16.0 KB | 48.0 KB | ~30 | ~690 | ~70 | 2026-12-13 |
| public.saved_filters | 0 | 104.0 KB | 8.0 KB | 88.0 KB | 1 | ~40 | ~20 |  |
| public.accounts | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~10 | ~4.4k | ~260 |  |
| public.agent_status_history | 1 | 96.0 KB | 8.0 KB | 48.0 KB | ~30 | ~380 | 0 | 2026-12-21 |
| public.chat_sessions | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 6 | ~40 | ~10 |  |
| public.consent_records | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 3 | ~14.1k | ~200 |  |
| public.data_lake_exports | ~120 | 96.0 KB | 24.0 KB | 32.0 KB | 6 | ~320 | ~80 | 2026-12-20 |
| public.learning_completions | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~40 | ~40 | ~1.1k | 2026-12-13 |
| public.live_assist_signals | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 1 | ~3.5k | ~680 |  |
| public.playlist_items | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 5 | ~40 | ~680 |  |
| public.survey_responses | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~20 | ~50 | ~880 |  |
| public.voip_quality_alerts | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~40 | ~1.2k | ~200 | 2026-12-13 |
| public.voip_trunks | 2 | 96.0 KB | 8.0 KB | 48.0 KB | ~40 | ~16.6k | ~70 | 2026-12-13 |
| public.agent_weekly_stats | 4 | 88.0 KB | 8.0 KB | 48.0 KB | ~20 | ~2.6k | ~4k | 2026-12-21 |
| public.renewals | 0 | 88.0 KB | 8.0 KB | 56.0 KB | ~10 | ~120 | ~3.4k | 2026-12-15 |
| public.webhook_inbox | 0 | 88.0 KB | 0 B | 64.0 KB | 0 | ~4k | ~910 | 2026-12-21 |
| public.active_sessions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 0 | ~40 | ~10 |  |
| public.agent_shifts | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 2 | ~40 | 7 |  |
| public.agents | 1 | 80.0 KB | 8.0 KB | 32.0 KB | 0 | ~2.1M | ~100 | 2026-12-21 |
| public.cadence_steps | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~30 | ~4.2k | ~190 | 2026-12-13 |
| public.call_scorecards | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 3 | ~1.6k | ~1.1k |  |
| public.compliance_rules | 6 | 80.0 KB | 8.0 KB | 32.0 KB | 0 | ~80 | 1 | 2026-12-21 |
| public.crm_field_suggestions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 1 | ~40 | ~880 |  |
| public.entity_versions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 2 | ~60 | 4 |  |
| public.geo_restrictions | 0 | 80.0 KB | 8.0 KB | 48.0 KB | 3 | ~70 | ~360 | 2026-12-21 |
| public.holidays | ~10 | 80.0 KB | 8.0 KB | 32.0 KB | ~40 | ~4.5k | ~40 | 2026-12-20 |
| public.redaction_log | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~30 | ~1.7k | 4 | 2026-12-12 |
| public.rls_audit_logs | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 5 | ~1.6k | 0 |  |
| public.schema_migrations | ~120 | 80.0 KB | 32.0 KB | 16.0 KB | 6 | ~1.2k | ~500 |  |
| public.user_profiles | ~10 | 80.0 KB | 8.0 KB | 32.0 KB | ~40 | ~2M | ~125.4k | 2026-12-21 |
| public.webhook_flush_metrics | 0 | 80.0 KB | 0 B | 56.0 KB | 0 | ~1.2k | ~3.2k | 2026-12-21 |
| public.agent_badges | 0 | 72.0 KB | 8.0 KB | 64.0 KB | 9 | ~50 | ~1.1k |  |
| public.call_queues | 0 | 72.0 KB | 0 B | 64.0 KB | 0 | ~40 | 0 |  |
| public.retencao_execucoes | ~110 | 72.0 KB | 16.0 KB | 16.0 KB | 0 | ~340 | 5 | 2026-12-21 |
| public.role_permissions | 0 | 72.0 KB | 8.0 KB | 48.0 KB | 0 | ~120 | ~460 | 2026-12-12 |
| public.voip_recommendation_actions | 0 | 72.0 KB | 0 B | 48.0 KB | 0 | ~70 | ~60 | 2026-12-21 |
| public.bot_conversations | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~40 | 3 |  |
| public.cadence_step_runs | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~40 | ~320 | ~80 | 2026-12-20 |
| public.call_key_moments | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 5 | ~3.5k | ~690 |  |
| public.call_park_orbits | 1 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~60 | 0 |  |
| public.call_recordings | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~120 | ~680 |  |
| public.calling_hours_config | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~520 | ~50.1k |  |
| public.churn_risk_signals | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~10 | ~230 | ~7k |  |
| public.dialer_campaigns | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~40 | ~46.6k | ~10.8k | 2026-12-20 |
| public.evento_publicacao_falha | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~10 | ~20 | 0 |  |
| public.geo_settings | 1 | 64.0 KB | 8.0 KB | 16.0 KB | ~50 | ~7.8k | ~20 | 2026-12-13 |
| public.kb_categories | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~10 | ~40 | ~130 |  |
| public.meeting_summaries | 0 | 64.0 KB | 0 B | 56.0 KB | 0 | ~320 | ~4.2k |  |
| public.outbox | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~10 | ~10 | ~70 |  |
| public.outbox_entregas | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~10 | 3 | ~5.7k |  |
| public.permissions | 0 | 64.0 KB | 8.0 KB | 32.0 KB | 0 | ~1.8k | ~250 | 2026-12-12 |
| public.rh_colaboradores_espelho | ~20 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~90 | ~3.8k |  |
| public.rh_colaboradores_espelho_estado | 1 | 64.0 KB | 8.0 KB | 16.0 KB | ~40 | ~20 | ~250 | 2026-12-20 |
| public.scorecard_responses | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~40 | 4 |  |
| public.time_off_requests | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~40 | 5 |  |
| public.user_preferences | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~10 | ~14.1k | ~1.2k | 2026-12-20 |
| public.webhook_secrets | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~20 | ~650 | ~580 | 2026-12-13 |
| public.call_transcripts_searchable | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~40 | ~680 |  |
| public.deal_pipeline_snapshots | ~20 | 56.0 KB | 8.0 KB | 16.0 KB | ~40 | ~3.5k | ~3.3k | 2026-12-13 |
| public.shift_swap_suggestions | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~40 | ~2.3k |  |
| public.agent_goals | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 3 | ~3.6k | 1 |  |
| public.agent_ring_settings | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | ~50 | 0 |  |
| public.bitrix_departments | 0 | 48.0 KB | 8.0 KB | 16.0 KB | ~30 | ~2.1k | ~50 | 2026-12-20 |
| public.cadences | 0 | 48.0 KB | 8.0 KB | 16.0 KB | ~50 | ~10.8k | ~420 | 2026-12-13 |
| public.call_playlists | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 5 | ~60 | 7 |  |
| public.call_summaries | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~20 | ~3.9k | ~489.7k |  |
| public.compliance_settings | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~40 | ~45k |  |
| public.contact_alerts | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~40 | ~73.2k |  |
| public.learning_modules | 0 | 48.0 KB | 8.0 KB | 16.0 KB | ~30 | ~750 | ~430 | 2026-12-13 |
| public.scheduled_callbacks | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~40 | ~35.9k |  |
| public.scorecard_criteria | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 3 | ~40 | 6 |  |
| public.agent_skills | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | 0 |  |
| public.agent_trunk_assignments | 0 | 40.0 KB | 0 B | 40.0 KB | 0 | ~840 | ~1.1k |  |
| public.blocked_access_logs | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~20 |  |
| public.call_transcriptions | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~1.6k |  |
| public.call_translations | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~4.2k |  |
| public.contact_engagement_patterns | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~3.8k | ~200 |  |
| public.dialer_favorites | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~7.9k |  |
| public.email_tickets | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | 3 |  |
| public.fraud_signals | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~680 |  |
| public.kb_article_views | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | 3 |  |
| public.objection_library | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~50 | 0 |  |
| public.queue_skill_requirements | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | 8 | 0 |  |
| public.ring_groups | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | 0 |  |
| public.tracker_matches | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~680 |  |
| public.user_passkeys | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~170 |  |
| public.agent_devices | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~1.1k | 1 |  |
| public.badges | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~20 | ~240 | ~10 |  |
| public.battle_card_triggers | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 1 |  |
| public.call_queue_members | 0 | 32.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~1.1k |  |
| public.call_records | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~30 | ~200 |  |
| public.coaching_timestamps | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~680 |  |
| public.consent_history | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~200 |  |
| public.deal_revenue_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~200 |  |
| public.evento_destinos | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~10 | ~50 | ~20 |  |
| public.goal_violations | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~60 | 0 |  |
| public.live_sentiment_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~680 |  |
| public.password_reset_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~380 | 0 |  |
| public.queue_audio_prompts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 0 |  |
| public.rate_limit_alerts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~30 |  |
| public.ring_group_members | 0 | 32.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~1.1k |  |
| public.scorecard_templates | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~40 | 5 |  |
| public.success_plans | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 1 |  |
| public.surveys | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 6 | ~230 | ~20 |  |
| public.system_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~40 | ~20 |  |
| public.toll_free_numbers | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 0 |  |
| public.user_allowed_ips | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~10 |  |
| public.user_mfa_settings | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~49.3k |  |
| public.virtual_fax | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 0 |  |
| public.voice_prints | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~34.7k | ~20 |  |
| public.webauthn_challenges | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~10 |  |
| public.account_journey_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 2 |  |
| public.ai_call_triage | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.barge_in_sessions | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~15.6k | ~680 |  |
| public.call_analyses | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~680 |  |
| public.coaching_recommendations | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~1.1k |  |
| public.cultural_hints | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.customer_journey_stages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.evento_inbox | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 2 | 0 |  |
| public.ip_whitelist | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.manager_alerts | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~680 |  |
| public.notification_preferences | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~34.3k |  |
| public.queue_items | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~30 | 0 |  |
| public.queue_metrics_settings | 0 | 24.0 KB | 8.0 KB | 16.0 KB | 0 | ~13.1k | 0 |  |
| public.rate_limit_settings | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~36k | 1 |  |
| public.routing_rules | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 2 |  |
| public.skills | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.sla_policies | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~2.1k |  |
| public.success_plan_milestones | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.topic_detections | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~680 |  |
| public.user_ip_restrictions | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~20 |  |
| public.whisper_messages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~7.8k | ~680 |  |
| public.battle_cards | 0 | 16.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |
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
| public.hold_alert_settings | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | ~7.8k | 1 |  |
| public.voip_monitoring_settings | 0 | 8.0 KB | 0 B | 8.0 KB | 0 | ~40 | 0 |  |


## Índices nunca usados (candidatos a remoção; ignore PK/UNIQUE)

| índice | tabela | tamanho |
|---|---|---|
| idx_client_errors_open | public.client_errors | 232.0 KB |
| idx_client_errors_route_trgm | public.client_errors | 248.0 KB |
| idx_kb_articles_search | public.kb_articles | 88.0 KB |
| idx_notifications_unread_user | public.notifications | 152.0 KB |


## Storage

| bucket | objetos (~) | tamanho |
|---|---|---|
| data-lake-exports | 4 | 81.0 KB |


## Auth (agregados)

| métrica | valor |
|---|---|
| usuários (~) | ~10 |
| confirmados (~) | 8 |
| criados últimos 30d (~) | 3 |

| provider | usuários (~) |
|---|---|
| email | ~10 |
| google | 1 |


## Consultas mais custosas (pg_stat_statements, desde o último reset)
| role | chamadas (~) | total ms (~) | média ms | query |
|---|---|---|---|---|
| postgres | ~60 | ~353.3k | 6309.13 | `SELECT schema, "table", column_name, grantee, string_agg(privilege_type, $1 ORDER BY privilege_type) AS privileges FROM ( SELECT n.nspname AS schema, c.relname AS "table", a.attname AS column_name, COALESCE(g.rolname, $2` |
| postgres | 9 | ~108.3k | 12038.85 | `insert into public.call_quality_metrics (agent_name, mos_avg, quality_label, created_at) select $1 \|\| (g % $2), ($3 + (g % $4) * $5)::numeric(3,2), $6, now() - (g % $7) * interval $8 from generate_series($9, $10) g` |
| postgres | ~60 | ~82.8k | 1479.39 | `SELECT public.check_cron_health()` |
| postgres | ~5k | ~72.6k | 14.44 | `SELECT net.http_post( url := public.edge_function_url($1), headers := jsonb_build_object( $2, $3, $4, $5 \|\| ( SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = $6 ) ), body := jsonb_build_object($7, $8) )` |
| postgres | ~60 | ~58.2k | 1039.56 | `SELECT jobid, runid, status, start_time, end_time, EXTRACT($2 FROM (end_time - start_time))::numeric(10,2) AS seconds, left(return_message, $3) AS return_message FROM (SELECT *, row_number() OVER (PARTITION BY jobid ORDE` |
| service_role | ~670 | ~42k | 62.75 | `WITH pgrst_source AS (UPDATE "public"."voip_trunks" SET "last_health_checked_at" = "pgrst_body"."last_health_checked_at", "last_health_latency_ms" = "pgrst_body"."last_health_latency_ms", "last_health_status" = "pgrst_bo` |
| postgres | ~60 | ~22.2k | 395.87 | `SELECT n.nspname AS schema, c.relname AS "table", a.attnum AS position, a.attname AS name, format_type(a.atttypid, a.atttypmod) AS type, NOT a.attnotnull AS nullable, pg_get_expr(d.adbin, d.adrelid) AS "default", NULLIF(` |
| postgres | ~60 | ~18.9k | 337.03 | `SELECT e.extname AS name, e.extversion AS version, n.nspname AS schema, (SELECT default_version FROM pg_available_extensions a WHERE a.name = e.extname) AS available_version FROM pg_extension e JOIN pg_namespace n ON n.o` |
| authenticated | ~1.3k | ~16.2k | 12.43 | `WITH pgrst_source AS (INSERT INTO "public"."performance_metrics"("metric_name", "metric_value", "navigation_type", "rating", "url", "user_agent", "user_id") SELECT "pgrst_body"."metric_name", "pgrst_body"."metric_value",` |
| authenticated | ~20 | ~15.9k | 881.80 | `WITH pgrst_source AS ( SELECT "public"."audit_logs".* FROM "public"."audit_logs" ORDER BY "public"."audit_logs"."created_at" DESC LIMIT $1 OFFSET $2 ) SELECT $3::bigint AS total_result_set, pg_catalog.count(_postgrest_t)` |
| postgres | ~60 | ~12.8k | 227.93 | `SELECT n.nspname AS schema, p.proname AS name, pg_get_function_identity_arguments(p.oid) AS args, pg_get_function_result(p.oid) AS returns, l.lanname AS language, CASE p.prokind WHEN $1 THEN $2 WHEN $3 THEN $4 WHEN $5 TH` |
| service_role | ~600 | ~12.6k | 20.78 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_ip_address", "_endpoint", "_user_id" FROM json_to_record(pgrst_payload.json_data) AS _("_ip_address" tex` |
| service_role | ~5k | ~11.6k | 2.30 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "p_nome", "p_token" FROM json_to_record(pgrst_payload.json_data) AS _("p_nome" text, "p_token" text) LIMIT` |
| service_role | ~670 | ~11.3k | 16.89 | `WITH pgrst_source AS (INSERT INTO "public"."voip_trunk_health_checks"("error_message", "latency_ms", "reachable", "trunk_id") SELECT "pgrst_body"."error_message", "pgrst_body"."latency_ms", "pgrst_body"."reachable", "pgr` |
| postgres | ~60 | ~11.3k | 201.07 | `SELECT public.check_queue_health()` |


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
