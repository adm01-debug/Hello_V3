CREATE OR REPLACE FUNCTION public.ldap_bind_password_upsert(p_valor text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'vault', 'pg_temp'
AS $function$
declare
  v_nome constant text := 'ldap_bind_password';
  v_id bigint;
begin
  perform public.assert_voip_trunk_admin();

  if p_valor is null or length(p_valor) = 0 then
    raise exception 'ldap_bind_password_upsert: senha vazia'
      using errcode = '22023';
  end if;

  select id into v_id from vault.secrets where name = v_nome;

  if v_id is null then
    perform vault.create_secret(p_valor, v_nome, 'Senha de bind do LDAP (etapa 022)');
  else
    perform vault.update_secret(v_id, p_valor, v_nome, 'Senha de bind do LDAP (etapa 022)');
  end if;

  return v_nome;
end;
$function$
