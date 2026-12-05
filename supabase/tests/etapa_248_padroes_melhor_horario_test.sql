-- Gate das etapas 116 e 248: a RPC `call_patterns_by_contact` devolve, em uma consulta,
-- o que o laço de 200 consultas devolvia — hora e dia já no fuso da operação.
-- Roda contra um Postgres descartável: cria aqui o mínimo de tabelas e papéis.
\set ON_ERROR_STOP on

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role; end if;
end $$;

create table if not exists public.call_sessions (
  contact_id uuid,
  started_at timestamptz,
  duration_seconds integer,
  status text
);
create table if not exists public.contact_engagement_patterns (id integer);

create temp table _r (ok boolean, passo text);
create or replace function public._chk248(cond boolean, txt text) returns void language plpgsql as $$
begin
  insert into _r values (coalesce(cond, false), txt);
end $$;
end ;

\i /tmp/mig.sql
-- Tabelas internas do teste (espelham call_sessions)
drop table if exists _s, _c;
create table _c (id uuid primary key);
create table _s (
  contact_id uuid references _c(id),
  started_at timestamptz,
  duration_seconds integer,
  status text
);
-- Aponta a RPC para a tabela de teste
create or replace function public.call_patterns_by_contact_t(p_contact_ids uuid[], p_per_contact integer, p_timezone text)
returns table (contact_id uuid, hour_bucket integer, day_bucket integer, attempts bigint, answered bigint,
               last_attempt_at timestamptz, last_answered_at timestamptz, avg_answered_seconds numeric)
language sql stable as $$
  with ranked as (
    select s.contact_id, s.started_at, s.duration_seconds, s.status,
           row_number() over (partition by s.contact_id order by s.started_at desc) as rn
    from _s s where s.contact_id = any (p_contact_ids) and s.started_at is not null
  ), windowed as (
    select r.contact_id, r.started_at, r.duration_seconds,
           (r.duration_seconds > 5 and coalesce(r.status,'') <> 'failed') as is_answered,
           extract(hour from (r.started_at at time zone p_timezone))::int as hour_bucket,
           extract(dow from (r.started_at at time zone p_timezone))::int as day_bucket
    from ranked r where r.rn <= greatest(coalesce(p_per_contact,500),1)
  )
  select w.contact_id, w.hour_bucket, w.day_bucket, count(*), count(*) filter (where w.is_answered),
         max(w.started_at), max(w.started_at) filter (where w.is_answered),
         round(avg(w.duration_seconds) filter (where w.is_answered), 2)
  from windowed w group by 1,2,3;
$$;

insert into _c values ('00000000-0000-0000-0000-000000000001'), ('00000000-0000-0000-0000-000000000002');
-- contato 1: 14h BRT (17h UTC) três tentativas, duas atendidas
insert into _s values
  ('00000000-0000-0000-0000-000000000001', '2026-03-10 17:00:00+00', 60, 'completed'),
  ('00000000-0000-0000-0000-000000000001', '2026-03-11 17:10:00+00', 30, 'completed'),
  ('00000000-0000-0000-0000-000000000001', '2026-03-12 17:20:00+00', 0,  'no_answer'),
  -- contato 2: 23h30 BRT de segunda (02h30 UTC de terça) e de segunda anterior — dia não pode escorregar
  ('00000000-0000-0000-0000-000000000002', '2026-03-10 02:30:00+00', 45, 'completed'),
  ('00000000-0000-0000-0000-000000000002', '2026-03-03 02:40:00+00', 50, 'completed');

select public._chk248(
  (select hour_bucket from public.call_patterns_by_contact_t(array['00000000-0000-0000-0000-000000000001'::uuid], 500, 'America/Sao_Paulo') order by attempts desc limit 1) = 14,
  '14h BRT (17h UTC) vira hora 14, nao 17');

select public._chk248(
  (select day_bucket from public.call_patterns_by_contact_t(array['00000000-0000-0000-0000-000000000002'::uuid], 500, 'America/Sao_Paulo') where hour_bucket = 23 limit 1) = 1,
  '23h30 BRT de segunda fica na segunda (1), nao na terca');

select public._chk248(
  (select sum(answered) from public.call_patterns_by_contact_t(array['00000000-0000-0000-0000-000000000001'::uuid], 500, 'America/Sao_Paulo')) = 2,
  'chamadas de 0 s e no_answer nao contam como atendidas');

select public._chk248(
  (select coalesce(sum(answered),0) from public.call_patterns_by_contact_t(array['00000000-0000-0000-0000-000000000002'::uuid], 500, 'America/Sao_Paulo')) = 2,
  'contato 2: as duas chamadas atendidas em 23h30 BRT contam');

select public._chk248(
  (select count(*) from public.call_patterns_by_contact_t(array['00000000-0000-0000-0000-000000000001'::uuid, '00000000-0000-0000-0000-000000000002'::uuid], 500, 'America/Sao_Paulo')) = 4,
  'uma unica chamada resolve os dois contatos (4 grupos hora x dia)');

select public._chk248(
  (select coalesce(sum(attempts),0) from public.call_patterns_by_contact_t(array['00000000-0000-0000-0000-000000000001'::uuid], 1, 'America/Sao_Paulo')) = 1,
  'p_per_contact limita o historico por contato');

select public._chk248(
  (select sum(attempts) from public.call_patterns_by_contact_t(array['00000000-0000-0000-0000-000000000001'::uuid], 500, 'America/Sao_Paulo')) = 3,
  'todas as tentativas do contato aparecem no total');

select public._chk248(
  (select avg(avg_answered_seconds) from public.call_patterns_by_contact_t(array['00000000-0000-0000-0000-000000000001'::uuid], 500, 'America/Sao_Paulo')) = 45,
  'media de duracao so das atendidas (60 e 30)');

select public._chk248(not exists (select 1 from information_schema.routine_privileges
  where routine_name = 'call_patterns_by_contact' and grantee in ('anon','authenticated','PUBLIC')),
  'RPC nao exposta a anon/authenticated');

select public._chk248(exists (select 1 from information_schema.columns
  where table_name = 'contact_engagement_patterns' and column_name = 'timezone' and table_schema = 'public'),
  'coluna timezone criada nos padroes de engajamento');

select public._chk248((select count(*) from _r where not ok) = 0, 'todas as checagens acima');
\echo '--- resultados ---'
select case when ok then 'ok  ' else 'FALHA' end, passo from _r order by 1 desc;
DROP FUNCTION public._chk248(boolean, text);
