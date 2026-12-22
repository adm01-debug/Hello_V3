CREATE OR REPLACE FUNCTION public.status_webhook_daily(p_days integer DEFAULT 90)
 RETURNS TABLE(dia date, ok bigint, total bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT (m.created_at AT TIME ZONE 'UTC')::date AS dia,
         coalesce(sum(greatest(m.sent, 0)), 0)::bigint AS ok,
         (coalesce(sum(greatest(m.sent, 0)), 0) + coalesce(sum(greatest(m.failed, 0)), 0))::bigint AS total
    FROM public.webhook_flush_metrics m
   WHERE m.created_at >= (now() - make_interval(days => least(greatest(coalesce(p_days, 90), 1), 365)))
   GROUP BY 1
   ORDER BY 1;
$function$
