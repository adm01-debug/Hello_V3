CREATE OR REPLACE FUNCTION public.hold_events_marcar_orfaos(p_dry_run boolean DEFAULT true)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_alvo integer;
begin
  if not (public.is_admin_or_supervisor() or auth.role() = 'service_role') then
    raise exception 'hold_events_marcar_orfaos: exige admin ou supervisor' using errcode = '42501';
  end if;

  select count(*) into v_alvo from public.hold_events where ended_at is null;

  if p_dry_run or v_alvo = 0 then
    return v_alvo;
  end if;

  update public.hold_events
     set ended_at = started_at,
         duration_seconds = 0,
         agent_name = coalesce(agent_name, '') || ' [orfao etapa 068]'
   where ended_at is null;

  return v_alvo;
end;
$function$
