-- Etapa 103 — o limiar do nivel de servico mora numa configuracao so.
BEGIN;

DO $$
DECLARE v_default text;
BEGIN
  SELECT column_default INTO v_default
    FROM information_schema.columns
   WHERE table_schema = 'public'
     AND table_name = 'queue_metrics_settings'
     AND column_name = 'service_level_threshold_seconds';

  IF v_default IS NULL THEN
    RAISE NOTICE '1/3 pulado: a coluna do limiar ainda nao existe neste banco (migration 20261204320000)';
  ELSE
    ASSERT v_default IN ('20', '20 '::text),
      'FALHA 1: o limiar padrao do nivel de servico precisa ser 20 s';
    RAISE NOTICE '1/3 ok: limiar padrao do nivel de servico em 20 s';
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema='public' AND table_name='queue_metrics_settings'
                AND column_name='service_level_threshold_seconds') THEN
    ASSERT (SELECT count(*)::int FROM public.queue_metrics_settings
             WHERE service_level_threshold_seconds < 1
                OR service_level_threshold_seconds > 600) = 0,
      'FALHA 2: limiar fora da faixa 1..600 s';
    RAISE NOTICE '2/3 ok: nenhum limiar fora da faixa 1..600 s';
  ELSE
    RAISE NOTICE '2/3 pulado: coluna ausente neste banco';
  END IF;

  -- A tabela e singleton: sem linha, dashboard e alerta caiam no mesmo padrao,
  -- mas o valor editavel nao existia. A migration cria a linha.
  IF EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema='public' AND table_name='queue_metrics_settings'
                AND column_name='service_level_threshold_seconds') THEN
    ASSERT (SELECT count(*)::int FROM public.queue_metrics_settings) = 1,
      'FALHA 3: queue_metrics_settings precisa ter exatamente a linha singleton';
    RAISE NOTICE '3/3 ok: linha singleton de configuracao presente';
  ELSE
    RAISE NOTICE '3/3 pulado: coluna ausente neste banco';
  END IF;
END $$;

ROLLBACK;
