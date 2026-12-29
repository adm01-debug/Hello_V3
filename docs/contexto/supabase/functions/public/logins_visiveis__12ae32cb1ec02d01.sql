CREATE OR REPLACE FUNCTION public.logins_visiveis()
 RETURNS SETOF uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select auth.uid() where public.gravacao_papel() is not null
  union
  select p.id
    from public.user_profiles p
    left join public.agents a on a.id = p.agent_id
   where coalesce(p.colaborador_origem_id, a.colaborador_origem_id) in (select public.gravacao_colaboradores_visiveis())
$function$
