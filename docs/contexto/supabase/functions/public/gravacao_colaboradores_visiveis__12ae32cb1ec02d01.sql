CREATE OR REPLACE FUNCTION public.gravacao_colaboradores_visiveis()
 RETURNS SETOF uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with recursive equipe(id) as (
    select coalesce(p.colaborador_origem_id, a.colaborador_origem_id)
      from public.user_profiles p
      left join public.agents a on a.id = p.agent_id
     where p.id = auth.uid()
       and coalesce(p.colaborador_origem_id, a.colaborador_origem_id) is not null
       and public.gravacao_papel() is not null
    union -- sem ALL: um ciclo na hierarquia termina sozinho
    select e.origem_id
      from public.rh_colaboradores_espelho e
      join equipe on e.supervisor_origem_id = equipe.id
     where public.gravacao_papel() in ('supervisor', 'admin')
  )
  select id from equipe
$function$
