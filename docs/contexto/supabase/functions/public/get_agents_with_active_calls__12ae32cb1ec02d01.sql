CREATE OR REPLACE FUNCTION public.get_agents_with_active_calls()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
    result json;
begin
    select json_agg(json_build_object(
        'id', a.id,
        'name', a.name,
        'status', a.status,
        'avatar_url', a.avatar_url,
        'extension', a.extension,
        'active_call_started_at', s.started_at,
        'active_call_caller', case when s.visivel then s.caller_name end
    )) into result
    from public.agents a
    left join (
        select distinct on (c.agent_name) c.agent_name, c.started_at, c.caller_name,
               (select public.gravacao_ve_todas())
               or c.atendente_ref in (select public.gravacao_atendentes_visiveis())
               or c.criada_por in (select public.logins_visiveis()) as visivel
        from public.call_sessions c
        where c.status = 'active'
        order by c.agent_name, c.started_at desc
    ) s on a.name = s.agent_name;

    return coalesce(result, '[]'::json);
end;
$function$
