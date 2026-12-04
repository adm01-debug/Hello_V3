CREATE OR REPLACE FUNCTION public.security_alert_sources(p_since timestamp with time zone)
 RETURNS TABLE(source_type text, total bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT (public.has_role(auth.uid(), 'admin'::public.app_role)
       OR public.has_role(auth.uid(), 'supervisor'::public.app_role)) THEN
    RAISE EXCEPTION 'nao autorizado' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT n.source_type, count(*)
    FROM public.notifications n
   WHERE n.category = 'security'
     AND n.created_at >= p_since
     AND n.source_type IS NOT NULL
   GROUP BY n.source_type
   ORDER BY n.source_type;
END;
$function$
