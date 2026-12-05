-- Correcao do teste `supabase/tests/cron_credentials_rls_test.sql` FALHA 1:
-- nenhum job do cron pode carregar `https://<ref>.supabase.co` no comando.
--
-- Medido em producao em 2026-12-05 (cron.job): eram DOIS jobs assim —
--   queue-metrics-check   -> corrigido pela 20261205140000
--   data-lake-flush-daily -> corrigido aqui
-- Os outros 7 ja usavam public.edge_function_url(). Este reagendamento e o que
-- faz o teste (e portanto a fila de migrations) voltar a passar em bancos que
-- rodaram a versao antiga da 20261122180000, que tambem foi corrigida na origem.
--
-- Idempotente: reagenda com o mesmo nome e cron.

SELECT cron.unschedule('data-lake-flush-daily')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'data-lake-flush-daily');

SELECT cron.schedule(
  'data-lake-flush-daily',
  '0 3 * * *',
  $job$
  SELECT net.http_post(
    url := public.edge_function_url('data-lake-flush'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (
        SELECT decrypted_secret FROM vault.decrypted_secrets
        WHERE name = 'data_lake_cron_token'
      )
    ),
    body := jsonb_build_object('trigger', 'cron'),
    timeout_milliseconds := 120000
  );
  $job$
);
