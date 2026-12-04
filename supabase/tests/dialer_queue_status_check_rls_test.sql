-- Gate da etapa 148 -- prova o CHECK de status na fila e na campanha do discador, que `result`
-- segue livre (etapa 036 grava "compliance: <motivo>") e que o ciclo real funciona:
-- item pending mantem a campanha active, item completed encerra a campanha.
-- Transacao revertida.

\set ON_ERROR_STOP on

begin;

-- 1. As duas constraints existem com o conjunto consolidado.
do $$
declare
  v_fila text;
  v_camp text;
begin
  select pg_get_constraintdef(c.oid) into v_fila
    from pg_constraint c
   where c.conrelid = 'public.dialer_queue'::regclass
     and c.conname = 'dialer_queue_status_check';
  select pg_get_constraintdef(c.oid) into v_camp
    from pg_constraint c
   where c.conrelid = 'public.dialer_campaigns'::regclass
     and c.conname = 'dialer_campaigns_status_check';

  if v_fila is null or v_fila not like '%pending%' or v_fila not like '%dialing%'
     or v_fila not like '%completed%' or v_fila not like '%skipped%' or v_fila not like '%failed%' then
    raise exception 'FALHA 1: dialer_queue_status_check ausente ou incompleta: %', v_fila;
  end if;

  if v_camp is null or v_camp not like '%active%' or v_camp not like '%paused%'
     or v_camp not like '%pending%' or v_camp not like '%completed%' then
    raise exception 'FALHA 1b: dialer_campaigns_status_check ausente ou incompleta: %', v_camp;
  end if;

  raise notice 'OK 1: %', v_fila;
end $$;

-- 2. Nenhuma linha existente ficou fora do conjunto.
do $$
declare
  v_invalidas integer;
begin
  select count(*) into v_invalidas
    from public.dialer_queue
   where status not in ('pending','dialing','completed','skipped','failed');
  if v_invalidas > 0 then
    raise exception 'FALHA 2: % item(ns) da fila fora do conjunto', v_invalidas;
  end if;
  raise notice 'OK 2: nenhum item fora do conjunto';
end $$;

-- 3. Status invalido na fila e recusado.
do $$
declare
  v_ok boolean := false;
begin
  begin
    insert into public.dialer_queue (campaign_id, phone, status)
    values (gen_random_uuid(), '5500999999999', 'concluido');
  exception when check_violation then
    v_ok := true;
  end;
  if not v_ok then
    raise exception 'FALHA 3: status invalido aceito na fila';
  end if;
  raise notice 'OK 3: status invalido recusado na fila';
end $$;

-- 4. Status invalido na campanha e recusado.
do $$
declare
  v_ok boolean := false;
begin
  begin
    insert into public.dialer_campaigns (name, status) values ('etapa148 invalida', 'ativa');
  exception when check_violation then
    v_ok := true;
  end;
  if not v_ok then
    raise exception 'FALHA 4: status invalido aceito na campanha';
  end if;
  raise notice 'OK 4: status invalido recusado na campanha';
end $$;

-- 5. Ciclo real: item pending mantem a campanha active; item completed encerra a campanha.
do $$
declare
  v_camp uuid;
  v_fila uuid;
begin
  insert into public.dialer_campaigns (name, status) values ('etapa148 ciclo', 'active')
  returning id into v_camp;

  insert into public.dialer_queue (campaign_id, phone, status)
  values (v_camp, '5500999999999', 'pending') returning id into v_fila;

  if (select status from public.dialer_campaigns where id = v_camp) <> 'active' then
    raise exception 'FALHA 5: insert pending alterou a campanha para algo alem de active';
  end if;

  update public.dialer_queue set status = 'skipped', result = 'compliance: DNC' where id = v_fila;

  if (select status from public.dialer_campaigns where id = v_camp) <> 'active' then
    raise exception 'FALHA 5b: skipped deveria manter a campanha ativa';
  end if;

  update public.dialer_queue set status = 'completed', result = 'answered' where id = v_fila;

  if (select status from public.dialer_campaigns where id = v_camp) <> 'completed' then
    raise exception 'FALHA 5c: completed nao encerrou a campanha';
  end if;

  raise notice 'OK 5: ciclo da campanha acompanha a fila';
end $$;

-- 6. `result` continua livre (etapa 036 grava o motivo do bloqueio).
do $$
declare
  v_id uuid;
  v_camp uuid;
begin
  insert into public.dialer_campaigns (name, status) values ('etapa148 result', 'active')
  returning id into v_camp;

  insert into public.dialer_queue (campaign_id, phone, status, result)
  values (v_camp, '5500999999999', 'skipped', 'compliance: fora do horario permitido')
  returning id into v_id;

  if (select result from public.dialer_queue where id = v_id)
     <> 'compliance: fora do horario permitido' then
    raise exception 'FALHA 6: result livre foi reescrito';
  end if;

  raise notice 'OK 6: result continua livre';
end $$;

rollback;
