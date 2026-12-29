CREATE OR REPLACE FUNCTION public.atendente_do_ramal(p_ref text)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case when p_ref like 'ramal:%'
    then (select 'agente:' || a.id from public.agents a where a.extension = btrim(substr(p_ref, 7)))
    else p_ref end
$function$
