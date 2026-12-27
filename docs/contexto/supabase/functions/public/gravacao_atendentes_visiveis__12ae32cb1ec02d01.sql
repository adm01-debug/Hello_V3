CREATE OR REPLACE FUNCTION public.gravacao_atendentes_visiveis()
 RETURNS SETOF text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select 'agente:' || p.agent_id
    from public.user_profiles p
   where p.id = auth.uid()
     and p.agent_id is not null
     and public.gravacao_papel() is not null
  union
  select 'agente:' || a.id
    from public.agents a
   where a.colaborador_origem_id in (select public.gravacao_colaboradores_visiveis())
  union
  select 'bitrix:' || b.id
    from public.bitrix_users b
   where b.colaborador_origem_id in (select public.gravacao_colaboradores_visiveis())
$function$
