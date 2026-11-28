CREATE OR REPLACE FUNCTION public.assert_voip_trunk_admin()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'voip_trunk_secret: chamada sem usuario autenticado'
      using errcode = '42501';
  end if;

  if not exists (
    select 1
      from public.user_roles ur
     where ur.user_id = v_uid
       and ur.role = 'admin'
       and coalesce(ur.is_active, true)
  ) then
    raise exception 'voip_trunk_secret: somente admin'
      using errcode = '42501';
  end if;
end;
$function$
