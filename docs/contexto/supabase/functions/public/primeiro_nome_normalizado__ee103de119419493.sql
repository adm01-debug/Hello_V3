CREATE OR REPLACE FUNCTION public.primeiro_nome_normalizado(p_nome text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select translate(lower(split_part(btrim(p_nome), ' ', 1)),
                   'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn')
$function$
