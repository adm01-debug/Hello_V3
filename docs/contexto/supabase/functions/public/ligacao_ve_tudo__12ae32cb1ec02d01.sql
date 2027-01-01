CREATE OR REPLACE FUNCTION public.ligacao_ve_tudo()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select coalesce(public.gravacao_ve_todas(), false) $function$
