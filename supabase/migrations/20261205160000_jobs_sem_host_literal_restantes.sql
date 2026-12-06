-- Etapa 040 (achado A-098), correcao 2: nenhum job do cron pode carregar
-- `https://<ref>.supabase.co` no comando.
--
-- Medido no banco descartavel (Postgres 17 puro + as 308 migrations) em
-- 2026-12-05: apos as correcoes da 20261205140000 (queue-metrics-check) e da
-- 20261205150000 (data-lake-flush-daily), `cron_credentials_rls_test.sql` ainda
-- reprovava FALHA 1 com QUATRO jobs:
--   cleanup-lock-conflicts-weekly  (20261122220000)
--   cleanup-recordings-daily       (20261125220000)
--   dialer-pacing-tick             (20261122140000)
--   generate-coaching-tracks-daily (20261122120000)
-- As migrations de origem ja usam public.edge_function_url(); bancos que rodaram
-- a versao com host literal precisam deste reagendamento. Com o teste vermelho
-- o workflow "Aplicar migration (manual)" aborta a fila inteira.
--
-- Idempotente: reagenda com o mesmo nome.

SELECT cron.unschedule(jobname)
  FROM cron.job
 WHERE jobname IN ('cleanup-lock-conflicts-weekly', 'cleanup-recordings-daily',
                   'dialer-pacing-tick', 'generate-coaching-tracks-daily');

SELECT cron.schedule(
  'cleanup-lock-conflicts-weekly',
  '0 3 * * 0',
  $job$
  SELECT net.http_post(
    url := public.edge_function_url('cleanup-lock-conflicts'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (
        SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'cleanup_lock_conflicts_cron_token'
      )
    ),
    body := jsonb_build_object('trigger', 'cron')
  );
  $job$
);

SELECT cron.schedule(
  'cleanup-recordings-daily',
  '45 3 * * *',
  $job$
  SELECT net.http_post(
    url := public.edge_function_url('cleanup-recordings'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (
        SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'cleanup_recordings_cron_token'
      )
    ),
    body := jsonb_build_object('trigger', 'cron')
  );
  $job$
);

SELECT cron.schedule(
  'dialer-pacing-tick',
  '* * * * *',
  $job$
  SELECT net.http_post(
    url := public.edge_function_url('dialer-pacing-tick'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (
        SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'dialer_cron_token'
      )
    ),
    body := jsonb_build_object('trigger', 'cron')
  );
  $job$
);

SELECT cron.schedule(
  'generate-coaching-tracks-daily',
  '15 3 * * *',
  $job$
  SELECT net.http_post(
    url := public.edge_function_url('generate-coaching-track'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (
        SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'coaching_cron_token'
      )
    ),
    body := jsonb_build_object('trigger', 'cron')
  );
  $job$
);