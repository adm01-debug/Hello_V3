\set ON_ERROR_STOP on
begin;

do $$ begin
  if not exists (select 1 from pg_available_extensions where name = 'pg_trgm') then
    raise exception 'pg_trgm indisponível nesta instância';
  end if;
  raise notice 'ok 0 - pg_trgm disponível no servidor';
end $$;

-- O banco do harness já vem com as migrations aplicadas: remove as tabelas reais
-- (a transação é revertida no fim) para medir só as colunas que as buscas usam.
drop table if exists public.audit_logs cascade;
drop table if exists public.client_errors cascade;
drop table if exists public.conversations cascade;

-- tabelas mínimas, com as colunas reais usadas nas buscas
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_email text,
  resource_type text not null,
  created_at timestamptz not null default now()
);
create table public.client_errors (
  id uuid primary key default gen_random_uuid(),
  route text not null,
  occurred_at timestamptz not null default now(),
  resolved_at timestamptz
);
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  channel text,
  subject text,
  last_message_at timestamptz not null default now()
);

-- A migration testada nao pode ser replicada aqui: roda a versao real do repositorio.
\ir ../migrations/20261205180000_indices_trigram_buscas_etapa243.sql

do $$
declare esperado text[] := array['idx_audit_logs_user_email_trgm','idx_client_errors_route_trgm','idx_conversations_subject_trgm'];
        nome text;
begin
  foreach nome in array esperado loop
    if not exists (select 1 from pg_indexes where indexname = nome) then
      raise exception 'índice % não foi criado', nome;
    end if;
    if not exists (
      select 1 from pg_index i join pg_class c on c.oid = i.indexrelid
       join pg_am m on m.oid = c.relam
       where c.relname = nome and m.amname = 'gin'
         and pg_get_indexdef(i.indexrelid) like '%gin_trgm_ops%'
    ) then
      raise exception 'índice % não é GIN com gin_trgm_ops', nome;
    end if;
    raise notice 'ok - % é GIN (gin_trgm_ops)', nome;
  end loop;
  raise notice 'ok 1 - os 3 índices trigram existem com o operador certo';
end $$;

insert into public.audit_logs (user_email, resource_type, created_at)
select case when g % 100 = 0 then 'chefe@empresa.com' else 'agente' || g || '@empresa.com' end,
       'user_roles', now() - (g % 900) * interval '1 hour'
  from generate_series(1, 50000) g;
insert into public.client_errors (route, occurred_at)
select '/painel/tela' || (g % 300) || case when g % 500 = 0 then '/quebrada' else '' end,
       now() - (g % 900) * interval '1 hour'
  from generate_series(1, 50000) g;
insert into public.conversations (channel, subject, last_message_at)
select 'email', 'Assunto ' || (g % 5000) || case when g % 400 = 0 then ' fatura vencida' else '' end,
       now() - (g % 900) * interval '1 hour'
  from generate_series(1, 50000) g;
analyze public.audit_logs; analyze public.client_errors; analyze public.conversations;

-- as 3 consultas reais, com o ILIKE exatamente como o código monta
do $$
declare plan text;
begin
  set local enable_seqscan = off;
  execute 'explain (format json) select id from public.audit_logs where resource_type in (''user_roles'',''role_permissions'') and created_at >= now() - interval ''24 hours'' and user_email ilike ''%chefe@%'''
    into plan using plan;
  if plan::text not like '%idx_audit_logs_user_email_trgm%' then
    raise exception 'busca por e-mail não usou o trigram: %', left(plan::text, 600);
  end if;
  raise notice 'ok 2 - ILIKE em audit_logs.user_email usa idx_audit_logs_user_email_trgm';
end $$;

do $$
declare plan text;
begin
  set local enable_seqscan = off;
  execute 'explain (format json) select id from public.client_errors where route ilike ''%quebrada%'''
    into plan using plan;
  if plan::text not like '%idx_client_errors_route_trgm%' then
    raise exception 'busca por rota não usou o trigram: %', left(plan::text, 600);
  end if;
  raise notice 'ok 3 - ILIKE em client_errors.route usa idx_client_errors_route_trgm';
end $$;

do $$
declare plan text;
begin
  set local enable_seqscan = off;
  execute 'explain (format json) select id from public.conversations where channel = ''email'' and subject ilike ''%fatura vencida%'' and last_message_at is not null order by last_message_at desc limit 1'
    into plan using plan;
  if plan::text not like '%idx_conversations_subject_trgm%' then
    raise exception 'busca por assunto não usou o trigram: %', left(plan::text, 600);
  end if;
  raise notice 'ok 4 - ILIKE em conversations.subject usa idx_conversations_subject_trgm';
end $$;

-- o resultado das buscas continua o mesmo (índice não altera dado)
do $$
declare n int;
begin
  select count(*) into n from public.client_errors where route ilike '%quebrada%';
  if n = 0 then raise exception 'busca por rota voltou vazia'; end if;
  select count(*) into n from public.audit_logs where user_email ilike '%chefe@%';
  if n <> 500 then raise exception 'busca por e-mail devolveu % linhas, esperado 500', n; end if;
  raise notice 'ok 5 - buscas devolvem as mesmas linhas esperadas';
end $$;

-- A migration testada nao pode ser replicada aqui: roda a versao real do repositorio.
\ir ../migrations/20261205180000_indices_trigram_buscas_etapa243.sql
do $$ begin
  raise notice 'ok 6 - migration idempotente';
end $$;

rollback;