CREATE OR REPLACE FUNCTION public.get_sla_compliance(p_days integer DEFAULT 7)
 RETURNS TABLE(channel text, total bigint, breached bigint, compliance_pct numeric)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.is_admin_or_supervisor() THEN
    RAISE EXCEPTION 'apenas administradores e supervisores veem a conformidade de SLA'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
    SELECT coalesce(c.channel, 'unknown')::text AS channel,
           count(*)::bigint AS total,
           count(*) FILTER (WHERE c.sla_breached)::bigint AS breached,
           round(100.0 * (count(*) - count(*) FILTER (WHERE c.sla_breached))
                 / greatest(count(*), 1), 0) AS compliance_pct
    FROM public.conversations c
    WHERE c.created_at >= now() - make_interval(days => greatest(coalesce(p_days, 7), 1))
      -- Etapa 112 (A-039): so entram as conversas que ja tinham prazo e ja venceram
      -- e cuja situacao o `enforce-sla` avalia. Fechar ou adiar uma atrasada tirava
      -- a violacao do numerador e o indicador subia sozinho.
      AND c.status IN ('open', 'pending', 'snoozed', 'closed')
      AND c.sla_resolution_due_at IS NOT NULL
      AND c.sla_resolution_due_at < now()
    GROUP BY 1
    ORDER BY 2 DESC, 1;
END;
$function$
