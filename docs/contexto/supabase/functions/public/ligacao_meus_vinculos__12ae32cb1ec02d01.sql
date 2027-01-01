CREATE OR REPLACE FUNCTION public.ligacao_meus_vinculos()
 RETURNS SETOF text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with eu as (
    select p.agent_id,
           coalesce(p.colaborador_origem_id, a.colaborador_origem_id) as colaborador
      from public.user_profiles p
      left join public.agents a on a.id = p.agent_id
     where p.id = auth.uid()
  ), gente as (
    select 'agente:' || ag.id::text as ref
      from public.agents ag
     where ag.colaborador_origem_id in (select public.gravacao_colaboradores_visiveis())
    union
    select 'bitrix:' || b.id
      from public.bitrix_users b
     where b.colaborador_origem_id in (select public.gravacao_colaboradores_visiveis())
    union
    select 'agente:' || ag.id::text
      from eu
      join public.agents ag on ag.colaborador_origem_id = eu.colaborador
     where eu.colaborador is not null
    union
    select 'agente:' || eu.agent_id::text
      from eu
     where eu.agent_id is not null
       and public.gravacao_papel() is not null
  )
  select ref from gente
   where public.gravacao_papel() is not null
$function$
