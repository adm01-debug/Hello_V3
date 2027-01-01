CREATE OR REPLACE FUNCTION public.ligacao_nomes_visiveis()
 RETURNS SETOF text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with eu as (
    select coalesce(p.agent_id, a.id) as agente,
           coalesce(p.colaborador_origem_id, a.colaborador_origem_id) as colaborador
      from public.user_profiles p
      left join public.agents a on a.id = p.agent_id
     where p.id = auth.uid()
  ), nomes as (
    select ag.id as agente
      from eu join public.agents ag on ag.id = eu.agente
    union
    select ag.id
      from eu join public.agents ag on ag.colaborador_origem_id = eu.colaborador
     where eu.colaborador is not null
  ), nomes_equipe as (
    select ag.id
      from eu
     cross join lateral (
       select e.origem_id from public.rh_colaboradores_espelho e where e.origem_id = eu.colaborador
       union
       select e.origem_id
         from public.rh_colaboradores_espelho e
        where e.supervisor_origem_id = eu.colaborador) equipe
      join public.agents ag on ag.colaborador_origem_id = equipe.origem_id
     where public.ligacao_ve_equipe()
  )
  select ag.name from public.agents ag
   where ag.id in (select agente from nomes union select id from nomes_equipe)
     and ag.name is not null
$function$
