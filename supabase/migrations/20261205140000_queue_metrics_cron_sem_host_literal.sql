-- Etapa 150 (correcao): o job queue-metrics-check carregava o host literal
-- 'https://cfmlmcdyjuotqobjapng.supabase.co/functions/v1/check-queue-metrics'.
--
-- Isso reprovava `supabase/tests/cron_credentials_rls_test.sql` FALHA 1 (job do
-- cron com host literal) em producao, e com o teste vermelho o workflow
-- "Aplicar migration (manual)" aborta a fila inteira. A migration de origem
-- (20261129150000) foi corrigida para usar `public.edge_function_url()`, o mesmo
-- caminho dos outros 7 jobs (segredo `edge_functions_base_url` do Vault);
-- os bancos que ja rodaram a versao antiga precisam deste reagendamento.
--
-- Verificado em producao em 2026-12-05 (cron.job):
--   jobname queue-metrics-check | command contem 'https://cfmlmcdyjuotqobjapng.supabase.co'
--
-- Idempotente: reagenda com o mesmo nome. Se `app.settings.supabase_url` nao
-- existente, o proprio `edge_function_url()` levanta excecao e a fila para.

-- Idempotente: o guard de 20261129150000 ja desagenda qualquer job de mesmo nome;
-- aqui a versao nova e agendada no lugar e a antiga nao volta.
SELECT cron.schedule(
  'queue-metrics-check',
  '*/5 * * * *',
  $job$
  SELECT net.http_post(
    url := public.edge_function_url('check-queue-metrics'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (
        SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'queue_metrics_cron_token'
      )
    ),
    body := jsonb_build_object('trigger', 'cron')
  );
  $job$
);
