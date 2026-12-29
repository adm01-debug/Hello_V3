#!/usr/bin/env bash
# Etapa 134 - aplica as migrations do repositorio num Postgres vazio e registra
# cada falha. O objetivo nao e "passar de qualquer jeito": e provar (ou refutar)
# que um banco novo pode ser criado a partir do repositorio.
#
# Uso:
#   DATABASE_URL=postgres://... scripts/ci/apply-migrations.sh
#   scripts/ci/apply-migrations.sh --listar-falhas   # so a lista arquivo|motivo
#
# O Postgres puro nao tem os objetos que o Supabase traz prontos (auth, storage,
# realtime, vault, pg_cron, pg_net, pgjwt). O bootstrap abaixo cria esses
# objetos com a mesma forma que as migrations esperam; sem eles ~70% das
# migrations falham por motivo que nao e do repositorio.
set -uo pipefail

DIR_MIGRATIONS="${DIR_MIGRATIONS:-supabase/migrations}"
RELATORIO="${RELATORIO:-/tmp/apply-migrations-$(date +%Y%m%d-%H%M%S).log}"
PARAR_EM="${PARAR_EM:-0}"   # 1 = para no primeiro erro

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "ERRO: defina DATABASE_URL (ex.: postgres://postgres:postgres@127.0.0.1:5432/hello)" >&2
  exit 2
fi

# -w: nunca pedir senha no terminal (o script roda no CI, sem ninguem digitando).
PSQL=(psql -w)
# Mensagens em ingles: o relatorio e lido por regex e por humano; mistura de idioma
# por causa do locale do container quebra a extracao do motivo.
export PGCLIENTENCODING=UTF8 LC_MESSAGES=C LANG=C
# No Supabase as extensoes vivem em `extensions` (e o search_path de quem roda as
# migrations passa por ela). Sem isso, `gin_trgm_ops`, `gen_random_bytes` e
# `uuid_generate_v4()` nao sao encontrados e a migration falha por motivo que nao
# e do repositorio.
# Nao usar PGOPTIONS -c search_path aqui: ele sobrescreve o search_path da role e
# na imagem oficial isso derruba `set role`, `create schema` e o schema `auth`.
# O caminho de fallback abaixo (role sem `extensions`) usa PGOPTIONS proprio.
BASE_PGOPTIONS="${PGOPTIONS:-}"
PGOPTIONS_ROLE="${PGOPTIONS:-}"

# A imagem oficial supabase/postgres tem dois papeis com papeis diferentes: o
# `sql` da migracao roda como `postgres` (que e o dono dos objetos em producao e
# tem EXECUTE nas funcoes de dblink/cron), enquanto `supabase_admin` e o
# superusuario dono de vault/realtime. Tentar rodar tudo como supabase_admin
# quebra dblink (permission denied for function dblink_connect_u). Entao o loop de
# aplicacao usa `postgres` e o que precisa de superusuario (semear o Vault) usa
# `psql_super`, com a senha informada em DATABASE_URL_SENHA.
if [[ -z "${DATABASE_URL_USUARIO:-}" ]]; then
  for u in postgres supabase_admin; do
    if [[ -n "${DATABASE_URL_SENHA:-}" ]]; then
      tentativa="${DATABASE_URL/\/\/[^@\/]*@/\/\/$u:$DATABASE_URL_SENHA@}"
    else
      tentativa="$DATABASE_URL"
    fi
    if "${PSQL[@]}" "$tentativa" -v ON_ERROR_STOP=1 -q -t -A -c "select 1" >/dev/null 2>&1; then
      DATABASE_URL="$tentativa"; DATABASE_URL_USUARIO="$u"; break
    fi
  done
fi
export PGOPTIONS="$PGOPTIONS_ROLE"
# A auditoria do lock otimista (trigger enforce_optimistic_lock) grava o conflito
# por dblink em outra sessao; quando o DSN dedicado do Vault nao existe (banco
# descartavel, projeto novo) ela cai no loopback desta sessao e precisa da senha.
# O trigger roda aqui no apply, nao nos testes, entao a GUC e carimbada agora.
if [[ -n "${DATABASE_URL_SENHA:-}" ]]; then
  export PGOPTIONS="$PGOPTIONS -c olc_auditoria_fallback.senha=$DATABASE_URL_SENHA"
fi
# A role da imagem oficial ja resolve `extensions` no search_path; forcar por
# PGOPTIONS so e necessario no Postgres puro.
if [[ "$DATABASE_URL_USUARIO" == "postgres" ]]; then
  export PGOPTIONS="$BASE_PGOPTIONS -c search_path=extensions,public"
fi
if [[ -z "${DATABASE_URL_USUARIO:-}" ]]; then
  echo "ERRO: nao consegui conectar em $DATABASE_URL" >&2
  exit 3
fi

