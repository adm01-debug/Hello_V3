CREATE OR REPLACE FUNCTION public.ldap_bind_password_read()
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'vault', 'pg_temp'
AS $function$
declare
  v_valor text;
begin
  perform public.assert_voip_trunk_admin();

  select decrypted_secret into v_valor
    from vault.decrypted_secrets
   where name = 'ldap_bind_password';

  return v_valor;
end;
$function$
