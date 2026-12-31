CREATE OR REPLACE FUNCTION public.indicadores_360_hello(desde timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT public.indicadores_360_hello(
    NULLIF(current_setting('request.headers', true), '')::jsonb ->> 'x-indicadores-chave'
  );
$function$
