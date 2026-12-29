CREATE OR REPLACE FUNCTION public.transcricao_trechos_validos(p_trechos jsonb)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case
    when jsonb_typeof(p_trechos) is distinct from 'array' then false
    when jsonb_array_length(p_trechos) = 0 then false
    else (select bool_and(case
        when jsonb_typeof(f) <> 'array' then false
        when jsonb_array_length(f) <> 4 then false
        when jsonb_typeof(f -> 0) <> 'string' or jsonb_typeof(f -> 1) <> 'string'
          or jsonb_typeof(f -> 2) <> 'number' or jsonb_typeof(f -> 3) <> 'number' then false
        else f ->> 1 ~ '\S' and (f ->> 2)::numeric >= 0 and (f ->> 3)::numeric >= (f ->> 2)::numeric end)
      from jsonb_array_elements(p_trechos) f) end
$function$
