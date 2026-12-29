CREATE OR REPLACE FUNCTION public.ligacao_define_atendente()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  -- Mesmo sinal usado em prevent_role_escalation: aqui dentro current_user e o dono da funcao.
  v_api boolean := coalesce(current_setting('role', true), '') in ('authenticated', 'anon');
begin
  if v_api and tg_op = 'UPDATE' then
    new.atendente_ref := old.atendente_ref;
    new.agent_name := old.agent_name;
    return new;
  elsif v_api then
    new.atendente_ref := 'agente:' || public.get_user_agent_id();
  else
    new.atendente_ref := public.atendente_do_ramal(new.atendente_ref);
  end if;
  new.agent_name := public.atendente_nome(new.atendente_ref, new.agent_name);
  return new;
end;
$function$
