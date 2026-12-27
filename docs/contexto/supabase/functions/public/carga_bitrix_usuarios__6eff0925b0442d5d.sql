CREATE OR REPLACE FUNCTION public.carga_bitrix_usuarios(p_lote jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_n integer;
begin
  insert into public.bitrix_users (id, name, last_name, email, active)
  select u.id, u.nome, u.sobrenome, u.email, u.ativo
    from jsonb_to_recordset(p_lote) as u(id text, nome text, sobrenome text, email text, ativo boolean)
  on conflict (id) do update
    set name = excluded.name, last_name = excluded.last_name,
        email = excluded.email, active = excluded.active, last_sync_at = now();
  get diagnostics v_n = row_count;
  return v_n;
end;
$function$
