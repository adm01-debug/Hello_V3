CREATE OR REPLACE FUNCTION public.gravacao_caminho_valido(p_caminho text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select coalesce(
    p_caminho ~ '^recordings/([0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/)?[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)*$'
    or p_caminho ~ '^bitrix/[0-9]{4}/[0-9]{2}/[0-9]+\.mp3$', false)
$function$
