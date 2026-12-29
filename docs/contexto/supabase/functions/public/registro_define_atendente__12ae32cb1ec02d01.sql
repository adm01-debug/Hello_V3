CREATE OR REPLACE FUNCTION public.registro_define_atendente()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_api    constant boolean := coalesce(current_setting('role', true), '') in ('authenticated', 'anon');
  v_linha  constant jsonb := to_jsonb(new);
begin
  if v_api and tg_op = 'UPDATE' then
    new.atendente_ref := old.atendente_ref;
    new.agent_name := old.agent_name;
    return new;
  elsif (v_linha ->> 'call_session_id') is not null then
    new.atendente_ref := (select s.atendente_ref from public.call_sessions s where s.id = (v_linha ->> 'call_session_id')::uuid);
  elsif v_api then
    new.atendente_ref := 'agente:' || public.get_user_agent_id();
  else
    new.atendente_ref := coalesce(public.atendente_do_ramal(new.atendente_ref), 'agente:' || (v_linha ->> 'agent_id'));
  end if;
  new.agent_name := public.atendente_nome(new.atendente_ref, new.agent_name);
  return new;
end;
$function$
