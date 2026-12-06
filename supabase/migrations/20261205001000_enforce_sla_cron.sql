-- Etapa 151 (A-079): a varredura de violacao de SLA nunca rodava.
--
-- `enforce-sla` e o unico codigo que marca `sla_breached` e recalcula os prazos
-- abertos. O hook `useEnforceSla` nao tinha consumidor nenhum (varredura dos 202
-- hooks: nenhuma referencia fora da definicao) e nenhum job chamava a edge, entao
-- a varredura existia apenas no papel -- as etapas 109-112 corrigiram a conta,
-- mas nada a executava.
--
-- Desenho igual ao 083: segredo SO no Vault, job pg_cron de 10 em 10 minutos por
-- net.http_post, e a edge confere o bearer com public.token_cron_valido() NO
-- BANCO. Rotacionar = vault.update_secret, sem redeploy. Requer
-- [functions.enforce-sla] verify_jwt = false em supabase/config.toml (senao o
-- gateway recusa o bearer opaco antes da edge rodar).
--
-- A varredura e periodica por natureza, nao um botao: o botao manual do
-- supervisor em /sla-policies continua funcionando pela sessao do usuario.
--
-- Idempotente: nao sobrescreve segredo existente nem duplica o job.
-- Reverter: SELECT cron.unschedule('enforce-sla');
--           DELETE FROM vault.secrets WHERE name = 'enforce_sla_cron_token';

DO $guard$
DECLARE v_token uuid;
BEGIN
  IF to_regprocedure('public.token_cron_valido(text,text)') IS NULL THEN
    RAISE EXCEPTION 'token_cron_valido ausente: aplique 20261128110000_crm_sync_queue_cron.sql antes';
  END IF;
  IF to_regclass('public.sla_policies') IS NULL THEN
    RAISE EXCEPTION 'sla_policies ausente: aplique a DDL de SLA antes de agendar a varredura';
  END IF;

  SELECT id INTO v_token FROM vault.secrets WHERE name = 'enforce_sla_cron_token';
  IF v_token IS NULL THEN
    PERFORM vault.create_secret(
      replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
      'enforce_sla_cron_token',
      'Token do job de 10 min que dispara a edge enforce-sla'
    );
    RAISE NOTICE 'segredo enforce_sla_cron_token criado';
  ELSE
    RAISE NOTICE 'segredo enforce_sla_cron_token ja existia: mantido (o job continua valido)';
  END IF;
END
$guard$;

SELECT cron.unschedule('enforce-sla')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'enforce-sla');

SELECT cron.schedule(
  'enforce-sla',
  '*/10 * * * *',
  $job$
  SELECT net.http_post(
    url := public.edge_function_url('enforce-sla'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (
        SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'enforce_sla_cron_token'
      )
    ),
    body := jsonb_build_object('trigger', 'cron')
  );
  $job$
);

COMMENT ON FUNCTION public.token_cron_valido(text, text) IS
  'Etapa 083/151: confere o bearer opaco dos jobs pg_cron (crm_sync_cron_token, enforce_sla_cron_token) sem expor o segredo.';