CREATE OR REPLACE FUNCTION public.gravacao_ve_todas()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select coalesce(public.gravacao_papel() = 'admin', false) $function$
