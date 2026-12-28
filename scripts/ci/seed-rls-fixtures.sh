#!/usr/bin/env bash
# Etapa 053 - dados de base para a suite de RLS rodar no banco descartavel.
#
# Dos 52 testes de RLS, 15 precisam de linhas em auth.users (identidade para
# simular sessao) e de um contato. Contra producao essas linhas sempre existem;
# num banco recem-criado nao existe nenhuma, e o teste falhava por falta de
# ambiente -- que nao e regressao. Este seed cria o MINIMO: dois usuarios A/B
# (o segundo e o que prova isolamento) e um contato. Tudo idempotente.
#
# Uso: DATABASE_URL=postgres://... scripts/ci/seed-rls-fixtures.sh
set -euo pipefail

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "ERRO: defina DATABASE_URL" >&2
  exit 2
fi

export PGCLIENTENCODING=UTF8 LC_MESSAGES=C LANG=C

# A base real das edge functions so existe no Vault de producao. Sem ela,
# public.edge_function_url() levanta excecao e o gate de credenciais
# (cron_credentials_rls_test) nao consegue provar que o host vem do Vault.
BASE_URL="${EDGE_FUNCTIONS_BASE_URL:-https://projeto-de-teste.supabase.co/functions/v1}"
psql -w "$DATABASE_URL" -v ON_ERROR_STOP=1 -q \
  -v base="$BASE_URL" <<'SQL'
-- Base das edge functions usada por public.edge_function_url(slug) em todo job
-- do cron. Idempotente: so grava quando ainda nao existe.
-- `:'base'` nao e substituido dentro de `do $$`, por isso o insert vem antes.
select vault.create_secret(:'base', 'edge_functions_base_url',
                           'Base das edge functions (seed de CI)')
 where exists (select 1 from information_schema.tables
                where table_schema = 'vault' and table_name = 'secrets')
   and not exists (select 1 from vault.secrets where name = 'edge_functions_base_url');
-- Fim do bloco que usa :base: as variaveis psql sao substituidas em todo o
-- arquivo, e o resto do seed nao deve ser tocado por elas.
SQL

psql -w "$DATABASE_URL" -v ON_ERROR_STOP=1 -q <<'SQL'
-- Ids fixos: o seed roda duas vezes sem duplicar e os testes acham os mesmos A/B.
-- A imagem oficial expoe auth.users como VIEW sobre auth.users_ (colunas
-- antigas: confirmed_at, sem email_confirmed_at). O shim do script de
-- migrations cria a tabela. Os dois formatos aceitam id/email/aud/role; a
-- confirmacao so existe no formato antigo.
do $$
declare
  v_email_conf timestamptz := now();
begin
  insert into auth.users (id, email, aud, role)
  values ('00000000-0000-4000-8000-0000000000a1', 'cliente-a@teste.local', 'authenticated', 'authenticated'),
         ('00000000-0000-4000-8000-0000000000b2', 'cliente-b@teste.local', 'authenticated', 'authenticated')
  on conflict (id) do nothing;

  if exists (select 1 from information_schema.columns
              where table_schema = 'auth' and table_name = 'users'
                and column_name = 'confirmed_at'
                and is_generated <> 'ALWAYS') then
    execute 'update auth.users set confirmed_at = $1 where id in ($2, $3) and confirmed_at is null'
      using v_email_conf,
            '00000000-0000-4000-8000-0000000000a1'::uuid,
            '00000000-0000-4000-8000-0000000000b2'::uuid;
  end if;
  -- confirmed_at gerada (shim do banco descartavel, derivada de
  -- email_confirmed_at): nao aceita valor, a confirmacao vai na coluna real.
  if exists (select 1 from information_schema.columns
              where table_schema = 'auth' and table_name = 'users'
                and column_name = 'email_confirmed_at') then
    execute 'update auth.users set email_confirmed_at = $1 where id in ($2, $3) and email_confirmed_at is null'
      using v_email_conf,
            '00000000-0000-4000-8000-0000000000a1'::uuid,
            '00000000-0000-4000-8000-0000000000b2'::uuid;
  end if;
