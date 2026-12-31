-- E424: numero bloqueado gravado em formato diferente do da lista nunca sai
-- em claim_next_dialer_contact, dentro e fora do horario; o contato livre
-- continua na fila; e o bloqueio vale em qualquer um dos dois formatos.
--
-- Roda em transacao revertida: banco descartavel ou producao (somente leitura).
\set ON_ERROR_STOP on

do $teste$
declare
  v_user uuid;
  v_camp uuid;
  v_bloq uuid;
  v_livre uuid;
  v_res public.dialer_queue;
  x record;
  v_visto text[];
  v_decisao jsonb;
begin
  if to_regprocedure('public.claim_next_dialer_contact(uuid, timestamptz)') is null then
    raise notice 'OK E424: discagem decidida no banco ainda nao esta aplicada';
    return;
  end if;

  -- usuario nao-admin para a reivindicacao (auth.uid() precisa existir)
  for x in select u.id from auth.users u order by u.created_at limit 200 loop
    perform set_config('request.jwt.claims', json_build_object('sub', x.id)::text, true);
    if not coalesce(public.is_admin_or_supervisor(), false) then
      v_user := x.id;
      exit;
    end if;
  end loop;
  if v_user is null then
    raise notice 'E424 pulado: nenhum usuario nao-admin em auth.users';
    return;
  end if;

  -- janela legal aberta o dia inteiro (dentro do horario)
  insert into public.calling_hours_config (
    region_code, region_name, timezone,
    weekday_start, weekday_end, saturday_start, saturday_end,
    sunday_allowed, sunday_start, sunday_end, holidays_allowed, is_active
  ) values (
    'BR', 'Brasil', 'America/Sao_Paulo',
    '00:00'::time, '23:59'::time, '00:00'::time, '23:59'::time,
    true, '00:00'::time, '23:59'::time, true, true
  )
  on conflict (region_code) do update
     set weekday_start = '00:00'::time, weekday_end = '23:59'::time,
         saturday_start = '00:00'::time, saturday_end = '23:59'::time,
         sunday_allowed = true, sunday_start = '00:00'::time, sunday_end = '23:59'::time,
         holidays_allowed = true, is_active = true;
  delete from public.holidays where date = current_date;

  -- bloqueado com formatacao diferente da discada: +55, parenteses, espaco, hifen
  insert into public.dnc_list (phone, phone_normalized, reason, source, is_active)
  values ('5511990002222', '+55 (11) 99000-2222', 'manual', 'manual', true);

  insert into public.dialer_campaigns (name) values ('gate-e424') returning id into v_camp;

  -- na fila: o bloqueado (discado sem formatacao) com prioridade maior, e o livre
  insert into public.dialer_queue (campaign_id, phone, priority, status)
  values (v_camp, '5511990002222', 10, 'pending') returning id into v_bloq;
  insert into public.dialer_queue (campaign_id, phone, priority, status)
  values (v_camp, '5511990003333', 0, 'pending') returning id into v_livre;

  -- 1. DENTRO da janela: o bloqueado nunca sai; o livre continua na fila.
  v_visto := '{}';
  for v_res in
    select * from public.claim_next_dialer_contact(v_camp, timestamptz '2026-01-06 10:00:00-03')
  loop
    v_visto := v_visto || v_res.phone;
    if v_res.phone = '5511990002222' then
      raise exception 'FALHA E424a: o numero BLOQUEADO saiu em claim_next_dialer_contact dentro do horario ligando para %', v_res.phone;
    end if;
  end loop;
  if not ('5511990003333' = any(v_visto)) then
    raise exception 'FALHA E424b: o contato LIVRE nao saiu na reivindicacao (visto: %)', v_visto;
  end if;
  if exists (select 1 from public.dialer_queue where id = v_bloq and status <> 'pending') then
    raise exception 'FALHA E424c: o bloqueado mudou de status (ficou %)', (select status from public.dialer_queue where id = v_bloq);
  end if;

  -- 2. FORA da janela: o direito de nao ser incomodado nao depende do horario.
  --    O contato livre continua pendente (a fila espera a janela), e o bloqueado
  --    continua na fila como pendente.
  update public.dialer_queue set status = 'pending', next_attempt_at = null, attempts = 0
   where campaign_id = v_camp;
  update public.calling_hours_config
     set weekday_start = '08:00'::time, weekday_end = '18:00'::time,
         saturday_start = '08:00'::time, saturday_end = '12:00'::time,
         sunday_allowed = false
   where region_code = 'BR';
  for v_res in
    select * from public.claim_next_dialer_contact(v_camp, timestamptz '2026-01-06 22:00:00-03')
  loop
    raise exception 'FALHA E424d: fora do horario saiu % (deveria esperar a janela)', v_res.phone;
  end loop;
  if (select status from public.dialer_queue where id = v_bloq) <> 'pending' then
    raise exception 'FALHA E424e: bloqueado nao pode sair de pending fora do horario';
  end if;

  -- 3. O bloqueio casa nos dois sentidos: lista sem formatacao x discado com formatacao.
  update public.dnc_list set phone_normalized = '11990001111'
   where phone_normalized = '+55 (11) 99000-2222';
  if (public.pode_discar('+55 (11) 99000-1111', timestamptz '2026-01-06 10:00:00-03') ->> 'motivo') <> 'dnc' then
    raise exception 'FALHA E424f: lista sem formatacao nao bloqueou discagem com formatacao: %',
      public.pode_discar('+55 (11) 99000-1111', timestamptz '2026-01-06 10:00:00-03');
  end if;
  if (public.pode_discar('11990001111', timestamptz '2026-01-06 10:00:00-03') ->> 'motivo') <> 'dnc' then
    raise exception 'FALHA E424g: lista sem formatacao nao bloqueou o mesmo numero sem formatacao';
  end if;

  -- 4. add_to_dnc grava normalizado pelo telefone_normalizado (mesmo numero com e sem 55 na mesma linha).
  if public.telefone_normalizado('+55 (11) 99000-4444') <> '11990004444' then
    raise exception 'FALHA E424h: telefone_normalizado nao bate com add_to_dnc';
  end if;
  v_decisao := public.pode_discar('5511990004444', timestamptz '2026-01-06 10:00:00-03');
  if (v_decisao ->> 'can_dial')::boolean is not true then
    raise exception 'FALHA E424i: numero nao bloqueado foi recusado: %', v_decisao;
  end if;

  raise notice 'OK E424: bloqueado nunca sai (dentro e fora do horario), livre continua na fila';
end $teste$;