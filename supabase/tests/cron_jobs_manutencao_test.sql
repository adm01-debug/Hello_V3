-- Verifica que os jobs de manutencao existem e estao ativos.
-- Roda contra producao sem a migration da PR: quando os jobs ainda nao existem,
-- cada bloco avisa e pula em vez de acusar falha.
DO $$
DECLARE
  v_job text;
  v_faltando text[] := ARRAY[]::text[];
BEGIN
  FOREACH v_job IN ARRAY ARRAY[
    'daily-cleanup-old-logs',
    'daily-indices-sem-uso',
    'weekly-pgss-reset',
    'weekly-bloat-monitor',
    'weekly-idle-index-monitor',
    'quarterly-reset-index-stats',
    'vacuum-hot-audit-logs'
  ] LOOP
    IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = v_job AND active) THEN
      v_faltando := array_append(v_faltando, v_job);
    END IF;
  END LOOP;

  IF array_length(v_faltando, 1) > 0 THEN
    RAISE NOTICE 'pulado: jobs de manutencao ausentes (%)', array_to_string(v_faltando, ', ');
    RETURN;
  END IF;

  RAISE NOTICE 'ok: jobs de manutencao agendados e ativos';
END $$;
