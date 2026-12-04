-- Etapa 022 (A-070): a senha de bind do LDAP deixa de ser cifrada em XOR.
--
-- `ldap-sync` guardava a senha dentro de system_settings.value com o mesmo
-- XOR caseiro dos troncos SIP: chave = SUPABASE_SERVICE_ROLE_KEY, com
-- fallback para a constante publica "fallback-key". O prefixo da chave sai de
-- qualquer ciphertext (os primeiros bytes do JWT sao texto conhecido) e
-- rotacionar a service_role torna a senha ilegivel.
--
-- Nada era gravado hoje: system_settings nao tem a chave 'ldap_config', entao
-- nao ha dado a migrar. A senha passa a morar no Vault, com o nome fixo
-- 'ldap_bind_password', e a configuracao guarda so `vault_secret_name`.
--
-- As funcoes genericas de segredo reaproveitam a guarda de admin dos troncos
-- SIP (assert_voip_trunk_admin), que e a mesma regra: so admin mexe aqui.
create or replace function public.ldap_bind_password_upsert(p_valor text)
returns text
language plpgsql
security definer
set search_path = public, vault, pg_temp
as $$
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
$$;

create or replace function public.ldap_bind_password_read()
returns text
language plpgsql
security definer
set search_path = public, vault, pg_temp
as $$
declare
  v_valor text;
begin
  perform public.assert_voip_trunk_admin();

  select decrypted_secret into v_valor
    from vault.decrypted_secrets
   where name = 'ldap_bind_password';

  return v_valor;
end;
$$;

revoke all on function public.ldap_bind_password_upsert(text) from public, anon;
revoke all on function public.ldap_bind_password_read() from public, anon;
grant execute on function public.ldap_bind_password_upsert(text) to authenticated, service_role;
grant execute on function public.ldap_bind_password_read() to service_role;

comment on function public.ldap_bind_password_upsert(text) is
  'Guarda a senha de bind LDAP no Vault. Substitui o XOR de ldap-sync (etapa 022).';
comment on function public.ldap_bind_password_read() is
  'Le a senha de bind LDAP do Vault. So service_role: nenhum cliente precisa dela.';
