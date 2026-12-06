-- Etapa 150 — cria o token que o cron usa para chamar a edge.
-- O valor e aleatorio e fica so no Vault; a edge o recebe pelo secret
-- QUEUE_METRICS_CRON_TOKEN (aplicado separadamente, sem gravar em arquivo).
-- Idempotente: se o secret ja existe, nao toca.
DO $$
DECLARE
  v_token text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM vault.secrets WHERE name = 'queue_metrics_cron_token') THEN
    v_token := encode(gen_random_bytes(32), 'hex');
    PERFORM vault.create_secret(v_token, 'queue_metrics_cron_token', 'Token do cron queue-metrics-check (etapa 150)');
    RAISE NOTICE 'queue_metrics_cron_token criado';
  ELSE
    RAISE NOTICE 'queue_metrics_cron_token ja existia';
  END IF;
END $$;
-- Etapa 150 (achado novo) â€” o alerta de metricas de fila nunca rodava sozinho.
--
-- A edge check-queue-metrics so era chamada pelo botao "Verificar Metricas de Fila"
-- em SystemMaintenancePanel, que exige admin logado. Enquanto ninguem abria a tela,
-- call_alerts nao recebia alerta de espera, abandono ou nivel de servico â€” mesmo com
-- a fila fora da meta. O cron tinha 9 jobs e nenhum deles era este.
--
-- O token mora no Vault (secret 'queue_metrics_cron_token') e e lido no disparo.
-- Para rotacionar:
--   select vault.update_secret((select id from vault.secrets where name='queue_metrics_cron_token'), '<novo>');
-- e atualizar o secret QUEUE_METRICS_CRON_TOKEN da edge para o mesmo valor.
--
-- Idempotente: re-agenda o job com o mesmo nome e nao cria o secret se ja existir.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM vault.secrets WHERE name = 'queue_metrics_cron_token') THEN
    RAISE EXCEPTION 'secret queue_metrics_cron_token ausente no Vault: crie-o antes (vault.create_secret) para o cron do alerta de fila nao disparar sem credencial';
  END IF;
END $$;

-- cron.unschedule levanta excecao quando o job nao existe (o WHERE so controla
-- a linha: a funcao roda de qualquer jeito). O DO guardado torna o reapply
-- idempotente tambem no banco vazio.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'queue-metrics-check') THEN
    PERFORM cron.unschedule('queue-metrics-check');
  END IF;
END $$;

-- A cada 5 minutos: a janela medida pela edge e de 1 hora e a deduplicacao de
-- alertas e de 30 minutos, entao 5 min pega a fila deteriorando sem repetir alerta.
-- O host vem de `public.edge_function_url()`, que le o segredo
-- `edge_functions_base_url` do Vault — o mesmo caminho dos outros 7 jobs.
-- Host literal reprova `supabase/tests/cron_credentials_rls_test.sql` FALHA 1.
SELECT cron.schedule(
  'queue-metrics-check',
  '*/5 * * * *',
  $job$
  SELECT net.http_post(
    -- O host vem de `public.edge_function_url()`, que le o segredo
    -- `edge_functions_base_url` do Vault -- o mesmo caminho dos outros 7 jobs.
    -- Host literal reprova `supabase/tests/cron_credentials_rls_test.sql` FALHA 1.
    -- Edge pela funcao, nunca por host literal: a etapa 040 (20261126100000)
    -- reagenda os jobs existentes, mas este job nasce DEPOIS dela e voltava a
    -- gravar a URL de producao no comando (sondagem `cron_credentials_rls_test`).
    -- Etapa 053: com host literal, um projeto migrado de dominio continuaria
    -- chamando o antigo; o `edge_function_url` nasce na
    -- 20261126100000_edge_function_urls_from_vault.sql.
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
