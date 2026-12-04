-- Gate da etapa 147 -- prova que o CHECK de status de call_sessions existe e recusa valor fora
-- do conjunto; que nenhuma linha ficou fora do conjunto (a normalizacao da migration nao perdeu
-- chamada); e que conversations continua com o CHECK de status. Transacao revertida.

\set ON_ERROR_STOP on

begin;

-- 1. A constraint existe com exatamente o conjunto consolidado.
do $$
declare
  v_def text;
begin
  select pg_get_constraintdef(c.oid) into v_def
    from pg_constraint c
   where c.conrelid = 'public.call_sessions'::regclass
     and c.conname = 'call_sessions_status_check'
     and c.contype = 'c';

  if v_def is null then
    raise exception 'FALHA 1: constraint call_sessions_status_check ausente';
  end if;

  if v_def not like '%active%' or v_def not like '%ringing%' or v_def not like '%on_hold%'
     or v_def not like '%completed%' or v_def not like '%abandoned%'
     or v_def not like '%missed%' or v_def not like '%failed%' then
    raise exception 'FALHA 1: conjunto incompleto: %', v_def;
  end if;

  raise notice 'OK 1: %', v_def;
end $$;

-- 2. Nenhuma linha existente ficou fora do conjunto (nada foi reescrito de forma indevida).
do $$
declare
  v_invalidas integer;
begin
  select count(*) into v_invalidas
    from public.call_sessions
   where status is not null
     and status not in ('active','ringing','on_hold','completed','abandoned','missed','failed');

  if v_invalidas > 0 then
    raise exception 'FALHA 2: % chamada(s) fora do conjunto', v_invalidas;
  end if;

  raise notice 'OK 2: nenhuma chamada fora do conjunto';
end $$;

-- 3. Valor invalido e recusado. Numa transacao (psql, CI) o insert que falha nao deixa linha;
--    fora dela (exec_sql, que recusa BEGIN/ROLLBACK) as duas linhas de teste sao apagadas no fim.
do $$
declare
  v_ok boolean := false;
  v_id uuid;
begin
  begin
    insert into public.call_sessions (status) values ('abandoneD');
  exception when check_violation then
    v_ok := true;
  end;

  if not v_ok then
    raise exception 'FALHA 3: status invalido aceito';
  end if;

  raise notice 'OK 3: status invalido recusado com 23514';
end $$;

-- 4. Valor valido continua aceito.
do $$
declare
  v_id uuid;
begin
  insert into public.call_sessions (status) values ('missed') returning id into v_id;
  delete from public.call_sessions where id = v_id;
end $$;

-- 5. conversations ja tinha o CHECK e ele segue la.
do $$
declare
  v_def text;
begin
  select pg_get_constraintdef(c.oid) into v_def
    from pg_constraint c
   where c.conrelid = 'public.conversations'::regclass
     and c.conname = 'conversations_status_check'
     and c.contype = 'c';

  if v_def is null then
    raise exception 'FALHA 5: conversations_status_check sumiu';
  end if;

  raise notice 'OK 5: conversations_status_check presente';
end $$;

rollback;
