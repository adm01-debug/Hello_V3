# Métricas (voláteis — mudam sem alteração de schema)

Valores aproximados de propósito, para não gerar commits a cada coleta. Fora de `snapshot.json`; o bruto está em `stats.json`.

## Banco

| métrica | valor |
|---|---|
| tamanho | 169.1 MB |
| schema public | 117.4 MB |


## Tabelas (ordenadas por tamanho)

| tabela | linhas (~) | total | heap | índices | linhas mortas (~) | seq scans (~) | idx scans (~) | último autovacuum |
|---|---|---|---|---|---|---|---|---|
| public.call_quality_metrics | 0 | 42.8 MB | 20.8 MB | 21.9 MB | 0 | ~37.6k | ~6.8k | 2026-12-20 |
| public.performance_metrics | ~105.2k | 35.4 MB | 26.2 MB | 9.1 MB | ~280 | ~110 | ~70 | 2026-12-12 |
| public.rate_limit_logs | ~2.7k | 9.1 MB | 3.9 MB | 5.2 MB | 6 | ~50 | ~67.3k | 2026-12-20 |
| public.client_errors | ~4.8k | 7.2 MB | 5.9 MB | 1.3 MB | ~90 | ~230 | ~2k | 2026-12-12 |
| public.audit_logs | ~3.8k | 6.7 MB | 5.0 MB | 1.6 MB | ~150 | ~1.5k | ~21.1k | 2026-12-18 |
| public.login_attempts | ~4.9k | 2.3 MB | 1.1 MB | 1.1 MB | ~20 | ~40 | ~800 | 2026-12-12 |
| public.notifications | ~2.3k | 2.1 MB | 1.5 MB | 632.0 KB | ~50 | ~11.5k | ~44.1k | 2026-12-13 |
| public.voip_trunk_health_checks | ~3.6k | 1016.0 KB | 480.0 KB | 496.0 KB | ~20 | ~2.4k | ~2.7k | 2026-12-16 |
| public.account_lockouts | ~810 | 408.0 KB | 112.0 KB | 256.0 KB | ~190 | ~1.4k | ~14.3k | 2026-12-13 |
| public.call_sessions | 0 | 352.0 KB | 8.0 KB | 320.0 KB | 8 | ~31.5k | ~106.8k | 2026-12-20 |
| public.call_control_audit_logs | ~120 | 344.0 KB | 208.0 KB | 96.0 KB | ~60 | ~190 | ~30 | 2026-12-20 |
| public.kb_articles | ~20 | 320.0 KB | 40.0 KB | 224.0 KB | ~10 | ~810 | ~360 | 2026-12-13 |
| public.contacts | 1 | 256.0 KB | 16.0 KB | 200.0 KB | ~50 | ~81k | ~11.2k | 2026-12-13 |
| public.voip_trunk_usage_metrics | 3 | 160.0 KB | 8.0 KB | 144.0 KB | 0 | ~1.8k | 0 |  |
| public.conversations | 1 | 152.0 KB | 8.0 KB | 136.0 KB | 5 | ~9.9k | ~1.8k |  |
| public.call_alerts | 0 | 136.0 KB | 0 B | 112.0 KB | 0 | ~48.2k | ~74.2k | 2026-12-12 |
| public.cadence_enrollments | 0 | 128.0 KB | 8.0 KB | 96.0 KB | ~10 | ~9k | ~300 | 2026-12-20 |
| public.coaching_assignments | 4 | 128.0 KB | 8.0 KB | 80.0 KB | ~20 | ~1.2k | ~30 | 2026-12-13 |
| public.dialer_queue | 0 | 120.0 KB | 0 B | 96.0 KB | 0 | ~5.6k | ~3.4k | 2026-12-20 |
| public.index_drop_audit | ~220 | 120.0 KB | 48.0 KB | 40.0 KB | 0 | ~230 | 0 |  |
| public.user_roles | 5 | 120.0 KB | 8.0 KB | 80.0 KB | ~10 | ~15M | 8 | 2026-12-20 |
| public.contact_interactions | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~40 | ~1k | ~610 | 2026-12-13 |
| public.conversation_messages | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~40 | ~1.3k | 7 | 2026-12-13 |
| public.crm_sync_queue | 0 | 112.0 KB | 0 B | 88.0 KB | 0 | ~12.3k | ~2.2k | 2026-12-20 |
| public.dnc_list | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~10 | ~45.7k | ~1.8k | 2026-12-15 |
| public.geo_access_logs | 0 | 112.0 KB | 8.0 KB | 96.0 KB | 6 | ~40 | 6 |  |
| public.hold_events | 0 | 112.0 KB | 8.0 KB | 80.0 KB | ~20 | ~27.3k | ~2.9k | 2026-12-15 |
| public.optimistic_lock_conflicts | ~190 | 112.0 KB | 24.0 KB | 48.0 KB | ~10 | ~11.4k | ~65.2k | 2026-11-29 |
| public.parked_calls | 0 | 112.0 KB | 8.0 KB | 96.0 KB | 3 | ~70 | ~690 |  |
| public.deals | 0 | 104.0 KB | 0 B | 80.0 KB | 0 | ~5.3k | ~280 | 2026-12-12 |
| public.kb_article_history | ~20 | 104.0 KB | 16.0 KB | 48.0 KB | ~10 | ~670 | ~70 | 2026-12-13 |
| public.saved_filters | 0 | 104.0 KB | 8.0 KB | 88.0 KB | 1 | ~40 | ~20 |  |
| public.accounts | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~10 | ~4.3k | ~250 |  |
| public.agent_status_history | 1 | 96.0 KB | 8.0 KB | 48.0 KB | ~10 | ~350 | 0 | 2026-12-20 |
| public.chat_sessions | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 6 | ~40 | ~10 |  |
| public.consent_records | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 3 | ~13.9k | ~200 |  |
| public.data_lake_exports | ~120 | 96.0 KB | 24.0 KB | 32.0 KB | 0 | ~320 | ~70 | 2026-12-20 |
| public.learning_completions | 0 | 96.0 KB | 8.0 KB | 64.0 KB | ~20 | ~40 | ~1.1k | 2026-12-13 |
| public.live_assist_signals | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 1 | ~3.5k | ~660 |  |
| public.playlist_items | 0 | 96.0 KB | 8.0 KB | 80.0 KB | 5 | ~40 | ~670 |  |
| public.survey_responses | 0 | 96.0 KB | 8.0 KB | 80.0 KB | ~20 | ~50 | ~870 |  |
| public.voip_quality_alerts | 0 | 96.0 KB | 8.0 KB | 64.0 KB | 8 | ~1.1k | ~200 | 2026-12-13 |
| public.voip_recommendation_actions | 0 | 96.0 KB | 16.0 KB | 48.0 KB | ~40 | ~70 | ~50 |  |
| public.voip_trunks | 2 | 96.0 KB | 8.0 KB | 48.0 KB | ~40 | ~14.4k | ~60 | 2026-12-13 |
| public.webhook_inbox | 0 | 96.0 KB | 8.0 KB | 64.0 KB | 7 | ~3.8k | ~890 | 2026-12-20 |
| public.agent_weekly_stats | 4 | 88.0 KB | 8.0 KB | 48.0 KB | 0 | ~2.5k | ~3.9k | 2026-12-20 |
| public.renewals | 0 | 88.0 KB | 8.0 KB | 56.0 KB | 5 | ~120 | ~3.4k | 2026-12-15 |
| public.webhook_flush_metrics | 0 | 88.0 KB | 8.0 KB | 56.0 KB | ~30 | ~1.1k | ~3.2k | 2026-12-13 |
| public.active_sessions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 0 | ~40 | ~10 |  |
| public.agent_shifts | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 2 | ~40 | 7 |  |
| public.agents | 1 | 80.0 KB | 8.0 KB | 32.0 KB | 7 | ~2M | ~90 | 2026-12-20 |
| public.cadence_steps | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~20 | ~4.1k | ~190 | 2026-12-13 |
| public.call_scorecards | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 3 | ~1.6k | ~1.1k |  |
| public.compliance_rules | 6 | 80.0 KB | 8.0 KB | 32.0 KB | ~20 | ~80 | 1 | 2026-12-19 |
| public.crm_field_suggestions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 1 | ~40 | ~870 |  |
| public.entity_versions | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 2 | ~60 | 4 |  |
| public.geo_restrictions | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~50 | ~70 | ~350 | 2026-12-12 |
| public.holidays | ~10 | 80.0 KB | 8.0 KB | 32.0 KB | 0 | ~4.3k | ~40 | 2026-12-20 |
| public.redaction_log | 0 | 80.0 KB | 8.0 KB | 48.0 KB | ~30 | ~1.7k | 4 | 2026-12-12 |
| public.rls_audit_logs | 0 | 80.0 KB | 8.0 KB | 64.0 KB | 5 | ~1.5k | 0 |  |
| public.schema_migrations | ~120 | 80.0 KB | 32.0 KB | 16.0 KB | 6 | ~1.2k | ~480 |  |
| public.user_profiles | ~10 | 80.0 KB | 8.0 KB | 32.0 KB | ~30 | ~2M | ~123.1k | 2026-12-20 |
| public.agent_badges | 0 | 72.0 KB | 8.0 KB | 64.0 KB | 9 | ~50 | ~1.1k |  |
| public.call_queues | 0 | 72.0 KB | 0 B | 64.0 KB | 0 | ~40 | 0 |  |
| public.retencao_execucoes | ~70 | 72.0 KB | 16.0 KB | 16.0 KB | ~20 | ~320 | 5 | 2026-12-15 |
| public.role_permissions | 0 | 72.0 KB | 8.0 KB | 48.0 KB | 0 | ~110 | ~420 | 2026-12-12 |
| public.bot_conversations | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~40 | 3 |  |
| public.call_key_moments | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 5 | ~3.5k | ~670 |  |
| public.call_park_orbits | 1 | 64.0 KB | 8.0 KB | 48.0 KB | 0 | ~60 | 0 |  |
| public.call_recordings | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~120 | ~670 |  |
| public.calling_hours_config | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~40 | ~520 | ~49.3k |  |
| public.churn_risk_signals | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~10 | ~220 | ~6.9k |  |
| public.dialer_campaigns | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~20 | ~43.4k | ~10.8k | 2026-12-20 |
| public.evento_publicacao_falha | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 4 | 7 | 0 |  |
| public.geo_settings | 1 | 64.0 KB | 8.0 KB | 16.0 KB | ~30 | ~7.7k | ~20 | 2026-12-13 |
| public.kb_categories | 0 | 64.0 KB | 8.0 KB | 48.0 KB | ~10 | ~40 | ~130 |  |
| public.meeting_summaries | 0 | 64.0 KB | 0 B | 56.0 KB | 0 | ~320 | ~4.2k |  |
| public.outbox | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 4 | 7 | ~20 |  |
| public.outbox_entregas | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 4 | 3 | ~130 |  |
| public.permissions | 0 | 64.0 KB | 8.0 KB | 32.0 KB | 0 | ~1.6k | ~250 | 2026-12-12 |
| public.rh_colaboradores_espelho | ~20 | 64.0 KB | 8.0 KB | 48.0 KB | ~20 | ~70 | ~3.1k |  |
| public.rh_colaboradores_espelho_estado | 1 | 64.0 KB | 8.0 KB | 16.0 KB | ~40 | ~20 | ~200 | 2026-12-18 |
| public.scorecard_responses | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 3 | ~40 | 4 |  |
| public.time_off_requests | 0 | 64.0 KB | 8.0 KB | 48.0 KB | 2 | ~40 | 5 |  |
| public.webhook_secrets | 0 | 64.0 KB | 8.0 KB | 32.0 KB | ~10 | ~630 | ~560 | 2026-12-13 |
| public.cadence_step_runs | 0 | 56.0 KB | 0 B | 32.0 KB | 0 | ~320 | ~80 | 2026-12-20 |
| public.call_transcripts_searchable | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~40 | ~670 |  |
| public.deal_pipeline_snapshots | ~20 | 56.0 KB | 8.0 KB | 16.0 KB | ~30 | ~3.4k | ~3.2k | 2026-12-13 |
| public.shift_swap_suggestions | 0 | 56.0 KB | 0 B | 48.0 KB | 0 | ~40 | ~2.2k |  |
| public.user_preferences | 0 | 56.0 KB | 0 B | 32.0 KB | 0 | ~13.4k | ~1.2k | 2026-12-20 |
| public.agent_goals | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 3 | ~3.5k | 1 |  |
| public.agent_ring_settings | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 1 | ~50 | 0 |  |
| public.bitrix_departments | 0 | 48.0 KB | 8.0 KB | 16.0 KB | 6 | ~2k | ~50 | 2026-12-20 |
| public.cadences | 0 | 48.0 KB | 8.0 KB | 16.0 KB | ~30 | ~10.5k | ~420 | 2026-12-13 |
| public.call_playlists | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 5 | ~60 | 7 |  |
| public.call_summaries | 0 | 48.0 KB | 8.0 KB | 32.0 KB | ~20 | ~3.9k | ~489.6k |  |
| public.compliance_settings | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 0 | ~40 | ~44.3k |  |
| public.contact_alerts | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~40 | ~72.2k |  |
| public.learning_modules | 0 | 48.0 KB | 8.0 KB | 16.0 KB | ~20 | ~730 | ~430 | 2026-12-13 |
| public.scheduled_callbacks | 0 | 48.0 KB | 0 B | 40.0 KB | 0 | ~40 | ~35.6k |  |
| public.scorecard_criteria | 0 | 48.0 KB | 8.0 KB | 32.0 KB | 3 | ~40 | 6 |  |
| public.agent_skills | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | 0 |  |
| public.agent_trunk_assignments | 0 | 40.0 KB | 0 B | 40.0 KB | 0 | ~810 | ~1.1k |  |
| public.blocked_access_logs | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~20 |  |
| public.call_transcriptions | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~1.6k |  |
| public.call_translations | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~4.1k |  |
| public.contact_engagement_patterns | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~3.8k | ~200 |  |
| public.dialer_favorites | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~7.8k |  |
| public.email_tickets | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | 3 |  |
| public.fraud_signals | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~670 |  |
| public.kb_article_views | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | 3 |  |
| public.objection_library | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~50 | 0 |  |
| public.queue_skill_requirements | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | 8 | 0 |  |
| public.ring_groups | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | 0 |  |
| public.tracker_matches | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~660 |  |
| public.user_passkeys | 0 | 40.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~170 |  |
| public.agent_devices | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~1.1k | 1 |  |
| public.badges | 0 | 32.0 KB | 8.0 KB | 16.0 KB | ~20 | ~240 | ~10 |  |
| public.battle_card_triggers | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 1 |  |
| public.call_queue_members | 0 | 32.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~1.1k |  |
| public.call_records | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~30 | ~200 |  |
| public.coaching_timestamps | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~660 |  |
| public.consent_history | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~200 |  |
| public.deal_revenue_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~200 |  |
| public.evento_destinos | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 4 | ~20 | 4 |  |
| public.goal_violations | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~60 | 0 |  |
| public.live_sentiment_snapshots | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~670 |  |
| public.password_reset_requests | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~380 | 0 |  |
| public.queue_audio_prompts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 0 |  |
| public.rate_limit_alerts | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~30 |  |
| public.ring_group_members | 0 | 32.0 KB | 0 B | 32.0 KB | 0 | ~40 | ~1.1k |  |
| public.scorecard_templates | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 1 | ~40 | 5 |  |
| public.success_plans | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 1 |  |
| public.surveys | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 6 | ~230 | ~20 |  |
| public.system_settings | 0 | 32.0 KB | 8.0 KB | 16.0 KB | 0 | ~40 | ~10 |  |
| public.toll_free_numbers | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 0 |  |
| public.user_allowed_ips | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~10 |  |
| public.user_mfa_settings | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~48.7k |  |
| public.virtual_fax | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | 0 |  |
| public.voice_prints | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~34.2k | ~20 |  |
| public.webauthn_challenges | 0 | 32.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~10 |  |
| public.account_journey_history | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 2 |  |
| public.ai_call_triage | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~20 | 0 |  |
| public.barge_in_sessions | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~15.4k | ~660 |  |
| public.call_analyses | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~660 |  |
| public.coaching_recommendations | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~1.1k |  |
| public.cultural_hints | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.customer_journey_stages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.evento_inbox | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | 2 | 0 |  |
| public.ip_whitelist | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.manager_alerts | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~660 |  |
| public.notification_preferences | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~33.8k |  |
| public.queue_items | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~30 | 0 |  |
| public.queue_metrics_settings | 0 | 24.0 KB | 8.0 KB | 16.0 KB | 0 | ~12.3k | 0 |  |
| public.rate_limit_settings | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~35.5k | 1 |  |
| public.routing_rules | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 2 |  |
| public.skills | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.sla_policies | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~1.8k |  |
| public.success_plan_milestones | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | 0 |  |
| public.topic_detections | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~40 | ~660 |  |
| public.user_ip_restrictions | 0 | 24.0 KB | 0 B | 24.0 KB | 0 | ~40 | ~20 |  |
| public.whisper_messages | 0 | 24.0 KB | 0 B | 16.0 KB | 0 | ~7.7k | ~660 |  |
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
| idx_notifications_unread_user | public.notifications | 144.0 KB |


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
| postgres | ~10 | ~62.9k | 6289.40 | `SELECT schema, "table", column_name, grantee, string_agg(privilege_type, $1 ORDER BY privilege_type) AS privileges FROM ( SELECT n.nspname AS schema, c.relname AS "table", a.attname AS column_name, COALESCE(g.rolname, $2` |
| postgres | 2 | ~31.9k | 15932.94 | `insert into public.call_quality_metrics (agent_name, mos_avg, quality_label, created_at) select $1 \|\| (g % $2), ($3 + (g % $4) * $5)::numeric(3,2), $6, now() - (g % $7) * interval $8 from generate_series($9, $10) g` |
| postgres | ~10 | ~13.6k | 1361.24 | `SELECT public.check_cron_health()` |
| postgres | ~830 | ~11.8k | 14.27 | `SELECT net.http_post( url := public.edge_function_url($1), headers := jsonb_build_object( $2, $3, $4, $5 \|\| ( SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = $6 ) ), body := jsonb_build_object($7, $8) )` |
| postgres | ~10 | ~8.9k | 890.96 | `SELECT jobid, runid, status, start_time, end_time, EXTRACT($2 FROM (end_time - start_time))::numeric(10,2) AS seconds, left(return_message, $3) AS return_message FROM (SELECT *, row_number() OVER (PARTITION BY jobid ORDE` |
| postgres | ~10 | ~8.8k | 883.40 | `SELECT n.nspname AS schema, c.relname AS "table", a.attnum AS position, a.attname AS name, format_type(a.atttypid, a.atttypmod) AS type, NOT a.attnotnull AS nullable, pg_get_expr(d.adbin, d.adrelid) AS "default", NULLIF(` |
| postgres | 1 | ~8.1k | 8105.85 | `insert into public.audit_logs (user_email, resource_type, created_at) select case when g % $1 = $2 then $3 else $4 \|\| g \|\| $5 end, $6, now() - (g % $7) * interval $8 from generate_series($9, $10) g` |
| service_role | ~110 | ~7.2k | 65.01 | `WITH pgrst_source AS (UPDATE "public"."voip_trunks" SET "last_health_checked_at" = "pgrst_body"."last_health_checked_at", "last_health_latency_ms" = "pgrst_body"."last_health_latency_ms", "last_health_status" = "pgrst_bo` |
| postgres | ~10 | ~6.2k | 620.84 | `SELECT n.nspname AS schema, p.proname AS name, pg_get_function_identity_arguments(p.oid) AS args, pg_get_function_result(p.oid) AS returns, l.lanname AS language, CASE p.prokind WHEN $1 THEN $2 WHEN $3 THEN $4 WHEN $5 TH` |
| postgres | ~10 | ~4.6k | 461.59 | `SELECT e.extname AS name, e.extversion AS version, n.nspname AS schema, (SELECT default_version FROM pg_available_extensions a WHERE a.name = e.extname) AS available_version FROM pg_extension e JOIN pg_namespace n ON n.o` |
| authenticated | ~220 | ~4.5k | 20.37 | `WITH pgrst_source AS (INSERT INTO "public"."performance_metrics"("metric_name", "metric_value", "navigation_type", "rating", "url", "user_agent", "user_id") SELECT "pgrst_body"."metric_name", "pgrst_body"."metric_value",` |
| postgres | ~10 | ~3.9k | 385.14 | `SELECT n.nspname AS schema, c.relname AS name, CASE c.relkind WHEN $1 THEN $2 ELSE $3 END AS kind, pg_get_viewdef(c.oid, $4) AS definition, c.reloptions AS options, pg_get_userbyid(c.relowner) AS owner, obj_description(c` |
| service_role | ~100 | ~2.8k | 27.30 | `WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SELECT "_ip_address", "_endpoint", "_user_id" FROM json_to_record(pgrst_payload.json_data) AS _("_ip_address" tex` |
| postgres | 1 | ~2.7k | 2747.39 | `insert into public.conversations (channel, subject, last_message_at) select $1, $2 \|\| (g % $3) \|\| case when g % $4 = $5 then $6 else $7 end, now() - (g % $8) * interval $9 from generate_series($10, $11) g` |
| postgres | 1 | ~2.7k | 2733.27 | `insert into public.client_errors (route, occurred_at) select $1 \|\| (g % $2) \|\| case when g % $3 = $4 then $5 else $6 end, now() - (g % $7) * interval $8 from generate_series($9, $10) g` |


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
      "version": "v2.200.0"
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
      "node": "realtime@2600:1f1c:c90:ad00:4403:d50b:4e44:4c45",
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
