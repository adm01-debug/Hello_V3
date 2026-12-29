CREATE OR REPLACE FUNCTION public.pessoa_visivel(p_usuario text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select public.gravacao_ve_todas()
      or (p_usuario = auth.uid()::text and public.gravacao_papel() is not null)
      or exists (
        select 1 from public.user_profiles p
          left join public.agents a on a.id = p.agent_id
         where p.id::text = p_usuario
           and coalesce(p.colaborador_origem_id, a.colaborador_origem_id)
               in (select public.gravacao_colaboradores_visiveis()))
$function$
