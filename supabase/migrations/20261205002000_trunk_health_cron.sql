-- Etapa 119 (A-132): o health check do tronco nunca rodou.
--
-- `voip-trunks-healthcheck` existe desde o inicio e e o unico codigo que grava
-- em `voip_trunk_health_checks`, mas nenhum job a chamava. Sem amostra,
-- `/status` (092) e o painel de integridade (097) so podiam dizer "sem
-- medicao" -- e o painel de telefonia emitia o alerta
-- `telefonia_tronco_sem_health_check` para sempre.
--
-- Desenho igual ao 083/151: segredo SO no Vault, job pg_cron de 5 em 5 minutos
-- por net.http_post, e a edge confere o bearer opaco com
-- public.token_cron_valido() NO BANCO. Requer
-- [functions.voip-trunks-healthcheck] verify_jwt = false em supabase/config.toml,
-- senao o gateway recusa o bearer opaco antes da edge rodar.
--
-- ATENCAO (decisao do plano, item 1 da etapa): se o unico tronco cadastrado for
-- o placeholder `sip.exemplo.com`, este job vai medir falha de um host que nao
-- existe -- e e exatamente o valor da etapa: expor isso em /status em vez de
-- exibir "sem medicao". Nenhum tronco e alterado por esta migration.
--
-- Idempotente: nao sobrescreve segredo existente nem duplica o job.
-- Reverter: SELECT cron.unschedule('voip-trunks-healthcheck');
--           DELETE FROM vault.secrets WHERE name = 'trunk_health_cron_token';

DO $guard$
DECLARE v_token uuid;
BEGIN
  IF to_regclass('public.voip_trunks') IS NULL THEN
    RAISE EXCEPTION 'voip_trunks ausente: aplique a DDL de telefonia antes de agendar o health check';
  END IF;
  IF to_regclass('public.voip_trunk_health_checks') IS NULL THEN
    RAISE EXCEPTION 'voip_trunk_health_checks ausente: o health check nao teria onde gravar';
  END IF;
  IF to_regprocedure('public.token_cron_valido(text,text)') IS NULL THEN
    RAISE EXCEPTION 'token_cron_valido ausente: aplique 20261128110000_crm_sync_queue_cron.sql antes';
  END IF;

  SELECT id INTO v_token FROM vault.secrets WHERE name = 'trunk_health_cron_token';
  IF v_token IS NULL THEN
    PERFORM vault.create_secret(
      replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
      'trunk_health_cron_token',
      'Token do job de 5 min que dispara a edge voip-trunks-healthcheck'
    );
    RAISE NOTICE 'segredo trunk_health_cron_token criado';
  ELSE
    RAISE NOTICE 'segredo trunk_health_cron_token ja existia: mantido (o job continua valido)';
  END IF;
END
$guard$;

SELECT cron.unschedule('voip-trunks-healthcheck')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'voip-trunks-healthcheck');

SELECT cron.schedule(
  'voip-trunks-healthcheck',
  '*/5 * * * *',
  $job$
  SELECT net.http_post(
    url := public.edge_function_url('voip-trunks-healthcheck'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (
        SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'trunk_health_cron_token'
      )
    ),
    body := jsonb_build_object('trigger', 'cron')
  );
  $job$
);