CREATE OR REPLACE FUNCTION public.telefone_normalizado(p_phone text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  with d as (
    select regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g') as n
  )
  select case
           when n in ('190', '191', '192', '193') then n
           when length(n) in (12, 13) and left(n, 2) = '55' then substr(n, 3)
           else n
         end
    from d;
$function$
