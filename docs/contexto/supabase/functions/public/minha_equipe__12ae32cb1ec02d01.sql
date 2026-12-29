CREATE OR REPLACE FUNCTION public.minha_equipe()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'papel',   public.gravacao_papel(),
    'ligado',  exists (select 1 from public.user_profiles p
                         left join public.agents a on a.id = p.agent_id
                        where p.id = auth.uid() and coalesce(p.colaborador_origem_id, a.colaborador_origem_id) is not null),
    'pessoas', greatest((select count(*) from public.gravacao_colaboradores_visiveis()) - 1, 0))
$function$
