-- Etapa 150 — conferencia da onda 3: os indicadores concordam?
-- Somente leitura. Mede, para o mesmo recorte, o que cada rota calcula.
DO $$
DECLARE
  v_1h timestamptz := now() - interval '1 hour';
  v_hoje timestamptz := date_trunc('day', now());
  r record;
  v_completed_1h int; v_abandoned_1h int;
  v_sl_20 int; v_sl_30 int;
  v_completed_dia int; v_abandoned_dia int; v_sl_dia int;
  v_hold_preenchido int; v_hold_vazio int;
BEGIN
  SELECT count(*) FILTER (WHERE status='completed'),
         count(*) FILTER (WHERE status IN ('abandoned','missed'))
    INTO v_completed_1h, v_abandoned_1h
    FROM public.call_sessions WHERE created_at >= v_1h;

  SELECT count(*) FILTER (WHERE coalesce(hold_time_seconds,0) < 20),
         count(*) FILTER (WHERE coalesce(hold_time_seconds,0) <= 30)
    INTO v_sl_20, v_sl_30
    FROM public.call_sessions WHERE created_at >= v_1h AND status='completed';

  SELECT count(*) FILTER (WHERE status='completed'),
         count(*) FILTER (WHERE status IN ('abandoned','missed')),
         count(*) FILTER (WHERE status='completed' AND coalesce(hold_time_seconds,0) <= 30)
    INTO v_completed_dia, v_abandoned_dia, v_sl_dia
    FROM public.call_sessions WHERE created_at >= v_hoje;

  SELECT count(*) FILTER (WHERE hold_time_seconds IS NOT NULL AND hold_time_seconds > 0),
         count(*) FILTER (WHERE hold_time_seconds IS NULL OR hold_time_seconds = 0)
    INTO v_hold_preenchido, v_hold_vazio
    FROM public.call_sessions WHERE status='completed';

  RAISE NOTICE 'RECORTE_1H completed=% abandoned=% | SL<20s=% SL<=30s=% | taxa_abandono_pct=%',
    v_completed_1h, v_abandoned_1h, v_sl_20, v_sl_30,
    CASE WHEN (v_completed_1h+v_abandoned_1h)=0 THEN 0
         ELSE round(100.0*v_abandoned_1h/(v_completed_1h+v_abandoned_1h),1) END;
  RAISE NOTICE 'RECORTE_DIA completed=% abandoned=% SL<=30s=% | taxa_abandono_pct=%',
    v_completed_dia, v_abandoned_dia, v_sl_dia,
    CASE WHEN (v_completed_dia+v_abandoned_dia)=0 THEN 0
         ELSE round(100.0*v_abandoned_dia/(v_completed_dia+v_abandoned_dia),1) END;
  RAISE NOTICE 'HOLD_TIME completed_total=% hold_preenchido=% hold_zerado=%',
    v_hold_preenchido + v_hold_vazio, v_hold_preenchido, v_hold_vazio;
  RAISE NOTICE 'MOS faixas: poor(<3.5)=% fair(3.5-4)=% good(4-4.3)=% excellent(>=4.3)=%',
    (SELECT count(*) FROM public.call_quality_metrics WHERE mos_avg > 0 AND mos_avg < 3.5),
    (SELECT count(*) FROM public.call_quality_metrics WHERE mos_avg >= 3.5 AND mos_avg < 4.0),
    (SELECT count(*) FROM public.call_quality_metrics WHERE mos_avg >= 4.0 AND mos_avg < 4.3),
    (SELECT count(*) FROM public.call_quality_metrics WHERE mos_avg >= 4.3);
  RAISE NOTICE 'SCORECARDS total=% com_total_score=% max_total_soma=%',
    (SELECT count(*) FROM public.call_scorecards),
    (SELECT count(*) FROM public.call_scorecards WHERE total_score IS NOT NULL),
    (SELECT coalesce(round(sum(max_total),2),0) FROM public.call_scorecards);
  FOR r IN SELECT jobname FROM cron.job WHERE jobname ILIKE '%queue%' OR jobname ILIKE '%pacing%' ORDER BY 1 LOOP
    RAISE NOTICE 'CRON job=%', r.jobname;
  END LOOP;
END $$;