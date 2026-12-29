CREATE OR REPLACE FUNCTION public.guard_identidade_atendente()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if coalesce(current_setting('role', true), '') not in ('authenticated', 'anon') or public.gravacao_ve_todas() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if exists (select 1 from public.agents a where a.id <> new.id and lower(btrim(a.name)) = lower(btrim(new.name))) then
      raise exception 'Ja existe atendente com este nome' using errcode = '42501';
    end if;
  elsif new.name is distinct from old.name or new.extension is distinct from old.extension then
    raise exception 'Somente administrador muda nome ou ramal de atendente' using errcode = '42501';
  end if;
  return new;
end;
$function$
