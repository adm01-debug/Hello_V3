-- Corrige o job hello-eventos-despachante-1min criado por 20261219234500.
--
-- O guarda de producao (supabase/tests/cron_credentials_rls_test.sql, item 5)
-- exige o texto literal "url := public.edge_function_url(" em todo job que chama
-- net.http_post. O job original foi escrito com espacos de alinhamento
-- ("url     :="), e o modo verificar do migrations.yml reprovou com
-- "FALHA 5: job que nao chama o helper na URL". O comportamento era o mesmo;
-- so o texto muda. A migration original fica intacta porque ja esta no ledger
-- com checksum.
DO $cron$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_extension WHERE extname = 'pg_cron')
     OR to_regnamespace('net') IS NULL THEN
    RAISE NOTICE 'eventos-despachante: pg_cron/pg_net ausentes, nada a corrigir';
    RETURN;
  END IF;

  PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'hello-eventos-despachante-1min';
  PERFORM cron.schedule('hello-eventos-despachante-1min', '* * * * *', $job$
    SELECT net.http_post(
      url := public.edge_function_url('eventos-despachante'),
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-cron-secret', coalesce((SELECT decrypted_secret FROM vault.decrypted_secrets
                                    WHERE name = 'promo_eventos_cron_secret'), '')
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 30000
    )
     WHERE EXISTS (SELECT 1 FROM public.outbox_entregas e
                    WHERE (e.status IN ('pendente', 'erro') AND e.proxima_tentativa_em <= now())
                       OR (e.status = 'enviando' AND e.reservado_em < now() - interval '5 minutes'));
  $job$);
END
$cron$;
