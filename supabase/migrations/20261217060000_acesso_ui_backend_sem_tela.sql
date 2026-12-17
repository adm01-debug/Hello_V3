-- Corrige o drift de schema do ledger de migrations e fecha a introspeccao de
-- indice atras de guarda de admin.
--
-- Contexto: levantamento de 2026-12-17 procurando backend sem tela. Tres objetos
-- apareceram como "sem UI" por terem grant so para service_role
-- (docs/contexto/supabase/grants.md, coleta de 2026-12-17): schema_migrations,
-- migration_rollbacks e webhook_inbox. NAO sao lacuna de tela: o repositorio tem
-- decisao registrada e testada de mante-los fechados --
-- supabase/tests/internal_tables_rls_test.sql (achado A-217, deny-all) e
-- supabase/tests/etapa_226_webhook_inbox_rls_test.sql (etapa 226, nem anon nem
-- authenticated leem). Esta migration respeita as duas e nao abre nenhuma delas.
--
-- O que sobra de defeito real, medido num Postgres descartavel construido do zero
-- com scripts/ci/apply-migrations.sh (374/374 migrations antes desta entrega):
--
--   1. public.migration_status aponta para extensions.schema_migrations em banco
--      construido do repositorio, e para public.schema_migrations em producao.
--      Causa: 20250101000000_versioning.sql:7 cria a tabela sem qualificar o
--      schema, entao ela nasce onde o search_path de quem aplica apontar.
--   2. public.check_idle_indexes e SECURITY DEFINER sem checar papel nenhum:
--      qualquer usuario logado lista indice, tabela e tamanho pela API, mesmo sem
--      acesso a /admin/database-health (a rota e admin-only, o endpoint nao era).

begin;

-- ---------------------------------------------------------------------------
-- 1. Ledger de migrations: uma tabela so, em public, com o mesmo deny-all
-- ---------------------------------------------------------------------------
-- A tabela e escrita pelo workflow de deploy, nao por migration (ver comentario
-- em 20261209180000_agent_status_history_privilegios.sql). Aqui ela so passa a
-- existir em public em qualquer ambiente, para a view parar de trocar de fonte.
create table if not exists public.schema_migrations (
  version varchar(255) primary key,
  name varchar(255) not null,
  applied_at timestamp default current_timestamp,
  applied_by varchar(255) default current_user,
  checksum varchar(64),
  execution_time_ms integer,
  success boolean default true
);

comment on table public.schema_migrations is
  'Ledger de migrations aplicadas. Escrito pelo workflow de deploy, nao por migration. '
  'Deny-all para anon e authenticated por decisao do achado A-217 '
  '(gate: supabase/tests/internal_tables_rls_test.sql).';

-- Preserva o que porventura tenha sido gravado no schema errado.
do $$
begin
  if to_regclass('extensions.schema_migrations') is not null then
    insert into public.schema_migrations (version, name, applied_at, applied_by, checksum, execution_time_ms, success)
    select version, name, applied_at, applied_by, checksum, execution_time_ms, success
      from extensions.schema_migrations
    on conflict (version) do nothing;
  end if;
end $$;

-- RLS ligada e ZERO policies: e exatamente o deny-all que o gate A-217 exige.
-- `create table if not exists` acima pode ter criado a tabela depois das
-- migrations genericas que ligam RLS em todo public (20260516121853 e
-- 20260522143147), por isso a linha abaixo.
alter table public.schema_migrations enable row level security;

-- No Supabase o default privilege do schema public concede tudo a anon e
-- authenticated em tabela nova. Sem este revoke, o gate A-217 (FALHA 3) reprova.
revoke all on public.schema_migrations from anon, authenticated;

-- A view passa a ler public.*, em vez de resolver `schema_migrations` pelo
-- search_path de quem consulta.
create or replace view public.migration_status
with (security_invoker = true) as
select
  sm.version,
  sm.name,
  sm.applied_at,
  sm.applied_by,
  sm.execution_time_ms,
  sm.success,
  case when mr.id is not null then 'Rolled Back' else 'Applied' end as status
from public.schema_migrations sm
left join public.migration_rollbacks mr on sm.version = mr.version
order by sm.version desc;

comment on view public.migration_status is
  'Ledger de migrations com status de rollback. security_invoker: as tabelas base '
  'sao deny-all (A-217), entao so o service_role le. Nao ha tela para ela de proposito.';

revoke all on public.migration_status from anon, authenticated;
grant select on public.migration_status to service_role;

-- ---------------------------------------------------------------------------
-- 2. Introspeccao de indice: SECURITY DEFINER passa a exigir admin
-- ---------------------------------------------------------------------------
-- A forma do retorno nao muda: /admin/database-health ja consome estas colunas.
create or replace function public.check_idle_indexes()
returns table (
  schemaname text,
  relname text,
  indexrelname text,
  index_size_bytes bigint,
  index_size_pretty text
)
language sql
stable
security definer
set search_path to 'public'
as $$
  select
    s.schemaname::text,
    s.relname::text,
    s.indexrelname::text,
    pg_relation_size(s.indexrelid)::bigint as index_size_bytes,
    pg_size_pretty(pg_relation_size(s.indexrelid))::text as index_size_pretty
  from pg_stat_user_indexes s
  join pg_index i on i.indexrelid = s.indexrelid
  where s.schemaname = 'public'
    and s.idx_scan = 0
    and not i.indisunique
    and not i.indisprimary
    and pg_relation_size(s.indexrelid) > 1048576
    and public.is_admin_user((select auth.uid()))
  order by pg_relation_size(s.indexrelid) desc;
$$;

revoke all on function public.check_idle_indexes() from public, anon;
grant execute on function public.check_idle_indexes() to authenticated, service_role;

-- Contraparte que faltava: uso de indice por indice, nao so os ociosos. E a
-- fonte da view public.index_usage, que nao pode ganhar grant direto porque le
-- pg_stat_user_indexes (pg_catalog nao tem RLS). Consumida por
-- /admin/database-health.
create or replace function public.get_index_usage(p_limit integer default 200)
returns table (
  schemaname text,
  tablename text,
  indexname text,
  index_scans bigint,
  tuples_read bigint,
  tuples_fetched bigint,
  index_size_bytes bigint,
  index_size_pretty text
)
language sql
stable
security definer
set search_path to 'public'
as $$
  select
    s.schemaname::text,
    s.relname::text,
    s.indexrelname::text,
    s.idx_scan::bigint,
    s.idx_tup_read::bigint,
    s.idx_tup_fetch::bigint,
    pg_relation_size(s.indexrelid)::bigint,
    pg_size_pretty(pg_relation_size(s.indexrelid))::text
  from pg_stat_user_indexes s
  where s.schemaname = 'public'
    and public.is_admin_user((select auth.uid()))
  order by s.idx_scan desc, pg_relation_size(s.indexrelid) desc
  limit greatest(1, least(coalesce(p_limit, 200), 1000));
$$;

comment on function public.get_index_usage(integer) is
  'Uso de indice por indice (fonte de public.index_usage), com guarda de admin. '
  'A view fica sem grant para authenticated porque pg_stat_user_indexes nao tem RLS.';

revoke all on function public.get_index_usage(integer) from public, anon;
grant execute on function public.get_index_usage(integer) to authenticated, service_role;

commit;
