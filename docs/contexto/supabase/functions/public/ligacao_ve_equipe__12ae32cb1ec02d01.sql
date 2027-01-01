CREATE OR REPLACE FUNCTION public.ligacao_ve_equipe()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select coalesce(public.gravacao_papel() in ('supervisor', 'admin'), false) $function$
