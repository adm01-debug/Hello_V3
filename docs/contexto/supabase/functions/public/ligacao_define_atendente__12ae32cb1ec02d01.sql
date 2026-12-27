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
  if tg_op = 'UPDATE' then
    if v_api then
      new.atendente_ref := old.atendente_ref;
    end if;
    return new;
  end if;

  if v_api or new.atendente_ref is null then
    if new.agent_name is not null and new.agent_name = public.get_user_agent_name() then
      new.atendente_ref := 'agente:' || public.get_user_agent_id();
    else
      -- Nome repetido entre atendentes nao identifica ninguem: fica nulo (so admin ouve).
      select case when count(*) = 1 then 'agente:' || min(a.id::text) end
        into new.atendente_ref
        from public.agents a
       where a.name = new.agent_name;
    end if;
  end if;
  return new;
end;
$function$
