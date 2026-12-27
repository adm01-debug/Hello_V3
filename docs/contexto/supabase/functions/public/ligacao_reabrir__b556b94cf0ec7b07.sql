CREATE OR REPLACE FUNCTION public.ligacao_reabrir(p_ligacao uuid, p_motivo text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ select public.ligacao_mudar_arquivo(p_ligacao, p_motivo, false) $function$
