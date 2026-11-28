-- Etapa 150 (b) — quem agenda o alerta do painel de fila?
DO $$
DECLARE r record; n int := 0;
BEGIN
  FOR r IN SELECT jobname, schedule, active FROM cron.job ORDER BY 1 LOOP
    n := n + 1;
    RAISE NOTICE 'JOB nome=% schedule=% ativo=%', r.jobname, r.schedule, r.active;
  END LOOP;
  RAISE NOTICE 'JOBS total=%', n;
END $$;