psql_q() { "${PSQL[@]}" "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -t -A "$@"; }
psql_f() { "${PSQL[@]}" "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "$1"; }

# URL do superusuario da imagem (supabase_admin), derivada de DATABASE_URL.
# Vazia quando nao da para derivar: os shims que a usam caem no caminho normal.
SUPER_URL=""
_dono_vault=$("${PSQL[@]}" "$DATABASE_URL" -q -t -A \
  -c "select pg_get_userbyid(nspowner) from pg_namespace where nspname = 'vault'" 2>/dev/null || true)
if [[ -n "$_dono_vault" && "$_dono_vault" != "$DATABASE_URL_USUARIO" && -n "${DATABASE_URL_SENHA:-}" ]]; then
  tentativa="${DATABASE_URL/\/\/[^@\/]*@/\/\/$_dono_vault:$DATABASE_URL_SENHA@}"
  if "${PSQL[@]}" "$tentativa" -v ON_ERROR_STOP=1 -q -t -A -c "select 1" >/dev/null 2>&1; then
    SUPER_URL="$tentativa"
  fi
fi
# psql_super arquivo...: roda como superusuario quando disponivel; sem ele roda
# como o usuario da conexao (o shim entao avisa e segue, em vez de abortar).
psql_super() {
  if [[ -n "$SUPER_URL" ]]; then
    "${PSQL[@]}" "$SUPER_URL" -v ON_ERROR_STOP=1 -q -f "$1"
  else
    psql_f "$1"
  fi
}

_shim_dir=$(mktemp -d)
trap 'rm -rf "$_shim_dir"' EXIT

# Escreve o shim e aplica. "objeto ja existe" e esperado e silencioso; qualquer
# outro erro vira AVISO no relatorio, senao o bootstrap falha calado.
# SUPER=1 aplica o shim como superusuario (vault, do supabase_admin).
shim() {
  local nome="$1"; shift
  local arquivo="$_shim_dir/$nome.sql"
  cat > "$arquivo"
  local saida
  # Ordem: superusuario primeiro (e o dono do schema `vault`; o `postgres` das
  # migrations leva "permission denied"), depois o usuario normal.
  local saida rc=0
  if [[ "${SUPER:-0}" == "1" ]]; then
    saida=$(psql_super "$arquivo" 2>&1) || rc=$?
  fi
  if [[ "${SUPER:-0}" != "1" ]] || [[ $rc -ne 0 ]]; then
    saida=$(psql_f "$arquivo" 2>&1) || rc=$?
  fi
  if [[ $rc -ne 0 ]]; then
    if echo "$saida" | grep -qiE 'already exists|duplicate|ja existe'; then
      :
    else
      echo "AVISO bootstrap/$nome: $(echo "$saida" | grep -iE 'erro|error' | head -1)" >&2
      # o motivo real pode estar em DETAIL/HINT/CONTEXT: um shim inteiro roda numa
      # unica transacao e o erro apontado pode ser efeito colateral de outro
      echo "$saida" | grep -iE 'detail|hint|context' | head -2 | sed 's/^/  /' >&2
    fi
  fi
}

bootstrap() {
  shim roles <<'SQL'
    do $$
    declare r text;
    begin
      -- `grant %I to authenticator` e proposital: sem um MEBRO nada assume o
      -- papel, e um `create role` moderno concede o papel novo ao criador, o que
      -- faria `supabase_admin` herdar anon/authenticated (grants e revokes das
      -- migrations iriam para as roles de API e o `set role` dos testes mentiria).
      -- Com o authenticator como unico membro, `set role anon` segue sem efeito.
      -- `authenticator` e `service_role` primeiro: o grant seguinte exige que o
      -- papel pai exista (a ordem do loop anterior abortava o bloco inteiro em
      -- banco limpo, e nenhum papel era criado).
      foreach r in array array['authenticator','service_role','anon','authenticated',
                               'supabase_admin','supabase_auth_admin','supabase_storage_admin',
                               'pgbouncer','postgres_read_only'] loop
        if not exists (select 1 from pg_roles where rolname = r) then
          execute format('create role %I nologin noinherit nobypassrls', r);
          if r <> 'authenticator' then
            execute format('grant %I to authenticator', r);
          end if;
        end if;
      end loop;
    end $$;
SQL

  # A imagem oficial ja cria supabase_admin como superusuario; aqui o harness
  # promove o proprio usuario para que `delete from pg_constraint` (etapa
  # 20261204260000) e `revoke ... cascade` funcionem como em producao.
  shim superuser <<'SQL'
    do $$
    begin
      if not (select rolsuper from pg_roles where rolname = current_user) then
        execute format('alter role %I superuser', current_user);
      end if;
    end $$;
SQL

  # O CHECK de compliance_rules.rule_type nasce em 20261204220000 (etapa 139), que
  # roda depois do seed de 20260417110551 ('promise', 'forbidden_word',
  # 'sensitive_data'). No banco de producao a constraint nao existia nessa altura;
  # aqui ela ja esta aplicada, entao o seed roda com a checagem suspensa e a etapa
  # 139 normaliza os valores logo depois.
  shim compliance_seed <<'SQL'
    do $$
    begin
      if to_regclass('public.compliance_rules') is not null then
        alter table public.compliance_rules drop constraint if exists compliance_rules_rule_type_check;
      end if;
    end $$;
SQL

  shim schemas <<'SQL'
    create schema if not exists auth;
    create schema if not exists storage;
    create schema if not exists realtime;
    create schema if not exists graphql;
    create schema if not exists graphql_public;
    create schema if not exists extensions;
    create schema if not exists supabase_migrations;
    create schema if not exists supabase_functions;
    create schema if not exists vault;
SQL

  # Depois dos schemas: no Supabase as extensoes vivem em `extensions`, e e por la
  # que o search_path das migrations as encontra.
  # Ordem importa: no Supabase o pg_net e do usuario `supabase_admin` com schema
  # `net`. A imagem oficial ja o instala assim; tentar `create extension pg_net`
  # antes (linha `schema net is not a member of extension`) derruba o shim inteiro
  # e nenhuma extensao e criada. Por isso as que vivem em `extensions` vem antes.
  # pg_cron NAO e instalado aqui de proposito (ver o shim `cron`): o hook
  # after-create da imagem aborta com "dependent privileges exist". Um banco de
  # nome diferente de `cron.database_name` tambem recusaria o install; o shim
  # cobre os dois casos.
  # O schema `cron` nasce ANTES do shim `cron`: o fallback daquele shim faz
  # `create table if not exists cron.job`, e sem o schema o bloco inteiro
  # abortava com `schema "cron" does not exist` (a imagem `postgres:17` nao tem
  # pg_cron, entao o caminho de fallback e o normal no CI).
  shim cron_schema <<'SQL'
    create schema if not exists cron;
SQL

  shim extensoes <<'SQL'
    create extension if not exists pgcrypto schema extensions;
    create extension if not exists "uuid-ossp" schema extensions;
    create extension if not exists pg_trgm schema extensions;
    create extension if not exists btree_gin;
    create extension if not exists unaccent;
    create extension if not exists citext;
    create extension if not exists pg_stat_statements schema extensions;
    create extension if not exists vector;
    create extension if not exists dblink;
    -- `supabase_vault` so existe na imagem Supabase; a imagem `postgres:17` nao
    -- traz. O shim `vault` abaixo completa o que as migrations usam dela.
    do $bloco$
    begin
      create extension if not exists supabase_vault;
    exception when others then
      raise notice 'supabase_vault real indisponivel (%); seguindo com o shim', sqlerrm;
    end
    $bloco$;
SQL

  shim auth_users <<'SQL'
    -- Em producao auth.users vem do GoTrue. Na imagem oficial ele ja existe com
    -- outra forma (sem email_confirmed_at, por exemplo), e CREATE TABLE IF NOT
    -- EXISTS nao altera nada; as colunas que as migrations usam sao garantidas
    -- uma a uma abaixo.
    create table if not exists auth.users (
      instance_id uuid, id uuid primary key default gen_random_uuid(),
      aud varchar(255), role varchar(255), email varchar(255), encrypted_password varchar(255),
      invited_at timestamptz, confirmation_token varchar(255),
      confirmation_sent_at timestamptz, recovery_token varchar(255), recovery_sent_at timestamptz,
      email_change_token_new varchar(255), email_change varchar(255), email_change_sent_at timestamptz,
      last_sign_in_at timestamptz, raw_app_meta_data jsonb, raw_user_meta_data jsonb,
      is_super_admin boolean, created_at timestamptz default now(), updated_at timestamptz default now(),
      phone text, phone_confirmed_at timestamptz, phone_change text default '',
      phone_change_token varchar(255) default '', phone_change_sent_at timestamptz,
      email_change_token_current varchar(255) default '', email_change_confirm_status smallint default 0,
      banned_until timestamptz, reauthentication_token varchar(255), reauthentication_sent_at timestamptz,
      is_sso_user boolean not null default false, deleted_at timestamptz, is_anonymous boolean not null default false
    );
    alter table auth.users add column if not exists email_confirmed_at timestamptz;
    create table if not exists auth.identities (
      id uuid primary key default gen_random_uuid(), provider_id text not null, user_id uuid not null,
      identity_data jsonb not null, provider text not null, last_sign_in_at timestamptz,
      created_at timestamptz default now(), updated_at timestamptz default now(),
      email text generated always as (lower(identity_data->>'email')) stored
    );
    create table if not exists auth.sessions (
      id uuid primary key, user_id uuid not null, created_at timestamptz default now(),
      updated_at timestamptz default now(), factor_id uuid, aal text, not_after timestamptz
    );
    create table if not exists auth.refresh_tokens (
      instance_id uuid, id bigserial primary key, token varchar(255) unique, user_id varchar(255),
      revoked boolean, created_at timestamptz default now(), updated_at timestamptz default now(),
      parent varchar(255), session_id uuid
    );
    create table if not exists auth.mfa_factors (
      id uuid primary key default gen_random_uuid(), user_id uuid not null, friendly_name text,
      factor_type text, status text, created_at timestamptz default now(), updated_at timestamptz default now(),
      secret text, phone text, last_challenged_at timestamptz
    );
    alter table auth.users enable row level security;
    alter table auth.identities enable row level security;
    alter table auth.sessions enable row level security;
    grant usage on schema auth to anon, authenticated, service_role;
    grant select on auth.users to service_role;
SQL

  shim auth_funcoes <<'SQL'
    -- Espelha o auth.uid() do Supabase: le request.jwt.claim.sub e cai para o
    -- campo sub de request.jwt.claims, que e o que as sondas de concorrencia
    -- (dblink) definem. Sem esse fallback, toda funcao que exige sessao
    -- (claim_next_dialer_contact) devolve vazio em banco recem-criado.
    create or replace function auth.uid() returns uuid
      language sql stable as $$
        select coalesce(
          nullif(current_setting('request.jwt.claim.sub', true), ''),
          nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'
        )::uuid
      $$;
    create or replace function auth.jwt() returns jsonb
      language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    create or replace function auth.role() returns text
      language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'anon') $$;
    create or replace function auth.email() returns text
      language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.email', true), ''), '') $$;
    create or replace function auth.encrypt_password(password text) returns text
      language sql as $$ select crypt(password, gen_salt('bf')) $$;
SQL

  # A imagem oficial do Supabase ja traz storage.* do supabase_storage_admin.
  # Se a versao instalada nao tiver as colunas que as migrations usam (public,
  # file_size_limit, allowed_mime_types), recria a tabela vazia na nossa versao.
  # Sem trocar de role: na imagem oficial `postgres` nao tem CREATE em `storage`,
  # e um `set role` que falha derruba o shim inteiro. Quem executa estas
  # migrations e o dono do schema (supabase_admin na imagem).
  shim storage_pre <<'SQL'
    do $$
    declare faltam text; f record;
    begin
      select string_agg(c, ', ') into faltam
        from unnest(array['public','file_size_limit','allowed_mime_types']) c
       where not exists (select 1 from information_schema.columns
                          where table_schema = 'storage' and table_name = 'buckets'
                            and column_name = c);
      if faltam is not null then
        -- storage.objects pode ser de outra versao (ou da extensao do storage):
        -- `drop table if exists` de tabela que nao e nossa aborta a transacao
        -- do shim inteiro. Cada passo tem o proprio tratamento.
        for f in select p.oid::regprocedure as sig, p.proname
                   from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                  where n.nspname = 'storage' and p.proname = 'foldername'
        loop
          execute format('drop function if exists %s', f.sig);
        end loop;
        execute 'drop table if exists storage.objects cascade';
        execute 'drop table if exists storage.prefixes cascade';
        execute 'drop table if exists storage.buckets cascade';
        raise notice 'storage.buckets recriada (colunas ausentes: %)', faltam;
      end if;
    end $$;
SQL

  shim storage <<'SQL'
    -- Helper da API de Storage (storage.foldername(name)). Nasce DEPOIS das
    -- recriacoes de tabela do storage_pre, que a levariam junto no cascade.
    create or replace function storage.foldername(p_name text) returns text[]
      language sql immutable as $fn$
        select (string_to_array(p_name, '/'))[1:array_length(string_to_array(p_name, '/'), 1) - 1]
      $fn$;
    grant execute on function storage.foldername(text) to anon, authenticated, service_role;

    create table if not exists storage.buckets (
      id text primary key, name text not null, owner uuid, created_at timestamptz default now(),
      updated_at timestamptz default now(), public boolean default false,
      avif_autodetection boolean default false, file_size_limit bigint,
      allowed_mime_types text[], owner_id text
    );
    create table if not exists storage.objects (
      id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets(id),
      name text, owner uuid, created_at timestamptz default now(), updated_at timestamptz default now(),
      last_accessed_at timestamptz default now(), metadata jsonb, version text,
      owner_id text, user_metadata jsonb,
      path_tokens text[] generated always as (string_to_array(name, '/')) stored
    );
    create table if not exists storage.migrations (
      id integer primary key, name varchar(100) unique not null, hash varchar(40) not null,
      executed_at timestamptz default now()
    );
    create table if not exists storage.prefixes (
      bucket_id text, name text, created_at timestamptz default now(), updated_at timestamptz default now(),
      primary key (bucket_id, name)
    );
    alter table storage.buckets enable row level security;
    alter table storage.objects enable row level security;
    grant usage on schema storage to anon, authenticated, service_role;
    -- No Supabase estes grants vem da instalacao do Storage e dos containers
    -- (storage-api, realtime). Sem eles o teste de policies morre em
    -- 'permission denied' antes de chegar a RLS.
    grant select on storage.buckets to anon, authenticated;
    grant select, insert, update, delete on storage.objects to anon, authenticated, service_role;
    grant insert on storage.buckets to service_role;

    -- O Storage de verdade recusa DELETE por SQL em storage.objects ("Use the
    -- Storage API instead"): a limpeza de arquivo so acontece pelo servico. Sem
    -- este trigger o banco local aceita um caminho que producao nao tem.
    create or replace function storage.objects_no_sql_delete() returns trigger
      language plpgsql security definer set search_path = pg_catalog, pg_temp as $fn$
    begin
      raise exception 'Direct deletion from storage tables is not allowed. Use the Storage API instead.'
        using errcode = '42501';
    end $fn$;
    drop trigger if exists objects_dml_guard on storage.objects;
    drop trigger if exists objects_no_sql_delete on storage.objects;
    create trigger objects_no_sql_delete before delete on storage.objects
      for each row execute function storage.objects_no_sql_delete();
SQL

  # O Supabase real entrega, por default privileges do `supabase_admin`, DML nas
  # tabelas e EXECUTE nas funcoes de `public` para anon/authenticated/service_role.
  # Sem isso todo CREATE TABLE do repositorio nasce privado e os testes de RLS
  # acusam "tabela fechada" (que em producao esta aberta) como se fosse defeito.
  # So DML: EXECUTE amplo anularia os REVOKE de funcao das etapas 040/146.
  shim public_grants <<'SQL'
    grant usage on schema public to anon, authenticated, service_role;
    grant select, insert, update, delete on all tables in schema public
      to anon, authenticated, service_role;
    grant usage, select on all sequences in schema public to anon, authenticated, service_role;
    alter default privileges for role supabase_admin in schema public
      grant select, insert, update, delete on tables to anon, authenticated, service_role;
    alter default privileges for role supabase_admin in schema public
      grant usage, select on sequences to anon, authenticated, service_role;
SQL

  # O CLI do Supabase tem o ledger proprio; as sondas de historico leem os dois.
  # As colunas sao as do GoTrue desta versao (email_confirmed_at): as sondas
  # inserem em auth.users e `confirmed_at` nao existe em producao.
  shim auth_users_extra <<'SQL'
    alter table auth.users
      add column if not exists confirmed_at timestamptz
      generated always as (least(email_confirmed_at, phone_confirmed_at)) stored;
SQL

  shim supabase_migrations <<'SQL'
    create table if not exists supabase_migrations.schema_migrations (
      version text primary key, statements text[], name text, created_by text,
      idempotency_key text, rollback text[]
    );
    grant usage on schema supabase_migrations to anon, authenticated, service_role;
    grant select on supabase_migrations.schema_migrations to anon, authenticated, service_role;
SQL

  # Dados minimos de fixture para os testes SQL que simulam sessao autenticada.
  # Em producao essas linhas vem do uso real; num banco vazio de CI os testes de
  # RLS abortavam com "sem usuario em auth.users". So semeia o que falta: o
  # harness nao roda em banco com dados e nunca sobrescreve nada existente.
  # `fixture_dados` e chamado duas vezes: antes das migrations (cria auth.users,
  # que varias etapas usam) e de novo depois de todas (user_profiles, accounts e
  # user_roles so nascem no meio da fila, entao na primeira passada eles falham
  # sem abortar nada). O shim e idempotente.
  shim fixture_dados_1 <<'SQL'
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                            email_confirmed_at, created_at, updated_at)
    select '00000000-0000-0000-0000-00000000f1f1'::uuid,
           '00000000-0000-0000-0000-000000000000'::uuid,
           'authenticated', 'authenticated', 'fixture-admin@local.invalid', 'x',
           now(), now(), now()
    where not exists (select 1 from auth.users);

    insert into auth.identities (id, user_id, provider_id, provider, identity_data,
                                 last_sign_in_at, created_at, updated_at)
    select gen_random_uuid(), u.id, u.id::text, 'email',
           jsonb_build_object('sub', u.id::text, 'email', u.email),
           now(), now(), now()
    from auth.users u
    where not exists (select 1 from auth.identities i where i.user_id = u.id);

    -- Esta passada roda antes das migrations (user_profiles ainda nao existe) e
    -- de novo depois da fila inteira; sem a guarda, a primeira aborta o bloco.
    do $fix$
    begin
      if to_regclass('public.user_profiles') is not null then
        insert into public.user_profiles (id, email)
        select u.id, u.email from auth.users u
        where u.email is not null
          and not exists (select 1 from public.user_profiles up where up.id = u.id);
      end if;
    end $fix$;

    -- current_stage tem CHECK de dominios (adoption/at_risk/expansion/growth);
    -- qualquer outro valor aborta a fixture inteira.
    insert into public.accounts (name, current_stage)
    select 'fixture conta', 'growth'
    where not exists (select 1 from public.accounts);

    -- Os testes de RLS que simulam admin leem public.user_roles da fixture.
    insert into public.user_roles (user_id, role, is_active)
    select u.id, r.role, true
    from auth.users u
    cross join (values ('admin'::public.app_role), ('supervisor'::public.app_role)) as r(role)
    where u.email = 'fixture-admin@local.invalid'
      and not exists (
        select 1 from public.user_roles ur
        where ur.user_id = u.id and ur.role = r.role and coalesce(ur.is_active, true));

    -- Segundo usuario sem papel: os testes de RLS comparam o que o admin ve com
    -- o que o usuario comum ve. Com um unico usuario eles abortam no \gset.
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                            email_confirmed_at, created_at, updated_at)
    select '00000000-0000-0000-0000-00000000f2f2'::uuid,
           '00000000-0000-0000-0000-000000000000'::uuid,
           'authenticated', 'authenticated', 'fixture-user@local.invalid', 'x',
           now(), now() + interval '1 second', now() + interval '1 second'
    where not exists (select 1 from auth.users where email = 'fixture-user@local.invalid');

    insert into auth.identities (id, user_id, provider_id, provider, identity_data,
                                 last_sign_in_at, created_at, updated_at)
    select gen_random_uuid(), u.id, u.id::text, 'email',
           jsonb_build_object('sub', u.id::text, 'email', u.email),
           now(), now(), now()
    from auth.users u
    where u.email = 'fixture-user@local.invalid'
      and not exists (select 1 from auth.identities i where i.user_id = u.id);

    -- Linha minima nas tabelas de cliente: os gates que comparam "o que o admin
    -- ve" com "o que o usuario comum ve" precisam de pelo menos 1 linha, senao
    -- o teste morre em 'leu 0 linhas' e nao prova nada sobre a policy.
    insert into public.contacts (name, phone, email)
    select 'Contato fixture', '+5500000000100', 'contato-fixture@local.invalid'
    where not exists (select 1 from public.contacts);

    insert into public.conversations (channel, status, subject)
    select 'whatsapp', 'open', 'Conversa fixture'
    where not exists (select 1 from public.conversations);

    insert into public.call_sessions (caller_name, agent_name, status)
    select 'Chamador fixture', 'Agente fixture', 'active'
    where not exists (select 1 from public.call_sessions);

    -- A stack real cria estes buckets pela API de Storage; as migrations so
    -- declaram as policies deles. Sem a linha do bucket o teste de policies
    -- falha na FK antes de exercitar a RLS.
    insert into storage.buckets (id, name, public)
    select b, b, false from unnest(array['queue-audio', 'data-lake-exports', 'virtual-fax-docs']) as b
    where not exists (select 1 from storage.buckets x where x.id = b);
SQL

  shim grants_post <<'SQL'
    grant usage on schema public to anon, authenticated, service_role;
    do $$
    declare t text;
    begin
      for t in select c.relname from pg_class c
                join pg_namespace n on n.oid = c.relnamespace
               where n.nspname = 'public' and c.relkind in ('r', 'p')
                 -- historico de migrations e deny-all: o gate testa esse revoke
                 and c.relname not in ('schema_migrations', 'migration_rollbacks')
                 -- gravacao e registro de escuta: a 20261227010000 tira alteracao e exclusao
                 and c.relname not in ('call_recordings', 'gravacao_escutas', 'call_sessions')
                 -- tabelas fechadas por migration (webhook_inbox REVOKE ALL): o
                 -- default privilege entrega DML a authenticated, e devolver o
                 -- grant desfaria o revoke que o gate da etapa 226 confere.
                 and has_table_privilege('authenticated', c.oid, 'SELECT')
      loop
        execute format('grant insert, update, delete on public.%I to authenticated', t);
        execute format('grant select, insert, update, delete on public.%I to service_role', t);
        -- anon so ganha SELECT onde existe policy que filtre: sem policy o grant
        -- abriria a tabela inteira (entrada de webhooks, segredos, fila interna).
        if exists (select 1 from pg_policies p
                    where p.schemaname = 'public' and p.tablename = t
                      and (p.roles::text like '%anon%' or p.roles::text like '%public%'))
        then
          execute format('grant select on public.%I to anon', t);
        end if;
      end loop;
    end $$;
    do $$
    begin
      if exists (select 1 from pg_roles where rolname = 'supabase_realtime_admin') then
        grant usage on schema public to supabase_realtime_admin;
        grant select on all tables in schema public to supabase_realtime_admin;
      end if;
    end $$;

SQL

  SUPER=1 shim vault <<'SQL'
    -- O schema `vault` e a tabela `secrets` sao do supabase_admin e o postgres
    -- (usuario das migrations) so tem SELECT/DELETE neles: DDL e seed so passam
    -- como superusuario, por isso este shim roda por psql_super. Num banco cujo
    -- dono do schema nao e acessivel o bloco final avisa em vez de abortar.
    create table if not exists vault.secrets (
      id uuid primary key default gen_random_uuid(), name text unique, description text,
      secret text, key_id uuid, nonce bytea,
      created_at timestamptz default now(), updated_at timestamptz default now()
    );
    -- A view `decrypted_secrets` e as funcoes ja vem da extensao supabase_vault
    -- (nao podem ser recriadas: a view pertence a extensao e o `create or replace`
    -- recusa mudar a ordem das colunas). O que falta aqui e o acesso do `postgres`,
    -- dono das migrations, e so o dono do schema (superusuario) pode conceder.
    -- A assinatura e a da extensao (4 argumentos, com new_key_id).
    grant select, insert, update, delete on vault.secrets to postgres;
    -- Fallback sem a extensao `supabase_vault` (imagem `postgres:17`): as
    -- migrations so precisam de `create_secret`/`update_secret` e da view
    -- `decrypted_secrets`. Com a extensao instalada nada e recriado.
    do $bloco$
    begin
      if not exists (select 1 from pg_extension where extname = 'supabase_vault') then
        execute $fn$
          create or replace function vault.create_secret(new_secret text, new_name text default null::text,
                                                         new_description text default ''::text,
                                                         new_key_id uuid default null::uuid)
          returns uuid language sql security definer set search_path = '' as $corpo$
            insert into vault.secrets (secret, name, description, key_id)
            values (new_secret, new_name, new_description, new_key_id)
            returning id
          $corpo$;
          create or replace function vault.update_secret(secret_id uuid, new_secret text default null::text,
                                                         new_name text default null::text,
                                                         new_description text default null::text,
                                                         new_key_id uuid default null::uuid)
          returns void language sql security definer set search_path = '' as $corpo$
            update vault.secrets s
               set secret      = coalesce(new_secret, s.secret),
                   name        = coalesce(new_name, s.name),
                   description = coalesce(new_description, s.description),
                   key_id      = new_key_id,
                   updated_at  = now()
             where s.id = secret_id
          $corpo$;
          create or replace view vault.decrypted_secrets as
            select id, name, description, secret as decrypted_secret,
                   coalesce(current_setting('request.jwt.claim.sub', true), '') as created_by,
                   created_at, updated_at
              from vault.secrets;
        $fn$;
      end if;
    end
    $bloco$;
    grant execute on function vault.create_secret(text, text, text, uuid),
                           vault.update_secret(uuid, text, text, text, uuid) to postgres;
    grant select on vault.decrypted_secrets to postgres;

    -- Secrets de cron: em producao existem no Vault; sem eles as migrations que
    -- criam o cron abortam de proposito. Aqui o valor e descartavel.
    do $$
    begin
      if exists (select 1 from information_schema.tables
                  where table_schema = 'vault' and table_name = 'secrets'
                    and table_type = 'BASE TABLE') then
        -- A lista e a mesma que as migrations conferem antes de agendar: um token
        -- novo fora dela faz a migration abortar com "secret ... ausente no Vault".
        -- O valor precisa de 32+ caracteres: public.token_cron_valido() recusa menos.
        -- Semear pela funcao da extensao: a view vault.decrypted_secrets decifra
        -- os campos secret/key_id/nonce, entao um INSERT direto em vault.secrets
        -- guarda texto puro e toda leitura de decrypted_secret aborta com
        -- "invalid symbol \"-\" found while decoding base64". create_secret cifra.
        perform vault.create_secret('token-de-teste-ci-' || v.name || '-0123456789',
                                    v.name, 'teste ci')
          from (values ('coaching_cron_token'),
                       ('dialer_cron_token'),
                       ('cleanup_lock_conflicts_cron_token'),
                       ('cleanup_recordings_cron_token'),
                       ('crm_sync_cron_token'),
                       ('data_lake_cron_token'),
                       ('queue_metrics_cron_token')) as v(name)
         where not exists (select 1 from vault.secrets s where s.name = v.name);
        raise notice 'vault: tokens de cron semeados';
      end if;
    exception when others then
      raise notice 'vault: seed de tokens pulado (%)', sqlerrm;
    end $$;
SQL

  shim realtime <<'SQL'
    do $$
    begin
      if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
        create publication supabase_realtime;
      end if;
    end $$;
    create table if not exists realtime.messages (
      id bigserial primary key, topic text not null, extension text not null,
      payload jsonb, event text, private boolean default false,
      inserted_at timestamptz default now(), updated_at timestamptz default now()
    );
SQL

  # pg_cron real (imagem Supabase) e do supabase_admin: sem USAGE no schema o
  # postgres nao enxerga cron.job nem cron.job_run_details e as migrations falham.
  # O pg_cron nasce no banco `cron.database_name` (padrao `postgres`) e a imagem
  # pode trazê-lo instalado; os grants so sao possiveis a partir de objeto que o
  # usuario da conexao ja enxerga (to_regclass devolve null sem USAGE).
  shim cron_acl <<'SQL'
    do $bloco$
    begin
      grant usage on schema cron to postgres;
      grant all on all tables in schema cron to postgres;
      grant all on all sequences in schema cron to postgres;
      grant usage on schema net to postgres;
      grant all on all tables in schema net to postgres;
      grant all on all sequences in schema net to postgres;
    exception when insufficient_privilege or invalid_schema_name then
      raise notice 'grants de cron/net pulados (%); o shim cron cria as tabelas', sqlerrm;
    end
    $bloco$;
SQL

  # O pg_cron e instalado AQUI, antes de qualquer migration: o install cria o
  # schema `cron` com o dono certo (supabase_admin). Se o harness criasse o schema
  # antes, o install abortaria com `schema "cron" already exists`. Com a extensao
  # instalada o schema/tabelas/funcoes vem pronta e o shim abaixo so emite os
  # grants. `create extension if not exists pg_cron` nas migrations sai por
  # arquivo (ver _remover_create_pg_cron): reemitido, o install revoga grants do
  # schema e aborta com "dependent privileges exist".
  shim cron <<'SQL'
    do $bloco$
    begin
      -- `to_regnamespace` devolve NULL (e ai a extensao e instalada) so quando o
      -- schema nao existe; com `cron` ja criado antes era o `to_regprocedure`
      -- que dizia se a extensao esta instalada de verdade.
      if to_regprocedure('cron.schedule(text,text,text)') is null then
        create extension if not exists pg_cron;
      end if;
    exception when others then
      raise notice 'pg_cron real indisponivel (%); seguindo com o shim', sqlerrm;
    end
    $bloco$;
    -- fallback: sem a extensao (o `raise notice` acima), as tabelas/funcoes
    -- minimas que as migrations usam; cada `create table if not exists` e
    -- inofensivo quando a extensao ja criou o objeto.
    do $bloco$
    begin
      create table if not exists cron.job (
        jobid bigserial primary key, schedule text not null, command text not null,
        nodename text default 'localhost', nodeport integer default 5432,
        database text default 'postgres', username text default 'postgres',
        active boolean default true, jobname text
      );
      -- colunas que o pg_cron real tem e as migrations escrevem: sem elas o
      -- fallback quebra o `insert into cron.job (...)` das migrations de cron
      alter table cron.job add column if not exists jobname text;
      alter table cron.job add column if not exists username text default 'postgres';
      -- funcoes do pg_cron que as migrations chamam: sem extension instalada
      -- (`postgres:17` nao traz) toda migration de cron abortava. O registro em
      -- cron.job e o efeito observavel; aqui nao ha agendador para disparar.
      -- tabela de historico das execucoes: o watchdog e a retencao de logs leem
      -- dela (o fallback nao tem agendador, mas o schema precisa existir)
      create table if not exists cron.job_run_details (
        runid bigserial primary key, jobid bigint references cron.job(jobid) on delete cascade,
        job_pid integer default 0, database text, username text, command text,
        status text, return_message text, start_time timestamptz default now(),
        end_time timestamptz
      );
      create or replace function cron.schedule(job_name text, schedule text, command text)
      returns bigint language sql as $corpo$
        insert into cron.job (jobname, schedule, command, username)
        values (job_name, schedule, command, current_user)
        returning jobid
      $corpo$;
      create or replace function cron.schedule(schedule text, command text)
      returns bigint language sql as $corpo$
        insert into cron.job (jobname, schedule, command, username)
        values (null, schedule, command, current_user)
        returning jobid
      $corpo$;
      -- `returns boolean` como funcao SQL exige SELECT/INSERT/UPDATE/DELETE
      -- RETURNING; sem RETRUNING o bloco inteiro abortava e nenhuma funcao ia
      -- para o banco, derrubando toda migration de cron.
      create or replace function cron.unschedule(job_name text)
      returns boolean language sql as $corpo$
        with apagado as (
          delete from cron.job where jobname = job_name returning 1
        ) select exists (select 1 from apagado)
      $corpo$;
      create or replace function cron.unschedule(job_id bigint)
      returns boolean language sql as $corpo$
        with apagado as (
          delete from cron.job where jobid = job_id returning 1
        ) select exists (select 1 from apagado)
      $corpo$;
      -- Mesma assinatura da extensao: a 20261227020000 pausa rotina com ela.
      create or replace function cron.alter_job(job_id bigint, schedule text default null, command text default null,
        database text default null, username text default null, active boolean default null)
      returns void language sql as $corpo$
        update cron.job j set schedule = coalesce($2, j.schedule), command = coalesce($3, j.command),
               active = coalesce($6, j.active)
         where j.jobid = $1
      $corpo$;
    exception when insufficient_privilege then
      raise notice 'cron.job e da extensao: %', sqlerrm;
    end
    $bloco$;
    grant usage on schema cron to anon, authenticated, service_role;
SQL

  # O schema `net` nasce antes (mesmo motivo do `cron`): o fallback abaixo faz
  # `create table if not exists net.http_request_queue`, e sem schema o bloco
  # abortava e o pg_net ficava ausente no CI.
  shim net_schema <<'SQL'
    create schema if not exists net;
SQL

  shim pg_net <<'SQL'
    -- pg_net e instalado aqui para que a linha `create extension pg_net` das
    -- migrations possa sair do arquivo: reemitida sobre extensao ja instalada ela
    -- aboraria ("schema net is not a member of extension" quando o schema ja
    -- existe de outro dono). O install cria o schema `net` com o dono certo.
    do $bloco$
    begin
      if to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is null then
        create extension if not exists pg_net;
      end if;
    exception when others then
      raise notice 'pg_net indisponivel (%); seguindo com as tabelas minimas', sqlerrm;
    end
    $bloco$;
    -- As tabelas de `net` vem da extensao (`create schema net` + `create table
    -- ... if not exists` no .sql dela). Se a extensao nao instalou (por exemplo,
    -- schema de outro dono), os objetos abaixo cobrem o que as migrations usam,
    -- cada um em bloco proprio para um erro nao derrubar os seguintes.
    do $bloco$
    begin
      create table if not exists net.http_request_queue (
        id bigserial primary key, method text not null, url text not null,
        headers jsonb, body bytea, timeout_milliseconds integer default 5000
      );
    exception when insufficient_privilege or invalid_schema_name then
      raise notice 'net.http_request_queue indisponivel: %', sqlerrm;
    end
    $bloco$;
    do $bloco$
    begin
      create table if not exists net._http_response (
        id bigint, status_code integer, content_type text, headers jsonb, content text,
        timed_out boolean, error_msg text, created timestamptz default now()
      );
    exception when insufficient_privilege or invalid_schema_name then
      raise notice 'net._http_response indisponivel: %', sqlerrm;
    end
    $bloco$;
    do $bloco$
    begin
      create or replace function net.http_post(url text, body jsonb default '{}'::jsonb,
                                               params jsonb default '{}'::jsonb,
                                               headers jsonb default '{}'::jsonb,
                                               timeout_milliseconds integer default 5000)
        returns bigint language sql as $corpo$
          insert into net.http_request_queue (method, url, headers, body, timeout_milliseconds)
          values ('POST', url, headers, convert_to(body::text, 'UTF8'), timeout_milliseconds)
          returning id $corpo$;
    exception when insufficient_privilege or invalid_schema_name then
      raise notice 'net.http_post indisponivel: %', sqlerrm;
    end
    $bloco$;
SQL
}

