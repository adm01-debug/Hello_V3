CREATE OR REPLACE FUNCTION public.carga_bitrix_conferir_textos()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'com_texto',      count(*),
    'segundos_texto', coalesce(round(sum(t.segundos)), 0),
    'falas',          coalesce(sum(jsonb_array_length(t.trechos)), 0),
    'letras',         coalesce(sum((select sum(length(f ->> 1)) from jsonb_array_elements(t.trechos) f)), 0))
    from public.transcricoes_antigas t
$function$
