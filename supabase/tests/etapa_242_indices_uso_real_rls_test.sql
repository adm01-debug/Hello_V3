\set ON_ERROR_STOP on
begin;
-- estado inicial: tabela com os índices históricos
create index if not exists idx_cqm_created on public.call_quality_metrics(created_at desc);
create index if not exists idx_cqm_agent on public.call_quality_metrics(agent_name);

-- A migration testada nao pode ser replicada aqui: roda a versao real do repositorio.
\ir ../migrations/20261205170000_indices_uso_real_etapa242.sql

do $$ begin
  if to_regclass('public.idx_cqm_agent') is not null then raise exception 'idx_cqm_agent deveria ter sido removido'; end if;
  raise notice 'ok 1 - idx_cqm_agent removido';
  if to_regclass('public.idx_cqm_created_agent') is null then raise exception 'idx_cqm_created_agent ausente'; end if;
  raise notice 'ok 2 - idx_cqm_created_agent criado';
end $$;

do $$
declare col text;
begin
  select string_agg(a.attname, ',' order by k.ord) into col
    from pg_index i
    join unnest(i.indkey) with ordinality as k(attnum, ord) on true
    join pg_attribute a on a.attrelid = i.indrelid and a.attnum = k.attnum
   where i.indexrelid = 'public.idx_cqm_created_agent'::regclass;
  if col <> 'created_at,agent_name' then raise exception 'colunas inesperadas: %', col; end if;
  raise notice 'ok 3 - colunas (created_at, agent_name) na ordem certa';
end $$;

-- O índice novo precisa atender às consultas reais do AgentQualityRanking (recorte por
-- created_at). Base com volume e o índice antigo de uma coluna removido, como a migration
-- deixa a tabela em produção: o recorte tem de ser atendido sem sobrar varredura sequencial.
drop index if exists public.idx_cqm_created;
-- Isola o candidato: qualquer outro indice de call_quality_metrics que o harness tenha
-- criado antes (indices de producao) atenderia o mesmo recorte e esconderia a prova.
do $$
declare r record;
begin
  for r in select c.oid::regclass as idx
             from pg_index i join pg_class c on c.oid = i.indexrelid
            where i.indrelid = 'public.call_quality_metrics'::regclass
              and c.relname not in ('call_quality_metrics_pkey', 'idx_cqm_created_agent')
  loop
    execute format('drop index if exists public.%I', r.idx);
  end loop;
end $$;
insert into public.call_quality_metrics (agent_name, mos_avg, quality_label, created_at)
select 'agente ' || (g % 60), (3.2 + (g % 18) * 0.1)::numeric(3,2), 'good', now() - (g % 300) * interval '1 hour'
  from generate_series(1, 200000) g;
analyze public.call_quality_metrics;

do $$
declare plan text;
begin
  set local enable_seqscan = off;
  set local enable_bitmapscan = off;
  execute 'explain (format json) select agent_name, mos_avg, quality_label from public.call_quality_metrics where created_at >= now() - interval ''7 days'''
    into plan using plan;
  if plan::text not like '%"Index Name": "idx_cqm_created_agent"%' then
    raise exception 'consulta por período não foi atendida pelo índice novo: %', left(plan::text, 600);
  end if;
  if plan::text like '%"Node Type": "Seq Scan"%' then
    raise exception 'consulta por período ainda varre a tabela';
  end if;
  raise notice 'ok 4 - filtro por período atendido por idx_cqm_created_agent sem varredura sequencial';
end $$;

-- a pkey de id continua valendo (o índice novo não interferiu nela)
do $$ begin
  if to_regclass('public.call_quality_metrics_pkey') is null then raise exception 'pkey sumiu'; end if;
  raise notice 'ok 5 - pkey da tabela preservada';
end $$;

-- reaplicar é idempotente
-- A migration testada nao pode ser replicada aqui: roda a versao real do repositorio.
\ir ../migrations/20261205170000_indices_uso_real_etapa242.sql
do $$ begin
  raise notice 'ok 6 - migration idempotente (não falha ao reaplicar)';
end $$;

rollback;