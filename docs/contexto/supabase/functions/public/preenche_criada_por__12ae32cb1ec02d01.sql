CREATE OR REPLACE FUNCTION public.preenche_criada_por()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if coalesce(current_setting('role', true), '') in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.criada_por := auth.uid();
    else
      new.criada_por := old.criada_por;
    end if;
  end if;
  return new;
end;
$function$