end $$;

-- user_profiles e o espelho obrigatorio de auth.users (FK com cascade): sem a
-- linha aqui, os testes que leem nome/e-mail do perfil recebem NULL.
insert into public.user_profiles (id, full_name, email)
select u.id, split_part(u.email, '@', 1), u.email
  from auth.users u
 where u.id in ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000b2')
on conflict (id) do nothing;

-- Papel admin ativo para o usuario A: os testes de escrita administrativa
-- (geo, client_errors, crm_sync_queue) procuram uma linha aqui para simular o
-- supervisor. Sem ela o teste era pulado no descartavel e so rodava em producao.
insert into public.user_roles (user_id, role, is_active)
select u.id, 'admin', true
  from auth.users u
 where u.id = '00000000-0000-4000-8000-0000000000a1'
   and not exists (select 1 from public.user_roles r
                    where r.user_id = u.id and r.role = 'admin')
on conflict do nothing;

insert into public.contacts (id, name, email, phone)
values ('00000000-0000-4000-8000-0000000000c3', 'Contato do teste de RLS',
        'contato@teste.local', '+5511900000000')
on conflict (id) do nothing;

-- Uma sessao de atendimento do usuario A: role_helpers_stable_rls_test.sql
-- confere que o admin autenticado continua LENDO call_sessions. Sem nenhuma
-- linha, a leitura da 0 e o teste nao distingue "policy quebrou" de "tabela
-- vazia" — falso negativo no banco descartavel.
insert into public.call_sessions (id, agent_name, started_at, status)
values ('00000000-0000-4000-8000-0000000000d4', 'agente-do-teste', now(), 'completed')
on conflict (id) do nothing;

-- Uma conversa e uma mensagem: unique_conversation_message_id_rls_test.sql
-- prova a idempotencia (23P01/23505 na reentrega do mesmo message_id) sobre a
-- primeira conversa da tabela. Sem linha, o teste era pulado com FALHA 3.
insert into public.conversations (id, channel, status, subject)
values ('00000000-0000-4000-8000-0000000000e5', 'whatsapp', 'open', 'conversa do teste de RLS')
on conflict (id) do nothing;

insert into public.conversation_messages (conversation_id, content, content_type, direction, sender_type, metadata)
select '00000000-0000-4000-8000-0000000000e5', 'mensagem inicial', 'text', 'inbound', 'contact',
       jsonb_build_object('message_id', 'seed-inicial')
 where not exists (select 1 from public.conversation_messages
                    where conversation_id = '00000000-0000-4000-8000-0000000000e5');
-- Buckets que existem em producao e que nenhuma migration cria (storage da
-- imagem oficial ja vem populado com eles). Sem o bucket, objetos em
-- queue-audio/data-lake-exports/virtual-fax-docs violam a FK do storage.
-- Grants de tabela para os papeis do Supabase. Na produção eles vêm dos
-- "default privileges" do projeto (toda tabela criada em public nasce com
-- SELECT/INSERT/UPDATE/DELETE para anon, authenticated e service_role); no
-- Postgres puro nada disso existe, e sem eles a suíte reprovava por
-- `permission denied for table ...` em qualquer tabela, escondendo o que ela
-- de fato testa (policies e RLS). As policies continuam sendo a única barreira
-- para anon/authenticated — o GRANT só libera o acesso às tabelas, como em prod.
-- Só `service_role` recebe o GRANT geral. `anon` e `authenticated` NÃO: várias
-- etapas endurecem acesso por privilégio (`revoke ... from anon`), e um GRANT
-- global aqui desfaria esse hardening e faria a suíte reprovar gates que
-- passam em produção. As tabelas que os testes de anon/authenticated de fato
-- precisam ler são liberadas uma a uma logo abaixo.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;
-- Em produção o projeto tambem nasce com `ALTER DEFAULT PRIVILEGES` para
-- anon/authenticated. Num banco puro esses privilegios nao existem e o hardening
-- por `revoke` fica "vazio"; para a suíte provar as revogacoes das etapas de
-- anon (226, rate_limit_logs), repito o que o projeto faz em producao e deixo
-- as migrations revogarem de novo. `schema_migrations` (criada pelo runner,
-- sem migration para revogar) fica de fora.
alter default privileges in schema public
  grant select, insert, update, delete on tables to anon, authenticated;
