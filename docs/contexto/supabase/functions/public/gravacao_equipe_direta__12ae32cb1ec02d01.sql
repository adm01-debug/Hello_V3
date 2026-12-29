CREATE OR REPLACE FUNCTION public.gravacao_equipe_direta()
 RETURNS SETOF text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with eu as (
    select p.agent_id, coalesce(p.colaborador_origem_id, a.colaborador_origem_id) as colaborador
      from public.user_profiles p
      left join public.agents a on a.id = p.agent_id
     where p.id = auth.uid()
  )
  select 'agente:' || a.id
    from eu
    join public.rh_colaboradores_espelho e on e.supervisor_origem_id = eu.colaborador and e.origem_id <> eu.colaborador
    join public.agents a on a.colaborador_origem_id = e.origem_id and a.id is distinct from eu.agent_id
   where public.gravacao_papel() in ('supervisor', 'admin')
$function$
