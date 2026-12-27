CREATE OR REPLACE FUNCTION public.ligacao_ouvivel(p_ligacao uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select public.gravacao_ve_todas() or exists (
    select 1 from public.call_sessions s
     where s.id = p_ligacao and s.atendente_ref in (select public.gravacao_atendentes_visiveis()))
$function$
