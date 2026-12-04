-- Gate da etapa 068: hold_events nao aceita mais evento sem chamada, e a rotina
-- de marcacao e idempotente e exige papel.
\set ON_ERROR_STOP on

begin;

select plan(5);

-- 1. CHECK existe na tabela
select has_check('public', 'hold_events', 'hold_events_exige_chamada',
  'guarda contra evento de espera sem chamada');

-- 2. a rotina de contagem responde
select has_function('public', 'hold_events_orfaos', 'conta orfaos');

-- 3. a rotina de marcacao existe
select has_function('public', 'hold_events_marcar_orfaos', ARRAY['boolean'], 'marca orfaos');

-- 4. sem orfaos, o dry-run devolve 0
select is(public.hold_events_marcar_orfaos(true), 0, 'sem orfaos, dry-run devolve 0');

-- 5. insert sem chamada e recusado pelo CHECK
select throws_ok(
  $$insert into public.hold_events (call_session_id, agent_name, started_at)
    values (null, 'teste', now())$$,
  '23514',
  null,
  'insert sem call_session_id e recusado'
);

select * from finish();
rollback;
