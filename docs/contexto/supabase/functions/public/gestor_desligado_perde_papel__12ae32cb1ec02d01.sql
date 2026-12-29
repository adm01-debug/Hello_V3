CREATE OR REPLACE FUNCTION public.gestor_desligado_perde_papel()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  update public.user_roles ur
     set is_active = false
    from public.user_profiles p
    left join public.agents a on a.id = p.agent_id
    join public.rh_colaboradores_espelho e
      on e.origem_id = coalesce(p.colaborador_origem_id, a.colaborador_origem_id)
   where ur.user_id = p.id
     and ur.role = 'supervisor'
     and ur.is_active is not false
     and (lower(e.status) ~ '^(deslig|inativ|demit)' or e.data_desligamento <= current_date);
  return null;
end;
$function$