do $$
begin
  if to_regclass('public.schema_migrations') is not null then
    execute 'revoke all on public.schema_migrations from anon, authenticated';
    execute 'grant select on public.schema_migrations to service_role';
  end if;
  if to_regclass('public.migration_rollbacks') is not null then
    execute 'grant select on public.migration_rollbacks to service_role';
  end if;
end $$;
-- Libera, só para os papeis da API, as tabelas em que a suíte precisa provar a
-- barreira das policies (não do GRANT). As que as etapas fecharam por
-- privilégio ficam de fora de propósito.
-- `call_sessions` recebe tudo menos a exclusão, que a 20261227010000 tira.
do $$
declare t text;
begin
  foreach t in array array[
    'call_queues', 'call_queue_members', 'conversations', 'conversation_messages',
    'contacts', 'deals', 'user_profiles', 'user_roles', 'crm_sync_queue', 'dnc_list',
    'geo_settings', 'geo_restrictions', 'notifications', 'hold_events',
    'learning_completions', 'call_quality_metrics', 'meeting_summaries',
    'agent_devices', 'redaction_log', 'webhook_secrets',
    'voip_quality_alerts', 'voip_recommendation_actions', 'contact_interactions', 'agents',
    'audit_logs'
  ] loop
    if to_regclass('public.' || t) is not null then
      execute format('grant select, insert, update, delete on public.%I to anon, authenticated', t);
    end if;
  end loop;
  grant select, insert, update on public.call_sessions to anon, authenticated;
  -- `rate_limit_logs` fica só com `authenticated`: a etapa 029 revoga o
  -- UPDATE/DELETE do anon e a suíte prova isso (rate_limit_logs_write_policies). DELETE ninguém tem desde a
  -- 20261227090000: o contador não se apaga.
  if to_regclass('public.rate_limit_logs') is not null then
    execute 'grant select, insert, update on public.rate_limit_logs to authenticated';
  end if;
end $$;
alter default privileges in schema public
  grant all on sequences to service_role;
alter default privileges in schema extensions
  grant execute on functions to anon, authenticated, service_role;
-- Na produção o schema de extensões é de uso dos papeis da API (gen_random_uuid,
-- dblink, citext e trigram das policies); no Postgres puro ele nasce fechado.
grant usage on schema extensions to anon, authenticated, service_role;

-- `gen_random_uuid` de `pg_catalog` (imagem oficial / producao) responde ao
-- anon; no Postgres puro ela e no-op que levanta "permission denied", e o
-- search_path da sessao nao tem `extensions` na frente dela. Reencaminhar para
-- a versao real de pgcrypto (que tem `with schema extensions`) reproduz o
-- comportamento de producao sem mudar a extensao.
do $$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'pg_catalog' and p.proname = 'gen_random_uuid'
                and p.prosrc = '')
     and exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                  where n.nspname = 'extensions' and p.proname = 'gen_random_uuid') then
    execute $f$create or replace function pg_catalog.gen_random_uuid()
      returns uuid language sql volatile as 'select extensions.gen_random_uuid()'$f$;
  end if;
end $$;

insert into storage.buckets (id, name, public)
select v.id, v.id, false
  from (values ('queue-audio'), ('data-lake-exports'), ('virtual-fax-docs')) as v(id)
 where not exists (select 1 from storage.buckets b where b.id = v.id);
SQL

echo "seed de RLS aplicado (2 usuarios + 1 contato + call_session + conversa + mensagem + buckets)"
