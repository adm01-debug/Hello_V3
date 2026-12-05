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
  shim extensoes <<'SQL'
    create extension if not exists pgcrypto;
    create extension if not exists "uuid-ossp";
    create extension if not exists pg_trgm;
    create extension if not exists btree_gin;
    create extension if not exists unaccent;
    create extension if not exists citext;
    create extension if not exists pg_stat_statements;
    create extension if not exists pg_cron schema cron;
    create extension if not exists pg_net;
    create extension if not exists vector;
SQL

  shim roles <<'SQL'
    do $$
    declare r text;
    begin
      foreach r in array array['anon','authenticated','service_role','authenticator',
                               'supabase_admin','supabase_auth_admin','supabase_storage_admin',
                               'pgbouncer','postgres_read_only'] loop
        if not exists (select 1 from pg_roles where rolname = r) then
          execute format('create role %I nologin', r);
        end if;
      end loop;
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

  # Etapa 053: a imagem oficial ja traz auth.users, entao o shim acima nao a
  # recria e a coluna calculada `confirmed_at` (que o Supabase real tem) fica
  # faltando -- a sonda da etapa 171 lia e falhava por ambiente, nao por
  # regressao. A coluna e generated: no Supabase real e leitura pura.
  shim auth_users_confirmed <<'SQL'
    do $$
    begin
      -- so age na tabela do shim; na imagem oficial auth.users e VIEW sobre
      -- auth.users_ (dona supabase_auth_admin) e nao se altera.
      if to_regclass('auth.users') is not null
         and (select relkind from pg_class
               where oid = 'auth.users'::regclass) = 'r'
         and not exists (select 1 from information_schema.columns
                          where table_schema = 'auth' and table_name = 'users'
                            and column_name = 'confirmed_at') then
        alter table auth.users
          add column confirmed_at timestamptz
          generated always as (coalesce(email_confirmed_at, phone_confirmed_at)) stored;
      end if;
    end $$;
SQL

  shim auth_funcoes <<'SQL'
    -- Espelha o auth.uid() do Supabase: le request.jwt.claim.sub e cai para o
    -- campo sub de request.jwt.claims, que e o que as sondas de concorrencia
    -- (dblink) definem. Sem esse fallback, toda funcao que exige sessao
    -- (claim_next_dialer_contact) devolve vazio em banco recem-criado.
    --
    -- Etapa 053: a imagem oficial ja traz auth.uid(). O CREATE OR REPLACE
    -- abaixo e idempotente sobre a mesma assinatura; se em alguma versao da
    -- imagem a assinatura divergir, ele criaria sobrecarga e qualquer default
    -- com auth.uid() passaria a falhar por ambiguidade (foi o que derrubou
    -- crm_sync_queue.requested_by DEFAULT auth.uid()). Por isso o bloco confere
    -- antes e avisa em vez de silenciosamente duplicar a funcao.
    do $$
    begin
      if (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'auth' and p.proname = 'uid') > 1 then
        raise warning 'auth.uid() sobrecarregada: % versoes', (
          select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'auth' and p.proname = 'uid');
      end if;
    end $$;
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
  shim storage_pre <<'SQL'
    set role postgres;
    do $$
    declare faltam text;
    begin
      select string_agg(c, ', ') into faltam
        from unnest(array['public','file_size_limit','allowed_mime_types']) c
       where not exists (select 1 from information_schema.columns
                          where table_schema = 'storage' and table_name = 'buckets'
                            and column_name = c);
      if faltam is not null then
        -- Na imagem oficial as tabelas sao do supabase_storage_admin: so o dono
        -- (ou um SET ROLE nele) pode dropar.
        set local role supabase_storage_admin;
        drop table if exists storage.objects;
        drop table if exists storage.prefixes;
        drop table if exists storage.buckets;
        reset role;
        raise notice 'storage.buckets recriada (colunas ausentes: %)', faltam;
      end if;
    end $$;
    reset role;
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
    -- Na imagem oficial as tabelas ja vem do supabase_storage_admin, e o
    -- create if not exists nao muda o dono: os grants ficam com ele. Sem esta
    -- linha o teste de upload (etapa 145) morria em "permission denied for
    -- table objects" no descartavel, mesmo com as policies corretas.
    do $$
    begin
      if to_regclass('storage.objects') is not null then
        execute 'grant all on all tables in schema storage to anon, authenticated, service_role';
        execute 'grant all on storage.objects to anon, authenticated, service_role';
        execute 'grant all on storage.buckets to anon, authenticated, service_role';
      end if;
    end $$;
    grant usage on schema storage to anon, authenticated, service_role;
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
        -- edge_functions_base_url fica só com o seed (seed-rls-fixtures.sh): aqui
        -- o valor nao e base64, e vault.decrypted_secrets da imagem oficial
        -- tenta decodificar e quebra `edge_function_url()`.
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

aplicar_arquivo() {
  local f="$1"
  { cat "$f"; printf '\n'; registrar_migration_sql "$(basename "$f")"; } \
    | "${PSQL[@]}" "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f - 2>&1
}

# Etapa 053: cada arquivo aplicado e anotado no ledger na mesma transacao que o
# aplicou. Sem isso o banco de teste nasce com o esquema de producao mas com o
# historico vazio, e o runner de RLS (scripts/ci/run-rls-tests.sh) reaplicaria
# migrations ja feitas — ou, pior, nao saberia distinguir falha de ambiente de
# falha de teste. Mesmo formato que producao grava: versao (14 digitos) + nome
# do arquivo + checksum, via public.apply_migration quando ela existe.
registrar_migration_sql() {
  local arquivo="$1"
  local versao="${arquivo%%_*}"
  local checksum
  checksum=$(sha256sum "$DIR_MIGRATIONS/$arquivo" | cut -d' ' -f1)
  cat <<SQL
do \$\$
begin
  if to_regprocedure('public.apply_migration(character varying, character varying, character varying)') is not null then
    perform public.apply_migration('${versao}'::varchar, '${arquivo}'::varchar, '${checksum}'::varchar);
  elsif to_regclass('public.schema_migrations') is not null then
    insert into public.schema_migrations (version, name, checksum)
    values ('${versao}', '${arquivo}', '${checksum}')
    on conflict do nothing;
  end if;
end \$\$;
SQL
}

export -f aplicar_arquivo registrar_migration_sql
export DIR_MIGRATIONS DATABASE_URL

bootstrap
echo "-- bootstrap aplicado (extensoes, roles, schemas, auth, storage, vault, realtime, cron, pg_net)" | tee -a "$RELATORIO"

total=0
ok=0
falhas=()

while IFS= read -r f; do
  total=$((total+1))
  if saida=$(aplicar_arquivo "$f"); then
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
