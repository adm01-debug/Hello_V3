CREATE OR REPLACE FUNCTION public.gravacao_papel()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with eu as (
    select p.role, coalesce(p.colaborador_origem_id, a.colaborador_origem_id) as colaborador
      from public.user_profiles p
      left join public.agents a on a.id = p.agent_id
     where p.id = auth.uid()
  ), papeis as (
    select ur.role::text as papel,
           coalesce(ur.is_active, true) and (ur.expires_at is null or ur.expires_at > now()) as vale
      from public.user_roles ur where ur.user_id = auth.uid()
  )
  select case
    when eu.colaborador is not null and not exists (
           select 1 from public.rh_colaboradores_espelho e
            where e.origem_id = eu.colaborador
              and lower(e.status) !~ '^(deslig|inativ|demit)'
              and (e.data_desligamento is null or e.data_desligamento > current_date)) then null
    when exists (select 1 from papeis where vale and papel = 'admin')      then 'admin'
    when exists (select 1 from papeis where vale and papel = 'supervisor') then 'supervisor'
    when exists (select 1 from papeis where vale and papel = 'agent')      then 'agent'
    when not exists (select 1 from papeis) and eu.role = 'agent'           then 'agent'
  end
  from eu
$function$
