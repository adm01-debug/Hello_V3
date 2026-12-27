CREATE OR REPLACE FUNCTION public.call_scorecards_valida_transicao()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if tg_op = 'INSERT' and new.status = 'draft' then
    return new;
  end if;

  if tg_op = 'UPDATE' and new.status is not distinct from old.status then
    return new;
  end if;

  -- Envio pelo avaliado.
  if new.status = 'submitted' and (tg_op = 'INSERT' or old.status = 'draft') then
    return new;
  end if;

  if not public.is_admin_or_supervisor() then
    raise exception 'Somente supervisor ou admin altera uma avaliacao ja enviada'
      using errcode = '42501';
  end if;

  return new;
end;
$function$
