CREATE OR REPLACE FUNCTION public.ligacao_minha_ref()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select 'agente:' || p.agent_id
    from public.user_profiles p
   where p.id = auth.uid()
     and p.agent_id is not null
$function$
