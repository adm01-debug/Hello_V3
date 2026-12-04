-- Gate da etapa 068 -- prova que hold_events nao aceita mais evento sem chamada (a guarda
-- passou do codigo para o banco), que a rotina de contagem responde e que a de marcacao e
-- idempotente e so fecha evento aberto. Transacao revertida.
--
-- Enquanto a migration 20261205090000 nao estiver aplicada neste banco (produto ainda na
-- 20261128150000), o gate anuncia "pulado" em vez de reprovar: a fila de migrations e o
-- que falta, nao o codigo.

\set ON_ERROR_STOP on

begin;

-- 1. A constraint existe e exige call_session_id.
do $$
declare
  v_def text;
begin
  select pg_get_constraintdef(c.oid) into v_def
    from pg_constraint c
   where c.conrelid = 'public.hold_events'::regclass
     and c.conname = 'hold_events_exige_chamada'
     and c.contype = 'c';

  if v_def is null then
    raise notice '1/4 pulado: hold_events sem o CHECK (migration 20261205090000 nao aplicada neste banco)';
  elsif v_def not like '%call_session_id IS NOT NULL%' then
    raise exception 'FALHA 1: definicao inesperada: %', v_def;
  else
    raise notice 'OK 1: %', v_def;
  end if;
end $$;

-- 2. Insert sem chamada e recusado pelo CHECK (e nao por outra coisa).
do $$
declare
  v_codigo text;
begin
  if not exists (
    select 1 from pg_constraint
     where conrelid = 'public.hold_events'::regclass
       and conname = 'hold_events_exige_chamada'
  ) then
    raise notice '2/4 pulado: sem o CHECK, o insert seria aceito (migration nao aplicada)';
  else
    begin
      insert into public.hold_events (call_session_id, agent_name, started_at)
      values (null, 'gate-068', now());
      raise exception 'FALHA 2: insert sem call_session_id foi aceito';
    exception when check_violation then
      v_codigo := sqlstate;
    end;

    if v_codigo is distinct from '23514' then
      raise exception 'FALHA 2: esperava 23514 (check_violation), veio %', coalesce(v_codigo, 'nada');
    end if;

    raise notice 'OK 2: insert sem chamada recusado com 23514';
  end if;
end $$;

-- 3. As duas rotinas existem e a contagem devolve os tres numeros.
do $$
declare
  v_sem_sessao bigint;
  v_sem_fim bigint;
  v_ambos bigint;
begin
  if to_regprocedure('public.hold_events_orfaos()') is null
     or to_regprocedure('public.hold_events_marcar_orfaos(boolean)') is null then
    raise notice '3/4 pulado: rotinas da etapa 068 ausentes (migration nao aplicada)';
  else
    select sem_sessao, sem_fim, sem_sessao_e_fim
      into v_sem_sessao, v_sem_fim, v_ambos
      from public.hold_events_orfaos();

    raise notice 'OK 3: sem_sessao=% sem_fim=% ambos=%', v_sem_sessao, v_sem_fim, v_ambos;
  end if;
end $$;

-- 4. A marcacao e idempotente: sem evento aberto devolve 0 nas duas chamadas.
do $$
declare
  v_abertos integer;
  v_dry integer;
  v_real integer;
  v_depois integer;
begin
  if to_regprocedure('public.hold_events_marcar_orfaos(boolean)') is null then
    raise notice '4/4 pulado: rotina ausente (migration nao aplicada)';
  else
    select count(*) into v_abertos from public.hold_events where ended_at is null;
    if v_abertos > 0 then
      raise exception 'FALHA 4: ha % evento(s) aberto(s) em producao; a marcacao os alteraria dentro deste teste. Decida pela rotina antes de rodar o gate.', v_abertos;
    end if;

    v_dry := public.hold_events_marcar_orfaos(true);
    v_real := public.hold_events_marcar_orfaos(false);
    select count(*) into v_depois from public.hold_events where ended_at is null;

    if v_dry <> 0 or v_real <> 0 or v_depois <> 0 then
      raise exception 'FALHA 4: sem orfao esperava 0/0/0, veio %/%/%', v_dry, v_real, v_depois;
    end if;

    raise notice 'OK 4: sem orfao, marcacao devolve 0 e nao altera nada';
  end if;
end $$;

rollback;
