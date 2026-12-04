CREATE OR REPLACE FUNCTION public.status_trunk_daily(p_days integer DEFAULT 90)
 RETURNS TABLE(dia date, ok bigint, total bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT (h.checked_at AT TIME ZONE 'UTC')::date AS dia,
         count(*) FILTER (WHERE h.reachable) AS ok,
         count(*) AS total
    FROM public.voip_trunk_health_checks h
   WHERE h.checked_at >= (now() - make_interval(days => least(greatest(coalesce(p_days, 90), 1), 365)))
   GROUP BY 1
   ORDER BY 1;
$function$
