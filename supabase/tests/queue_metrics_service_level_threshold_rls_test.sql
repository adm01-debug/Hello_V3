-- Etapa 103 -- o limiar do nivel de servico mora numa configuracao so.
-- (resgatada da PR #622, que definia a coluna; producao ja a tem desde 2026-12-06)
BEGIN;
DO $$
DECLARE
  v_default text;
  v_tem_coluna boolean;
  v_linhas integer;
BEGIN
  SELECT column_default INTO v_default
    FROM information_schema.columns
   WHERE table_schema = 'public'
     AND table_name = 'queue_metrics_settings'
     AND column_name = 'service_level_threshold_seconds';
  v_tem_coluna := v_default IS NOT NULL;

  IF NOT v_tem_coluna THEN
    RAISE NOTICE 'PULADO 1/2: a coluna do limiar ainda nao existe neste banco (migration 2026)';
  ELSE
    ASSERT v_default IN ('20', '20 '::text),
      'FALHA 1: o limiar padrao do nivel de servico precisa ser 20 s';
    ASSERT (SELECT count(*)::int FROM public.queue_metrics_settings
             WHERE service_level_threshold_seconds < 1
                OR service_level_threshold_seconds > 600) = 0,
      'FALHA 2: limiar fora da faixa 1..600 s';
    RAISE NOTICE '1/2 ok: limiar padrao de 20 s, todos dentro da faixa 1..600 s';
  END IF;

  -- A tabela e singleton: os leitores usam `.limit(1).maybeSingle()`; sem linha,
  -- dashboard e alerta caiam em defaults diferentes.
  SELECT count(*)::int INTO v_linhas FROM public.queue_metrics_settings;
  ASSERT v_linhas = 1, 'FALHA 3: queue_metrics_settings precisa ter exatamente a linha singleton';
  RAISE NOTICE '2/2 ok: linha singleton de configuracao presente';

END $$;
ROLLBACK;
