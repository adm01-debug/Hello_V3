CREATE OR REPLACE FUNCTION public.agent_quality_ranking(p_since timestamp with time zone)
 RETURNS TABLE(agent_name text, total_calls bigint, mos_avg numeric, sla_pct numeric, alerts_count bigint, alerts_per_agent bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_total_alertas bigint;
  v_agentes bigint;
BEGIN
  IF NOT (public.has_role(auth.uid(), 'admin'::public.app_role)
       OR public.has_role(auth.uid(), 'supervisor'::public.app_role)) THEN
    RAISE EXCEPTION 'nao autorizado' USING ERRCODE = '42501';
  END IF;

  SELECT count(*) INTO v_total_alertas
    FROM public.voip_quality_alerts a
   WHERE a.created_at >= p_since;

  RETURN QUERY
  WITH por_agente AS (
    SELECT m.agent_name AS nome,
           count(*) AS chamadas,
           round(avg(m.mos_avg), 2) AS mos,
           round(100.0 * count(*) FILTER (
             WHERE m.quality_label IN ('excellent', 'good')
           ) / count(*), 1) AS sla
      FROM public.call_quality_metrics m
     WHERE m.created_at >= p_since
       AND m.agent_name IS NOT NULL
     GROUP BY m.agent_name
  )
  SELECT p.nome,
         p.chamadas,
         p.mos,
         p.sla,
         v_total_alertas,
         (SELECT count(*) FROM por_agente)
    FROM por_agente p;
END;
$function$
