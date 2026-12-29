CREATE OR REPLACE FUNCTION public.preenche_atendente_ref()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_api   constant boolean := coalesce(current_setting('role', true), '') in ('authenticated', 'anon');
  v_nome  constant text := to_jsonb(new) ->> tg_argv[0];
begin
  if tg_op = 'UPDATE' then
    if v_nome is not distinct from (to_jsonb(old) ->> tg_argv[0]) then
      if v_api then new.atendente_ref := old.atendente_ref; end if;
      return new;
    elsif not v_api and new.atendente_ref is distinct from old.atendente_ref then
      return new;
    end if;
  elsif not v_api and new.atendente_ref is not null then
    return new;
  end if;
  new.atendente_ref := (select 'agente:' || min(a.id::text) from public.agents a where a.name = v_nome having count(*) = 1);
  return new;
end;
$function$
