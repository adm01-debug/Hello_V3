CREATE OR REPLACE FUNCTION public.atendente_nome(p_ref text, p_nome text)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select coalesce((select a.name from public.agents a where 'agente:' || a.id = p_ref), p_nome) $function$
