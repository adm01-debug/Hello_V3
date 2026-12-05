-- Etapa 020 — senha do tronco SIP no Vault, com acesso só por RPC que checa o papel.
--
-- Antes: `voip_trunks.sip_password_encrypted` guardava a senha em XOR base64 usando a
-- service_role como chave. Quem tinha service_role (ou qualquer dump da tabela mais a
-- chave do ambiente) recuperava todas as senhas de tronco. O objetivo daqui é mover o
-- valor para `vault.secrets`, que fica sob a chave do próprio banco.
--
-- A coluna antiga NÃO é apagada por esta migration: linhas ainda não migradas (etapa
-- 021) continuam sendo lidas pelo caminho XOR, e a remoção do XOR é a etapa 022, depois
-- que `sip_password_encrypted` estiver nula em todas as linhas.
--
-- Idempotente: `create or replace function` e `create table if not exists`; os
-- `grant`/`revoke` podem ser repetidos sem efeito colateral.
--
-- FALHA ESPERADA (de propósito): se o schema `vault` não existir, o bloco levanta
-- exceção. Ficou assim porque uma função que devolve senha sem o Vault estaria
-- devolvendo lixo — e a fila de migrations deve parar neste ponto, não continuar em
-- silêncio.

create extension if not exists pgcrypto with schema extensions;

-- 1. Coluna de rastreio: qual tronco já tem a senha no cofre.
alter table public.voip_trunks
  add column if not exists vault_secret_name text;

comment on column public.voip_trunks.vault_secret_name is
  'Nome do segredo em vault.secrets que guarda a senha SIP (etapa 020). Nulo = senha só no formato XOR antigo.';

-- `sip_password_encrypted` pode ja ter sido removida pela etapa 022 (a ordem do
-- ledger difere do horario entre ambientes); o comment nao pode abortar tudo.
do $$
begin
  if exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'voip_trunks'
       and column_name = 'sip_password_encrypted'
  ) then
    comment on column public.voip_trunks.sip_password_encrypted is
      'LEGADO (etapa 020): XOR base64 com service_role como chave. Não gravar mais; a etapa 022 remove a coluna.';
  end if;
end;
$$;

-- 2. Guarda de papel: só quem gerencia troncos lê ou grava o segredo.
create or replace function public.assert_voip_trunk_admin()
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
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
$$;

revoke all on function public.assert_voip_trunk_admin() from public, anon;
grant execute on function public.assert_voip_trunk_admin() to authenticated, service_role;

-- 3. Escrita: cria ou atualiza o segredo do tronco.
create or replace function public.voip_trunk_secret_upsert(
  p_nome text,
  p_valor text,
  p_descricao text default null
)
returns void
language plpgsql
security definer
set search_path = public, vault, pg_temp
as $$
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
$$;

-- 4. Leitura: devolve a senha em claro. NUNCA conceder a `authenticated` — só a edge,
--    que roda com service_role, chama esta função.
create or replace function public.voip_trunk_secret_read(p_nome text)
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
   where name = p_nome;

  return v_valor;
end;
$$;

-- 5. Remoção (usada quando o tronco é apagado ou a senha é substituída).
create or replace function public.voip_trunk_secret_delete(p_nome text)
returns void
language plpgsql
security definer
set search_path = public, vault, pg_temp
as $$
begin
  perform public.assert_voip_trunk_admin();
  delete from vault.secrets where name = p_nome;
end;
$$;

-- 6. Permissões: o corpo das funções é security definer, então `authenticated` chega
--    ao `assert_voip_trunk_admin` e nada além. `anon` não executa nenhuma delas.
revoke all on function public.voip_trunk_secret_upsert(text, text, text) from public, anon;
revoke all on function public.voip_trunk_secret_read(text) from public, anon;
revoke all on function public.voip_trunk_secret_delete(text) from public, anon;

grant execute on function public.voip_trunk_secret_upsert(text, text, text) to authenticated, service_role;
grant execute on function public.voip_trunk_secret_read(text) to service_role;
grant execute on function public.voip_trunk_secret_delete(text) to authenticated, service_role;
