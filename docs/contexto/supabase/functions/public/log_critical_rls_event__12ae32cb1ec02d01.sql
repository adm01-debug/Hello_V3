CREATE OR REPLACE FUNCTION public.log_critical_rls_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_user_id uuid;
begin
  v_user_id := auth.uid();

  begin
    insert into public.audit_logs (
      user_id, action, resource_type, resource_id, details, ip_address
    ) values (
      v_user_id,
      tg_op || '_SENSITIVE',
      tg_table_name,
      case when tg_op = 'DELETE' then old.id::text else new.id::text end,
      jsonb_build_object(
        'operation', tg_op,
        'table', tg_table_name,
        'old_data', case when tg_op in ('DELETE', 'UPDATE') then to_jsonb(old) else null end,
        'new_data', case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) else null end,
        'context', 'Database Trigger'
      ),
      inet_client_addr()::text
    );
  exception when others then
    raise warning 'log_critical_rls_event: auditoria de %.% falhou (%): %',
      tg_table_schema, tg_table_name, sqlstate, sqlerrm;
  end;

  return case when tg_op = 'DELETE' then old else new end;
end;
$function$
