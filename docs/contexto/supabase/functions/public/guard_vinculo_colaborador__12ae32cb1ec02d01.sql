CREATE OR REPLACE FUNCTION public.guard_vinculo_colaborador()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_mudou boolean := new.colaborador_origem_id is not null;
begin
  if tg_op = 'UPDATE' then
    v_mudou := new.colaborador_origem_id is distinct from old.colaborador_origem_id;
  end if;
  if v_mudou
     and coalesce(current_setting('role', true), '') in ('authenticated', 'anon')
     and not public.is_admin() then
    raise exception 'Somente administrador vincula colaborador' using errcode = '42501';
  end if;
  return new;
end;
$function$
