CREATE OR REPLACE FUNCTION public.voip_trunk_secret_upsert(p_nome text, p_valor text, p_descricao text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'vault', 'pg_temp'
AS $function$
declare
  v_id bigint;
begin
  perform public.assert_voip_trunk_admin();

  if p_nome !~ '^sip_trunk_[0-9a-f-]{36}$' then
    raise exception 'voip_trunk_secret_upsert: nome invalido (%)', p_nome
      using errcode = '22023';
  end if;
  if p_valor is null or length(p_valor) = 0 then
    raise exception 'voip_trunk_secret_upsert: senha vazia'
      using errcode = '22023';
  end if;

  select id into v_id from vault.secrets where name = p_nome;

  if v_id is null then
    perform vault.create_secret(p_valor, p_nome, coalesce(p_descricao, 'Senha do tronco SIP'));
  else
    perform vault.update_secret(v_id, p_valor, p_nome, coalesce(p_descricao, 'Senha do tronco SIP'));
  end if;

  update public.voip_trunks
     set vault_secret_name = p_nome
   where id::text = substring(p_nome from '^sip_trunk_(.*)$');
end;
$function$
