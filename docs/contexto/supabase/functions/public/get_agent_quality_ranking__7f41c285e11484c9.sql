CREATE OR REPLACE FUNCTION public.get_agent_quality_ranking(p_hours integer DEFAULT 24)
 RETURNS TABLE(agent_name text, total_calls bigint, mos_avg numeric, sla_pct numeric)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.is_admin_or_supervisor() THEN
    RAISE EXCEPTION 'apenas administradores e supervisores veem o ranking de qualidade'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
    SELECT q.agent_name::text,
           count(*)::bigint AS total_calls,
           round(avg(coalesce(q.mos_avg, 0)), 2) AS mos_avg,
           round(
             100.0 * count(*) FILTER (WHERE q.quality_label IN ('excellent', 'good'))
             / greatest(count(*), 1), 1
           ) AS sla_pct
    FROM public.call_quality_metrics q
    WHERE q.created_at >= now() - make_interval(hours => greatest(coalesce(p_hours, 24), 1))
      AND q.agent_name IS NOT NULL
    GROUP BY q.agent_name
    ORDER BY 3 DESC NULLS LAST, 1;
END;
$function$