: > "$RELATORIO"
echo "== apply-migrations (etapa 134) ==" | tee -a "$RELATORIO"
echo "migrations: $DIR_MIGRATIONS"       | tee -a "$RELATORIO"

bootstrap
echo "-- bootstrap aplicado (extensoes, roles, schemas, auth, storage, vault, realtime, cron, pg_net)" | tee -a "$RELATORIO"

# Diagnostico: para depois do bootstrap (SO_BOOTSTRAP=1) para inspecionar o
# ambiente que as migrations encontram, sem a fila inteira.
if [[ "${SO_BOOTSTRAP:-0}" == "1" ]]; then
  echo "-- somente bootstrap (SO_BOOTSTRAP=1)" | tee -a "$RELATORIO"
  echo "migrations: $DIR_MIGRATIONS | aplicadas: 0 | falharam: 0" | tee -a "$RELATORIO"
  exit 0
fi

total=0
ok=0
registradas=""
falhas=()

# A extensao pg_net da imagem cria o proprio schema `net`: `create extension`
# aborta ("schema net is not a member of extension") sempre que o schema ja existe
# de outro dono — inclusive num reapply, quando quem criou foi ela mesma ou uma
# migration anterior. Em producao o reapply termina silencioso; aqui as migrations
# que fazem `create extension pg_net` rodam sem essa linha, porque a extensao ja
# foi instalada no bootstrap.
_remover_create_pg_net() {
  local arquivo="$1"
  grep -viE '^[[:space:]]*create[[:space:]]+extension[[:space:]]+(if[[:space:]]+not[[:space:]]+exists[[:space:]]+)?"?pg_net"?.*;' "$arquivo" > "$arquivo.pgnet"
  mv "$arquivo.pgnet" "$arquivo"
}

