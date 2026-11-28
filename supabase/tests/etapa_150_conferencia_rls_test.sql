-- Etapa 150 — conferencia da onda 3 + do agendamento do alerta de fila.
-- Somente leitura.
DO $$
DECLARE
  r record;
  v_job text;
  v_secret boolean;
BEGIN
  SELECT jobname INTO v_job FROM cron.job WHERE jobname = 'queue-metrics-check';
  SELECT EXISTS(SELECT 1 FROM vault.secrets WHERE name = 'queue_metrics_cron_token') INTO v_secret;
  RAISE NOTICE 'CRON_ALERTA job=% token_vault=%', coalesce(v_job, 'AUSENTE'), v_secret;

  RAISE NOTICE 'HOLD_TIME preenchido=% zerado=% (vazio = tempo de servico sai 100%% em toda tela)',
    (SELECT count(*) FROM public.call_sessions WHERE status='completed' AND coalesce(hold_time_seconds,0) > 0),
    (SELECT count(*) FROM public.call_sessions WHERE status='completed' AND coalesce(hold_time_seconds,0) = 0);
  RAISE NOTICE 'MOS por faixa: poor=% fair=% good=% excellent=% (limiares 3.5/4.0/4.3, iguais nas 3 telas)',
    (SELECT count(*) FROM public.call_quality_metrics WHERE mos_avg > 0 AND mos_avg < 3.5),
    (SELECT count(*) FROM public.call_quality_metrics WHERE mos_avg >= 3.5 AND mos_avg < 4.0),
    (SELECT count(*) FROM public.call_quality_metrics WHERE mos_avg >= 4.0 AND mos_avg < 4.3),
    (SELECT count(*) FROM public.call_quality_metrics WHERE mos_avg >= 4.3);
  RAISE NOTICE 'ALERTAS_FILA ultimos_7d=% (prova de que a edge grava quando roda)',
    (SELECT count(*) FROM public.call_alerts WHERE alert_type IN ('avg_wait_time_exceeded','abandonment_rate_exceeded','service_level_low') AND created_at >= now() - interval '7 days');
  FOR r IN SELECT jobname, schedule, active FROM cron.job ORDER BY 1 LOOP
    RAISE NOTICE 'JOB nome=% schedule=% ativo=%', r.jobname, r.schedule, r.active;
  END LOOP;
END $$;