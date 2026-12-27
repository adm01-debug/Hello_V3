CREATE OR REPLACE FUNCTION public.dp_ler_superiores()
 RETURNS TABLE(origem_id uuid, supervisor_origem_id uuid)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare
  v_dsn text;
  v_pode boolean;
begin
  select decrypted_secret into v_dsn from vault.decrypted_secrets where name = 'dp_hellov3_dsn';
  if v_dsn is null or position('PENDENTE' in v_dsn) > 0 then
    return;
  end if;
  select t.pode into v_pode
    from dblink(v_dsn, $q$select has_column_privilege('public.colaboradores', 'supervisor_id', 'SELECT')$q$)
      as t(pode boolean);
  if v_pode is not true then
    return;
  end if;
  return query
    select t.id, t.supervisor_id
      from dblink(v_dsn, 'select id, supervisor_id from public.colaboradores') as t(id uuid, supervisor_id uuid);
end;
$function$
