# Cron (pg_cron)

Horários em UTC. Execuções recentes em `cron-runs.md`.

| id | nome | schedule | ativo | database | usuário | comando |
|---|---|---|---|---|---|---|
| 56 | deal-pipeline-snapshot-daily | `5 3 * * *` | sim | postgres | postgres | ` SELECT public.snapshot_deals_daily(); ` |
| 67 | crm-sync-queue | `*/5 * * * *` | sim | postgres | postgres | `   SELECT net.http_post(     url := public.edge_function_url('sync-crm-queue'),     headers := jsonb_build_object(       'Content-Type', 'application/json',       'Authorization', 'Bearer ' \|\| (         SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'crm_sync_cron_token'       )     ),     body := jsonb_build_object('trigger', 'cron', 'limit', 50)   )   WHERE EXISTS (     SELECT 1       FROM public.crm_sync_queue q      WHERE q.status IN ('pending', 'failed')        AND q.next_retry_at <= now()        AND coalesce(q.attempts, 0) < 5   );   ` |
| 68 | cadence-tick | `*/15 * * * *` | sim | postgres | postgres | ` select public.cadence_tick(200); ` |
| 80 | cron-watchdog-hourly | `5 * * * *` | sim | postgres | postgres | ` SELECT public.check_cron_health(); SELECT public.check_queue_health(); ` |
| 83 | purge-webhook-inbox | `20 4 * * *` | sim | postgres | postgres | ` SELECT public.purge_webhook_inbox(30); ` |
| 85 | queue-metrics-check | `*/5 * * * *` | sim | postgres | postgres | `   SELECT net.http_post(     url := public.edge_function_url('check-queue-metrics'),     headers := jsonb_build_object(       'Content-Type', 'application/json',       'Authorization', 'Bearer ' \|\| (         SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'queue_metrics_cron_token'       )     ),     body := jsonb_build_object('trigger', 'cron')   );   ` |
| 86 | retencao-logs-diaria | `5 4 * * *` | sim | postgres | postgres | `   select public.retencao_limpar_cron_detalhes(7);   select public.retencao_apagar_lote('login_attempts', 90);   select public.retencao_apagar_lote('call_quality_metrics', 180);   select public.retencao_apagar_lote('voip_trunk_health_checks', 30);   select public.retencao_apagar_lote('rls_audit_logs', 30);   select public.retencao_apagar_lote('webhook_flush_metrics', 30);   ` |
| 89 | data-lake-flush-daily | `0 3 * * *` | sim | postgres | postgres | `   SELECT net.http_post(     url := public.edge_function_url('data-lake-flush'),     headers := jsonb_build_object(       'Content-Type', 'application/json',       'Authorization', 'Bearer ' \|\| (         SELECT decrypted_secret FROM vault.decrypted_secrets         WHERE name = 'data_lake_cron_token'       )     ),     body := jsonb_build_object('trigger', 'cron'),     timeout_milliseconds := 120000   );   ` |
| 90 | enforce-sla | `*/10 * * * *` | sim | postgres | postgres | `   SELECT net.http_post(     url := public.edge_function_url('enforce-sla'),     headers := jsonb_build_object(       'Content-Type', 'application/json',       'Authorization', 'Bearer ' \|\| (         SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'enforce_sla_cron_token'       )     ),     body := jsonb_build_object('trigger', 'cron')   );   ` |
| 91 | voip-trunks-healthcheck | `*/5 * * * *` | sim | postgres | postgres | `   SELECT net.http_post(     url := public.edge_function_url('voip-trunks-healthcheck'),     headers := jsonb_build_object(       'Content-Type', 'application/json',       'Authorization', 'Bearer ' \|\| (         SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'trunk_health_cron_token'       )     ),     body := jsonb_build_object('trigger', 'cron')   );   ` |
| 92 | retencao_logs_diaria | `20 4 * * *` | sim | postgres | postgres | `       SELECT public.purgar_logs_por_classe(5000);       SELECT public.purgar_cron_job_run_details(30);     ` |
| 93 | cleanup-lock-conflicts-weekly | `0 3 * * 0` | sim | postgres | postgres | `   SELECT net.http_post(     url := public.edge_function_url('cleanup-lock-conflicts'),     headers := jsonb_build_object(       'Content-Type', 'application/json',       'Authorization', 'Bearer ' \|\| (         SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'cleanup_lock_conflicts_cron_token'       )     ),     body := jsonb_build_object('trigger', 'cron')   );   ` |
| 95 | dialer-pacing-tick | `* * * * *` | sim | postgres | postgres | `   SELECT net.http_post(     url := public.edge_function_url('dialer-pacing-tick'),     headers := jsonb_build_object(       'Content-Type', 'application/json',       'Authorization', 'Bearer ' \|\| (         SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'dialer_cron_token'       )     ),     body := jsonb_build_object('trigger', 'cron')   );   ` |
| 96 | generate-coaching-tracks-daily | `15 3 * * *` | sim | postgres | postgres | `   SELECT net.http_post(     url := public.edge_function_url('generate-coaching-track'),     headers := jsonb_build_object(       'Content-Type', 'application/json',       'Authorization', 'Bearer ' \|\| (         SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'coaching_cron_token'       )     ),     body := jsonb_build_object('trigger', 'cron')   );   ` |
| 98 | sync-colaboradores-dp-limpar-respostas | `25 * * * *` | sim | postgres | postgres | `     DELETE FROM net._http_response WHERE created < now() - interval '1 day';   ` |
| 131 | daily-cleanup-old-logs | `15 3 * * *` | sim | postgres | postgres | `SELECT public.cleanup_old_logs();` |
| 132 | daily-indices-sem-uso | `50 3 * * *` | sim | postgres | postgres | `SELECT public.registrar_indices_sem_uso();` |
| 133 | weekly-pgss-reset | `0 4 * * 0` | sim | postgres | postgres | `SELECT pg_stat_statements_reset();` |
| 134 | weekly-bloat-monitor | `0 5 * * 0` | sim | postgres | postgres | `SELECT public.notify_bloat_hotspots();` |
| 135 | weekly-idle-index-monitor | `30 5 * * 0` | sim | postgres | postgres | `SELECT public.notify_idle_indexes();` |
| 136 | quarterly-reset-index-stats | `0 6 1 1,4,7,10 *` | sim | postgres | postgres | `SELECT public.reset_public_index_stats();` |
| 137 | vacuum-hot-audit-logs | `30 4 * * 0` | sim | postgres | postgres | `VACUUM (ANALYZE) public.audit_logs;` |
| 138 | vacuum-hot-performance-metrics | `32 4 * * 0` | sim | postgres | postgres | `VACUUM (ANALYZE) public.performance_metrics;` |
| 139 | vacuum-hot-call-quality-metrics | `34 4 * * 0` | sim | postgres | postgres | `VACUUM (ANALYZE) public.call_quality_metrics;` |
| 140 | vacuum-hot-rate-limit-logs | `36 4 * * 0` | sim | postgres | postgres | `VACUUM (ANALYZE) public.rate_limit_logs;` |
| 141 | vacuum-hot-notifications | `38 4 * * 0` | sim | postgres | postgres | `VACUUM (ANALYZE) public.notifications;` |
| 142 | vacuum-hot-call-sessions | `40 4 * * 0` | sim | postgres | postgres | `VACUUM (ANALYZE) public.call_sessions;` |
| 143 | vacuum-hot-dialer-queue | `42 4 * * 0` | sim | postgres | postgres | `VACUUM (ANALYZE) public.dialer_queue;` |
| 144 | vacuum-hot-voip-quality-alerts | `44 4 * * 0` | sim | postgres | postgres | `VACUUM (ANALYZE) public.voip_quality_alerts;` |
| 145 | vacuum-hot-login-attempts | `46 4 * * 0` | sim | postgres | postgres | `VACUUM (ANALYZE) public.login_attempts;` |
| 146 | vacuum-hot-call-control-audit-logs | `48 4 * * 0` | sim | postgres | postgres | `VACUUM (ANALYZE) public.call_control_audit_logs;` |
| 147 | sync-colaboradores-dp-hourly | `20 * * * *` | sim | postgres | postgres | `SELECT public.rh_espelho_sincronizar();` |
