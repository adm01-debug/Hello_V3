-- Jobs de manutencao versionados desde 2026-07 mas ausentes em producao
-- (cron.job tem 18 jobs e nenhum destes). Reagenda de forma idempotente:
-- o agendamento anterior nao existe mais, entao unschedule + schedule sempre
-- deixa o mesmo estado final.
--
-- VACUUM nao roda dentro de transacao/funcao e um comando do pg_cron aceita um
-- unico statement: por isso cada tabela quente tem o seu proprio job em vez do
-- job unico com 10 VACUUMs que nunca executou.
--
-- `daily-indices-sem-uso` fecha o outro lado da etapa 294: a migration
-- 20261205005500 deixou `registrar_indices_sem_uso()` para "gravar o retrato do
-- dia" dos indices com idx_scan = 0, mas nenhum job a chama - `index_drop_audit`
-- continua com os 36 registros antigos. Sem o retrato diario, `descartar_indice`
-- (que so aceita indice ja registrado) nunca tem o que descartar.

DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT jobname FROM cron.job
    WHERE jobname LIKE 'vacuum-hot-%'
       OR jobname IN (
         'daily-cleanup-old-logs',
         'daily-indices-sem-uso',
         'weekly-pgss-reset',
         'weekly-bloat-monitor',
         'weekly-idle-index-monitor',
         'quarterly-reset-index-stats',
         'weekly-vacuum-analyze-hot-tables'
       )
  LOOP
    PERFORM cron.unschedule(r.jobname);
  END LOOP;
EXCEPTION WHEN OTHERS THEN
  NULL; -- cron.job fora do ar nao pode impedir o resto da migration
END $$;

SELECT cron.schedule(
  'daily-cleanup-old-logs', '15 3 * * *',
  $$SELECT public.cleanup_old_logs();$$
);

SELECT cron.schedule(
  'daily-indices-sem-uso', '50 3 * * *',
  $$SELECT public.registrar_indices_sem_uso();$$
);

SELECT cron.schedule(
  'weekly-pgss-reset', '0 4 * * 0',
  $$SELECT pg_stat_statements_reset();$$
);

SELECT cron.schedule(
  'weekly-bloat-monitor', '0 5 * * 0',
  $$SELECT public.notify_bloat_hotspots();$$
);

SELECT cron.schedule(
  'weekly-idle-index-monitor', '30 5 * * 0',
  $$SELECT public.notify_idle_indexes();$$
);

SELECT cron.schedule(
  'quarterly-reset-index-stats', '0 6 1 1,4,7,10 *',
  $$SELECT public.reset_public_index_stats();$$
);

SELECT cron.schedule('vacuum-hot-audit-logs', '30 4 * * 0', $$VACUUM (ANALYZE) public.audit_logs;$$);
SELECT cron.schedule('vacuum-hot-performance-metrics', '32 4 * * 0', $$VACUUM (ANALYZE) public.performance_metrics;$$);
SELECT cron.schedule('vacuum-hot-call-quality-metrics', '34 4 * * 0', $$VACUUM (ANALYZE) public.call_quality_metrics;$$);
SELECT cron.schedule('vacuum-hot-rate-limit-logs', '36 4 * * 0', $$VACUUM (ANALYZE) public.rate_limit_logs;$$);
SELECT cron.schedule('vacuum-hot-notifications', '38 4 * * 0', $$VACUUM (ANALYZE) public.notifications;$$);
SELECT cron.schedule('vacuum-hot-call-sessions', '40 4 * * 0', $$VACUUM (ANALYZE) public.call_sessions;$$);
SELECT cron.schedule('vacuum-hot-dialer-queue', '42 4 * * 0', $$VACUUM (ANALYZE) public.dialer_queue;$$);
SELECT cron.schedule('vacuum-hot-voip-quality-alerts', '44 4 * * 0', $$VACUUM (ANALYZE) public.voip_quality_alerts;$$);
SELECT cron.schedule('vacuum-hot-login-attempts', '46 4 * * 0', $$VACUUM (ANALYZE) public.login_attempts;$$);
SELECT cron.schedule('vacuum-hot-call-control-audit-logs', '48 4 * * 0', $$VACUUM (ANALYZE) public.call_control_audit_logs;$$);
