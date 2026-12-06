-- Gate da etapa 132 (achado A-092): a correcao de exclusao de conta (LGPD)
-- esta de fato aplicada no banco de producao?
--
-- Contexto: 20261123010000_fix_user_delete_cascade.sql abre com BEGIN; e faz
--   ALTER TABLE public.entity_versions DROP CONSTRAINT IF EXISTS ..., ADD CONSTRAINT ...
-- sem IF EXISTS no ALTER TABLE. Se a tabela nao existir, o arquivo aborta inteiro
-- e as outras 6 correcoes de FK voltam atras -> DELETE de usuario volta a dar 500.
-- docs/audits/pendencias-2026-07.md:40 declara o item concluido (citando
-- entity_versions); os dois nao podem estar certos.
--
-- Este arquivo e SOMENTE LEITURA: nao cria, altera nem apaga nada. Serve para
-- decidir o desfecho (a) tabela existe e migration registrada / (b) tabela nao
-- existe e migration nao registrada -> LGPD quebrada / (c) tabela nao existe mas
-- consta no ledger -> apply parcial / (d) tabela existe e nao consta -> investigar.
--
-- Prova do 500: sobra alguma FK apontando para auth.users com NO ACTION/RESTRICT
-- (isso bloqueia o DELETE) - checado em TODOS os schemas, nao so no public, porque
-- a FK que bloqueia pode estar em qualquer tabela do banco.
--
-- Rodar com: psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f <este arquivo>

\pset footer off

-- Num banco criado do zero (job `recriar`) nenhum dos dois ledgers existe ainda e
-- as consultas abaixo morriam com "relation ... does not exist", derrubando o
-- job por motivo que nao e do probe. A sonda e SOMENTE LEITURA: quando o ledger
-- falta, cria vazio dentro da transacao e desfaz no ROLLBACK final -- o desfecho
-- sai como (b), que e a verdade para um banco sem nada aplicado.
begin;
create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (
  version text not null, name text
);
create table if not exists public.schema_migrations (
  name text not null, version text
);

\echo '=== 1. Tabelas criadas por migration que nao aparecem em types.ts ==='
select t.nome,
       (to_regclass('public.' || t.nome) is not null) as existe
from (values ('call_records'), ('entity_versions'), ('migration_rollbacks'),
             ('queue_items'), ('saved_filters'), ('schema_migrations')) as t(nome)
order by t.nome;

\echo '=== 2. Ledger: a migration da LGPD (20261123010000) consta? ==='

select 'public.schema_migrations', '', name
from public.schema_migrations
where name like '20261123010000%';

\echo '=== 3. Ledger: total registrado ==='
select 'public.schema_migrations (nativo do Supabase)' as ledger,
       count(*) as registros,
       min(name) as primeira,
       max(name) as ultima
from public.schema_migrations
union all
select 'public.schema_migrations',
       count(*),
       min(name),
       max(name)
from public.schema_migrations;

\echo '=== 4. FKs do banco inteiro apontando para auth.users, por regra de exclusao ==='
select n.nspname                        as schema,
       cl.relname                       as tabela,
       a.attname                        as coluna,
       con.conname                      as constraint,
       case con.confdeltype
         when 'a' then 'NO ACTION' when 'r' then 'RESTRICT' when 'n' then 'SET NULL'
         when 'c' then 'CASCADE'   when 'd' then 'SET DEFAULT'
       end                              as ao_apagar,
       a.attnotnull                     as obrigatoria
from pg_constraint con
join pg_class cl     on cl.oid = con.conrelid
join pg_namespace n  on n.oid = cl.relnamespace
join unnest(con.conkey) as k(attnum) on true
join pg_attribute a  on a.attrelid = con.conrelid and a.attnum = k.attnum
where con.contype = 'f'
  and con.confrelid = 'auth.users'::regclass
  and n.nspname not in ('pg_catalog', 'information_schema')
order by 5, 1, 2, 3;

\echo '=== 5. Resumo por regra de exclusao (banco inteiro) ==='
select case con.confdeltype
         when 'a' then 'NO ACTION' when 'r' then 'RESTRICT' when 'n' then 'SET NULL'
         when 'c' then 'CASCADE'   when 'd' then 'SET DEFAULT'
       end as ao_apagar,
       count(*) as quantas
from pg_constraint con
join pg_class cl    on cl.oid = con.conrelid
join pg_namespace n on n.oid = cl.relnamespace
where con.contype = 'f' and con.confrelid = 'auth.users'::regclass
group by 1
order by 2 desc;

\echo '=== 6. As 7 constraints que a migration da LGPD deveria ter recriado como SET NULL ==='
select con.conname,
       cl.relname as tabela,
       case con.confdeltype
         when 'a' then 'NO ACTION' when 'r' then 'RESTRICT' when 'n' then 'SET NULL'
         when 'c' then 'CASCADE'   when 'd' then 'SET DEFAULT'
       end        as ao_apagar
