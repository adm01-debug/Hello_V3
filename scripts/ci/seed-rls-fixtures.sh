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
                and column_name = 'confirmed_at') then
    execute 'update auth.users set confirmed_at = $1 where id in ($2, $3) and confirmed_at is null'
      using v_email_conf,
            '00000000-0000-4000-8000-0000000000a1'::uuid,
            '00000000-0000-4000-8000-0000000000b2'::uuid;
  elsif exists (select 1 from information_schema.columns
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
insert into storage.buckets (id, name, public)
select v.id, v.id, false
  from (values ('queue-audio'), ('data-lake-exports'), ('virtual-fax-docs')) as v(id)
 where not exists (select 1 from storage.buckets b where b.id = v.id);
SQL

echo "seed de RLS aplicado (2 usuarios + 1 contato + call_session + conversa + mensagem + buckets)"