# `create extension` reemitido sobre extensao ja instalada roda o after-create.sql
# da imagem, que revoga/regranta grants do schema e aborta com "dependent
# privileges exist" (o grant direto que o proprio hook deixou no objeto impede o
# revoke — vale para pg_cron e pg_stat_statements). As extensoes que o projeto usa
# sao instaladas no bootstrap, entao TODA linha `create extension` sai do arquivo
# da migration: o objeto ja existe e o resto do arquivo e quem importa.
_remover_create_pg_cron() {
  local arquivo="$1"
  grep -viE '^[[:space:]]*create[[:space:]]+extension[[:space:]]+.*;' "$arquivo" > "$arquivo.pgcron"
  mv "$arquivo.pgcron" "$arquivo"
}

while IFS= read -r f; do
  total=$((total+1))
  _arquivo="$f"
  if grep -qiE '^[[:space:]]*create[[:space:]]+extension[[:space:]]' "$f" 2>/dev/null; then
    _arquivo="$_shim_dir/$(basename "${f%.sql}").ext.sql"
    cp "$f" "$_arquivo"
    _remover_create_pg_net "$_arquivo"
    _remover_create_pg_cron "$_arquivo"
  fi
  if saida=$("${PSQL[@]}" "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "$_arquivo" 2>&1); then
    ok=$((ok+1))
    _nome=$(basename "$f")
    registradas+="${registradas:+,}('${_nome%%_*}','${_nome}')"
  else
    # Sem filtro `error|erro`: "ERROR:  column X does not exist" traz o nome da
    # coluna so no DETAIL ("Failing row contains ..."), e filtrar por error/erro
    # devolvia vazio, mascarando a causa para "falha sem mensagem".
    motivo=$(echo "$saida" | grep -iE '^(psql:.*)?(ERROR|ERRO):' | head -1 | sed -E 's/.*(ERROR|ERRO): *//')
    if [[ -z "$motivo" ]]; then
      motivo=$(echo "$saida" | grep -i 'detail' | head -1 | sed -E 's/^[[:space:]]*//')
    fi
    falhas+=("$(basename "$f")|${motivo:-falha sem mensagem}")
    echo "FALHOU $(basename "$f"): ${motivo:-falha sem mensagem}" | tee -a "$RELATORIO"
    if [[ "$PARAR_EM" == "1" ]]; then break; fi
  fi
done < <(ls -1 "$DIR_MIGRATIONS"/*.sql | sort)

# Livro de migrations, como o migrations.yml faz na producao. Sem ele, teste que so vale depois de certa
# migration se pulava aqui e so rodava de verdade contra a producao.
if [[ -n "$registradas" ]] && ! saida=$("${PSQL[@]}" "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -c "
      do \$livro\$ begin
        if to_regclass('public.schema_migrations') is not null then
          insert into public.schema_migrations (version, name) values $registradas on conflict do nothing;
        end if;
      end \$livro\$;" 2>&1); then
  echo "AVISO livro de migrations: $(echo "$saida" | grep -iE 'erro|error' | head -1)" >&2
fi

# O arquivo fica fora do diretorio temporario: o banco de ensaio
# (copia-de-ensaio/banco-de-ensaio.sh) reaproveita este mesmo seed para deixar o
# esquema parecido com o de producao, e o trap acima apaga $_shim_dir ao sair.
mkdir -p supabase/seed
cp "$_shim_dir/fixture_dados_1.sql" supabase/seed/bootstrap-fixture.sql

# Segunda passada da fixture: user_profiles/accounts/user_roles so existem depois
# de boa parte da fila (ver comentario em fixture_dados_1). Sem isto os testes de
# RLS rodam num banco sem admin e falham com "sem admin".
cat "$_shim_dir/fixture_dados_1.sql" | shim fixture_dados_2

# Grants de cliente (authenticated/anon/realtime) tambem so fazem sentido depois
# da fila inteira: no bootstrap as tabelas de public ainda nao existem.
if ! saida=$(psql_f "$_shim_dir/grants_post.sql" 2>&1); then
  echo "AVISO grants_post: $(echo "$saida" | grep -iE 'erro|error' | head -1)" >&2
fi

tabelas=$(psql_q -c "select count(*) from pg_tables where schemaname = 'public';" 2>/dev/null || echo "?")

echo | tee -a "$RELATORIO"
echo "== RESUMO ==" | tee -a "$RELATORIO"
echo "migrations: $total | aplicadas: $ok | falharam: ${#falhas[@]}" | tee -a "$RELATORIO"
echo "tabelas em public: $tabelas" | tee -a "$RELATORIO"
if [[ ${#falhas[@]} -gt 0 ]]; then
  echo "-- falhas (arquivo|motivo):" | tee -a "$RELATORIO"
  printf '%s\n' "${falhas[@]}" | tee -a "$RELATORIO"
fi
echo "relatorio: $RELATORIO"

if [[ "${1:-}" == "--listar-falhas" ]]; then
  printf '%s\n' "${falhas[@]:-}"
  exit 0
fi
[[ ${#falhas[@]} -eq 0 ]]
