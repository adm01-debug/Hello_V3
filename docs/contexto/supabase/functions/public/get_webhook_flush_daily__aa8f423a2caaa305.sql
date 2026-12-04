CREATE OR REPLACE FUNCTION public.get_webhook_flush_daily(p_days integer DEFAULT 14)
 RETURNS TABLE(day text, sent bigint, failed bigint, avg_age_ms numeric, avg_duration_ms numeric, runs bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.is_admin_or_supervisor() THEN
    RAISE EXCEPTION 'apenas administradores e supervisores veem as metricas de flush'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
    SELECT to_char((m.created_at AT TIME ZONE 'UTC')::date, 'YYYY-MM-DD') AS day,
           coalesce(sum(m.sent), 0)::bigint AS sent,
           coalesce(sum(m.failed), 0)::bigint AS failed,
           round(avg(m.oldest_age_ms), 0) AS avg_age_ms,
           round(avg(m.duration_ms), 0) AS avg_duration_ms,
           count(*)::bigint AS runs
    FROM public.webhook_flush_metrics m
    WHERE m.created_at >= now() - make_interval(days => greatest(coalesce(p_days, 14), 1))
    GROUP BY 1
    ORDER BY 1;
END;
$function$