from pg_constraint con
join pg_class cl on cl.oid = con.conrelid
where con.conname in ('rate_limit_logs_user_id_fkey', 'performance_metrics_user_id_fkey',
                      'rate_limit_alerts_user_id_fkey', 'rate_limit_alerts_resolved_by_fkey',
                      'kb_article_history_changed_by_fkey', 'entity_versions_changed_by_fkey',
                      'user_roles_granted_by_fkey')
order by 1;

\echo '=== 7. FKs que apontam para public.profiles / public.user_profiles (cadeia do DELETE) ==='
select n.nspname || '.' || cl.relname as tabela,
       a.attname                        as coluna,
       con.conname                      as constraint,
       con.confrelid::regclass::text    as referencia,
       case con.confdeltype
         when 'a' then 'NO ACTION' when 'r' then 'RESTRICT' when 'n' then 'SET NULL'
         when 'c' then 'CASCADE'   when 'd' then 'SET DEFAULT'
       end                              as ao_apagar
from pg_constraint con
join pg_class cl     on cl.oid = con.conrelid
join pg_namespace n  on n.oid = cl.relnamespace
join unnest(con.conkey) as k(attnum) on true
join pg_attribute a  on a.attrelid = con.conrelid and a.attnum = k.attnum
where con.contype = 'f'
  and con.confrelid in (to_regclass('public.profiles'), to_regclass('public.user_profiles'))
order by 5, 1, 2;

\echo '=== 8. Ledger: versoes do empate de timestamp (achado A-094, etapa 133) ==='
select 'public.schema_migrations', name
from public.schema_migrations
where name like '20250102000000%'
   or name like '2026112223%'
   or name like '2026112522%'
order by 2;

do $$
declare
  v_existe             boolean;
  v_consta_no_ledger   boolean;
  v_bloqueiam          integer;
  v_sem_cascade        integer;
  v_desfecho           text;
begin
  v_existe := to_regclass('public.entity_versions') is not null;

  -- etapa 132 (A-092)
  -- Etapa 053: no banco descartavel supabase_migrations.schema_migrations so
  -- existe se o Supabase CLI criou; o ledger que as migrations deste repositorio
  -- mantem e public.schema_migrations. Ler direto da primeira fazia a sonda
  -- abortar por ambiente. Ledger ausente = nenhum registro, nao erro.
  -- Etapa 053: referenciar `supabase_migrations.schema_migrations` direto
  -- aborta o bloco quando a relacao nao existe; `to_regclass` nao protege o
  -- parser. Por isso a leitura so acontece via EXECUTE, quando ela existe.
  v_consta_no_ledger := exists (select 1 from public.schema_migrations
                                 where name like '20261123010000%');
  if not v_consta_no_ledger
     and to_regclass('supabase_migrations.schema_migrations') is not null then
    execute 'select exists (select 1 from supabase_migrations.schema_migrations
                             where version = ''20261123010000'')'
       into v_consta_no_ledger;
  end if;

  v_desfecho := case
    when v_existe and v_consta_no_ledger     then '(a) tabela existe e migration registrada -> correcao aplicada; corrigir types.ts (etapa 136)'
    when v_existe and not v_consta_no_ledger then '(d) tabela existe e migration nao consta -> investigar registro'
    when not v_existe and v_consta_no_ledger then '(c) tabela nao existe mas consta no ledger -> apply parcial, investigar'
    else '(b) tabela nao existe e migration nao consta -> LGPD QUEBRADA, migration nova com guarda'
  end;

  -- FKs que bloqueiam DELETE de usuario em QUALQUER schema
  select count(*) into v_bloqueiam
    from pg_constraint con
    join pg_class cl    on cl.oid = con.conrelid
    join pg_namespace n on n.oid = cl.relnamespace
   where con.contype = 'f'
     and con.confrelid = 'auth.users'::regclass
     and n.nspname not in ('pg_catalog', 'information_schema')
     and con.confdeltype in ('a', 'r');

  -- As 7 constraints da migration: quantas nao ficaram SET NULL
  select count(*) into v_sem_cascade
    from pg_constraint con
   where con.conname in ('rate_limit_logs_user_id_fkey', 'performance_metrics_user_id_fkey',
                         'rate_limit_alerts_user_id_fkey', 'rate_limit_alerts_resolved_by_fkey',
                         'kb_article_history_changed_by_fkey', 'entity_versions_changed_by_fkey',
                         'user_roles_granted_by_fkey')
     and con.confdeltype <> 'n';

  raise notice 'DESFECHO 132: %', v_desfecho;
  raise notice 'FKs para auth.users que ainda bloqueiam DELETE (NO ACTION/RESTRICT): %', v_bloqueiam;
  raise notice 'Das 7 constraints da migration, quantas nao estao SET NULL: %', v_sem_cascade;
end $$;

\echo '=== fim: somente leitura, nada foi gravado ==='

rollback;
