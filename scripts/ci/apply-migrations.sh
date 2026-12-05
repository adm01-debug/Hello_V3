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

# A imagem oficial supabase/postgres tem supabase_admin como superusuario; o
# postgres comum nao pode criar objetos em auth/storage/vault/cron. Se a URL nao
# diz o usuario, tenta postgres e cai para supabase_admin.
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

_shim_dir=$(mktemp -d)
trap 'rm -rf "$_shim_dir"' EXIT

# Escreve o shim e aplica. "objeto ja existe" e esperado e silencioso; qualquer
# outro erro vira AVISO no relatorio, senao o bootstrap falha calado.
shim() {
  local nome="$1"; shift
  local arquivo="$_shim_dir/$nome.sql"
  cat > "$arquivo"
  local saida
  if ! saida=$(psql_f "$arquivo" 2>&1); then
    if echo "$saida" | grep -qiE 'already exists|duplicate|ja existe'; then
      :
    else
      echo "AVISO bootstrap/$nome: $(echo "$saida" | grep -iE 'erro|error' | head -1)" >&2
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
      foreach r in array array['anon','authenticated','service_role','authenticator',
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
  shim extensoes <<'SQL'
    create extension if not exists pgcrypto schema extensions;
    create extension if not exists "uuid-ossp" schema extensions;
    create extension if not exists pg_trgm schema extensions;
    create extension if not exists btree_gin;
    create extension if not exists unaccent;
    create extension if not exists citext;
    create extension if not exists pg_stat_statements schema extensions;
    create extension if not exists pg_cron schema cron;
    create extension if not exists vector;
SQL
  # pg_net: nesta imagem o `pg_net--0.19.5.sql` ja traz `create schema net`, logo
  # `create extension pg_net schema net` aborta com "schema net is not a member of
  # extension". Instala-se sem a clausula de schema.
  shim pg_net_ext <<'SQL'
    create extension if not exists pg_net;
SQL

  shim auth_users <<'SQL'
    create table if not exists auth.users (
      instance_id uuid, id uuid primary key default gen_random_uuid(),
      aud varchar(255), role varchar(255), email varchar(255), encrypted_password varchar(255),
      email_confirmed_at timestamptz, invited_at timestamptz, confirmation_token varchar(255),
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
    declare faltam text;
    begin
      select string_agg(c, ', ') into faltam
        from unnest(array['public','file_size_limit','allowed_mime_types']) c
       where not exists (select 1 from information_schema.columns
                          where table_schema = 'storage' and table_name = 'buckets'
                            and column_name = c);
      if faltam is not null then
        execute 'drop table if exists storage.objects';
        execute 'drop table if exists storage.prefixes';
        execute 'drop table if exists storage.buckets';
        raise notice 'storage.buckets recriada (colunas ausentes: %)', faltam;
      end if;
    end $$;
SQL

  shim storage <<'SQL'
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

    -- No Supabase este helper vem da API de Storage; aqui o Storage nao existe
    -- e as policies de bucket dependem dele.
    create or replace function storage.foldername(p_name text) returns text[]
      language sql immutable as $fn$
        select (string_to_array(p_name, '/'))[1:array_length(string_to_array(p_name, '/'), 1) - 1]
      $fn$;
    grant execute on function storage.foldername(text) to anon, authenticated, service_role;
SQL

  shim vault <<'SQL'
    create table if not exists vault.secrets (
      id uuid primary key default gen_random_uuid(), name text unique, description text,
      secret text, key_id uuid, nonce bytea,
      created_at timestamptz default now(), updated_at timestamptz default now()
    );
    -- Secrets de cron: em producao existem no Vault; sem eles as migrations que
    -- criam o cron abortam de proposito. Aqui o valor e descartavel.
    do $$
    begin
      if exists (select 1 from information_schema.tables
                  where table_schema = 'vault' and table_name = 'secrets'
                    and table_type = 'BASE TABLE') then
        alter table vault.secrets disable row level security;
        -- a tabela da extensao vault nao tem unique em name (o ON CONFLICT
        -- abortava o shim inteiro e os tokens nunca eram semeados)
        insert into vault.secrets (name, description, secret)
        select v.name, 'teste ci', 'token-de-teste-ci'
          from (values ('coaching_cron_token'),
                       ('dialer_cron_token')) as v(name)
         where not exists (select 1 from vault.secrets s where s.name = v.name);
        alter table vault.secrets enable row level security;
        raise notice 'vault: tokens de cron semeados';
      end if;
    end $$;
    create or replace view vault.decrypted_secrets as
      select id, name, description, secret as decrypted_secret, created_at, updated_at
        from vault.secrets;
    create or replace function vault.create_secret(new_secret text, new_name text default null,
                                                   new_description text default null)
      returns uuid language sql as $$
        insert into vault.secrets (secret, name, description)
        values (new_secret, new_name, new_description) returning id $$;
    create or replace function vault.update_secret(secret_id uuid, new_secret text default null,
                                                   new_name text default null,
                                                   new_description text default null)
      returns void language sql as $$
        update vault.secrets set
          secret = coalesce(new_secret, secret), name = coalesce(new_name, name),
          description = coalesce(new_description, description), updated_at = now()
         where id = secret_id $$;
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
  shim fixture_dados <<'SQL'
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

    insert into public.user_profiles (id, email)
    select u.id, u.email from auth.users u
    where u.email is not null
      and not exists (select 1 from public.user_profiles up where up.id = u.id);

    -- current_stage tem CHECK de dominios (adoption/at_risk/expansion/growth);
    -- qualquer outro valor aborta a fixture inteira.
    insert into public.accounts (name, current_stage)
    select 'fixture conta', 'growth'
    where not exists (select 1 from public.accounts);

    -- Os testes de RLS que simulam admin leem public.user_roles da fixture.
    insert into public.user_roles (user_id, role, is_active)
    select u.id, 'admin', true
    from auth.users u
    where u.email = 'fixture-admin@local.invalid'
      and not exists (
        select 1 from public.user_roles r
        where r.user_id = u.id and r.role = 'admin' and coalesce(r.is_active, true));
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
  shim cron_acl <<'SQL'
    create schema if not exists net;
    do $$
    begin
      if exists (select 1 from pg_extension where extname = 'pg_cron') then
        grant usage on schema cron to postgres;
        grant all on all tables in schema cron to postgres;
        grant all on all sequences in schema cron to postgres;
      end if;
      if exists (select 1 from pg_extension where extname = 'pg_net') then
        grant usage on schema net to postgres;
        grant all on all tables in schema net to postgres;
        grant all on all sequences in schema net to postgres;
      end if;
    end $$;
    alter default privileges in schema cron grant all on tables to postgres;
    alter default privileges in schema net grant all on tables to postgres;
SQL

  shim cron <<'SQL'
    create table if not exists cron.job (
      jobid bigserial primary key, schedule text not null, command text not null,
      nodename text default 'localhost', nodeport integer default 5432,
      database text default 'postgres', username text default 'postgres',
      active boolean default true, jobname text
    );
    create table if not exists cron.job_run_details (
      jobid bigint references cron.job(jobid), runid bigserial primary key, job_pid integer,
      database text, username text, command text, status text, return_message text,
      start_time timestamptz, end_time timestamptz
    );
    create or replace function cron.schedule(p_nome text, p_cron text, p_cmd text)
      returns bigint language sql as $$
        insert into cron.job(jobname, schedule, command) values (p_nome, p_cron, p_cmd) returning jobid $$;
    create or replace function cron.schedule(p_cron text, p_cmd text)
      returns bigint language sql as $$
        insert into cron.job(schedule, command) values (p_cron, p_cmd) returning jobid $$;
    create or replace function cron.unschedule(p_nome text)
      returns boolean language plpgsql as $$
        begin delete from cron.job where jobname = p_nome; return true; end $$;
    create or replace function cron.unschedule(p_id bigint)
      returns boolean language plpgsql as $$
        begin delete from cron.job where jobid = p_id; return true; end $$;
    create or replace function cron.unschedule(p_nome text, p_cron text) returns boolean
      language plpgsql as $$ begin delete from cron.job where jobname = p_nome; return true; end $$;
    grant usage on schema cron to anon, authenticated, service_role;
SQL

  shim pg_net <<'SQL'
    create schema if not exists net;
    create table if not exists net.http_request_queue (
      id bigserial primary key, method text not null, url text not null,
      headers jsonb, body bytea, timeout_milliseconds integer default 5000
    );
    create table if not exists net._http_response (
      id bigint, status_code integer, content_type text, headers jsonb, content text,
      timed_out boolean, error_msg text, created timestamptz default now()
    );
    create or replace function net.http_post(url text, body jsonb default '{}'::jsonb,
                                             params jsonb default '{}'::jsonb,
                                             headers jsonb default '{}'::jsonb,
                                             timeout_milliseconds integer default 5000)
      returns bigint language sql as $$
        insert into net.http_request_queue (method, url, headers, body, timeout_milliseconds)
        values ('POST', url, headers, convert_to(body::text, 'UTF8'), timeout_milliseconds)
        returning id $$;
SQL
}

: > "$RELATORIO"
echo "== apply-migrations (etapa 134) ==" | tee -a "$RELATORIO"
echo "migrations: $DIR_MIGRATIONS"       | tee -a "$RELATORIO"

bootstrap
echo "-- bootstrap aplicado (extensoes, roles, schemas, auth, storage, vault, realtime, cron, pg_net)" | tee -a "$RELATORIO"

total=0
ok=0
falhas=()

while IFS= read -r f; do
  total=$((total+1))
  if saida=$("${PSQL[@]}" "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "$f" 2>&1); then
    ok=$((ok+1))
  else
    motivo=$(echo "$saida" | grep -iE 'error|erro' | head -1 | sed -E 's/.*(ERROR|ERRO): *//')
    falhas+=("$(basename "$f")|${motivo:-falha sem mensagem}")
    echo "FALHOU $(basename "$f"): ${motivo:-falha sem mensagem}" | tee -a "$RELATORIO"
    if [[ "$PARAR_EM" == "1" ]]; then break; fi
  fi
done < <(ls -1 "$DIR_MIGRATIONS"/*.sql | sort)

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
