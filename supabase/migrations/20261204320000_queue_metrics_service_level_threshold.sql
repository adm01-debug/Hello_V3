
-- Etapa 103 — limiar do nivel de servico numa configuracao so.
--
-- Medido em producao em 2026-12-05: `public.queue_metrics_settings` tem as metas
-- em percentual (service_level_warning/critical) mas nenhum campo com o LIMIAR em
-- segundos; ele estava escrito a mao em quatro lugares, com dois valores:
--   useQueueMetrics.ts:118  < 20 s    (ultima hora)
--   check-goals/index.ts:118 < 20 s   (ultima hora)
--   useSupervisorPanel.ts:127 <= 30 s (desde 00:00)
--   check-queue-metrics/index.ts:110 <= 30 s (ultima hora)
-- O painel do supervisor e o alerta automatico discordavam no mesmo instante.
--
-- 20 s e o valor que a tela do dashboard ja exibia; 30 s era o valor da edge de
-- alerta. A migration adota 20 s (o mais exigente dos dois) e o torna editavel.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
     WHERE table_schema = 'public'
       AND table_name = 'queue_metrics_settings'
       AND column_name = 'service_level_threshold_seconds'
  ) THEN
    ALTER TABLE public.queue_metrics_settings
      ADD COLUMN service_level_threshold_seconds integer NOT NULL DEFAULT 20;

    ALTER TABLE public.queue_metrics_settings
      ADD CONSTRAINT queue_metrics_settings_service_level_threshold_check
      CHECK (service_level_threshold_seconds BETWEEN 1 AND 600);
  END IF;
END $$;

COMMENT ON COLUMN public.queue_metrics_settings.service_level_threshold_seconds IS
  'Etapa 103: espera maxima, em segundos, para a chamada contar como atendida dentro do nivel de servico. Fonte unica do dashboard, do painel do supervisor e dos alertas.';

-- A tabela e singleton: os leitores usam `.limit(1).maybeSingle()` e o front a
-- cria ao abrir a tela. Deixar a linha pronta evita que painel e alerta caiam em
-- defaults diferentes antes de alguem abrir a configuracao.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.queue_metrics_settings) THEN
    INSERT INTO public.queue_metrics_settings DEFAULT VALUES;
  END IF;
END $$;
