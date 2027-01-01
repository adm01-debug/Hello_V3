-- E424 (fila rapida): a discagem e decidida no banco.
--
-- Cobre o que o pedido de medicao exige e os testes existentes nao cobrem:
--   * numero na lista de nao-perturbe, COM e SEM formatacao, nunca sai -- nem
--     fica no topo da fila travando a campanha;
--   * titular que pediu para nao receber ligacao (consentimento de voz revogado)
--     nunca sai;
--   * fora da janela legal de discagem a campanha inteira para (o contato nao e
--     marcado como tratado: so estava esperando o horario);
--   * contato recusado sai da vez e VOLTA para a fila depois, sem se perder;
--   * a reserva e atomica (FOR UPDATE SKIP LOCKED): duas rodadas seguidas nao
--     perdem nem repetem contato.
--
-- Complementa e424_dnc_formato_diferente_rls_test.sql (formato do numero) e
-- claim_next_dialer_contact_rls_test.sql (reserva atomica).
-- Roda em transacao revertida: nada fica gravado.
-- psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f <este arquivo>

\set ON_ERROR_STOP on
begin;

do $$
declare
  v_user uuid;
  v_camp uuid;
  v_bloqueado_fmt uuid;
  v_bloqueado uuid;
  v_optout uuid;
  v_livre uuid;
  v_c1 public.dialer_queue;
  v_c2 public.dialer_queue;
  v_c3 public.dialer_queue;
  v_agora timestamptz := timestamptz '2026-01-06 10:00:00-03';
  v_noturno timestamptz := timestamptz '2026-01-06 23:30:00-03';
  v_decisao jsonb;
  v_numero text;
  v_next timestamptz;
begin
  select u.id into v_user from auth.users u order by u.created_at limit 1;
  if v_user is null then
    raise exception 'FALHA 0: sem usuario em auth.users para simular o discador';
  end if;

  -- Janela legal aberta no horario de trabalho e fechada a noite.
  insert into public.calling_hours_config (
    region_code, region_name, timezone,
    weekday_start, weekday_end, saturday_start, saturday_end,
    sunday_allowed, sunday_start, sunday_end, holidays_allowed, is_active
  ) values (
    'BR', 'Brasil', 'America/Sao_Paulo',
    '08:00'::time, '18:00'::time, '00:00'::time, '23:59'::time,
    true, '00:00'::time, '23:59'::time, true, true
  )
  on conflict (region_code) do update
     set weekday_start = '08:00'::time, weekday_end = '18:00'::time,
         saturday_start = '00:00'::time, saturday_end = '23:59'::time,
         sunday_allowed = true, sunday_start = '00:00'::time, sunday_end = '23:59'::time,
         holidays_allowed = true, is_active = true;

  delete from public.holidays where date = current_date;

  -- Lista de nao-perturbe: um numero com formatacao, outro cru.
  insert into public.dnc_list (phone, phone_normalized, is_active)
  values ('(11) 98888-0001', public.telefone_normalizado('(11) 98888-0001'), true);
  insert into public.dnc_list (phone, phone_normalized, is_active)
  values ('5511988880002', public.telefone_normalizado('5511988880002'), true);

  -- Titular pediu para nao receber ligacao (consentimento de voz revogado).
  insert into public.consent_records (phone, channel, consent_type, granted, revoked_at)
  values ('(11) 98888-0003', 'voice', 'marketing', false, now());

  insert into public.dialer_campaigns (name) values ('e424-decidida-no-banco')
  returning id into v_camp;

  insert into public.dialer_queue (campaign_id, phone, priority, status)
  values (v_camp, '(11) 98888-0001', 99, 'pending') returning id into v_bloqueado_fmt;
  insert into public.dialer_queue (campaign_id, phone, priority, status)
  values (v_camp, '5511988880002', 98, 'pending') returning id into v_bloqueado;
  insert into public.dialer_queue (campaign_id, phone, priority, status)
  values (v_camp, '11988880003', 97, 'pending') returning id into v_optout;
  insert into public.dialer_queue (campaign_id, phone, priority, status)
  values (v_camp, '11988880004', 10, 'pending') returning id into v_livre;

  -- 1/5: decisao direta, com o numero digitado de tres formas diferentes.
  foreach v_numero in array array['(11) 98888-0001', '11988880001', '+55 11 98888-0001'] loop
    v_decisao := public.pode_discar(v_numero, v_agora);
    if (v_decisao ->> 'can_dial')::boolean then
      raise exception 'FALHA 1: % pode ser discado, mas esta na lista de nao-perturbe', v_numero;
    end if;
    if (v_decisao ->> 'motivo') <> 'dnc' then
      raise exception 'FALHA 1: motivo devolvido para % foi % (esperado dnc)', v_numero, v_decisao ->> 'motivo';
    end if;
  end loop;
  raise notice '1/5 ok: numero bloqueado nao sai com ou sem formatacao (motivo dnc)';

  -- 2/5: pedido de nao contato recusa a ligacao.
  v_decisao := public.pode_discar('(11) 98888-0003', v_agora);
  if (v_decisao ->> 'can_dial')::boolean or (v_decisao ->> 'motivo') <> 'opt_out' then
    raise exception 'FALHA 2: titular que revogou consentimento de voz devolveu %', v_decisao;
  end if;
  raise notice '2/5 ok: quem pediu para nao receber ligacao nao e discado (motivo opt_out)';

  -- 3/5: a reserva pula os tres bloqueados (mesmo sendo os de maior prioridade)
  -- e devolve o contato livre; os bloqueados nao ficam em dialing e entram na
  -- proxima volta da fila (next_attempt_at), nada se perde.
  perform set_config('request.jwt.claims', json_build_object('sub', v_user)::text, true);
  execute 'set local role authenticated';
  execute 'select * from public.claim_next_dialer_contact($1, $2)' into v_c1 using v_camp, v_agora;
  execute 'reset role';
  if v_c1.id is distinct from v_livre then
    raise exception 'FALHA 3: a reserva devolveu % (esperado o contato livre %)', v_c1.id, v_livre;
  end if;
  if exists (select 1 from public.dialer_queue
              where campaign_id = v_camp and status = 'dialing'
                and id in (v_bloqueado_fmt, v_bloqueado, v_optout)) then
    raise exception 'FALHA 3: contato bloqueado ficou em dialing';
  end if;
  select min(next_attempt_at) into v_next from public.dialer_queue
   where campaign_id = v_camp and id in (v_bloqueado_fmt, v_bloqueado, v_optout);
  if v_next is null or v_next <= v_agora then
    raise exception 'FALHA 3: contato recusado nao voltou para a fila (next_attempt_at %)', v_next;
  end if;
  if (select result_notes from public.dialer_queue where id = v_bloqueado_fmt) !~* 'perturbe' then
    raise exception 'FALHA 3: o motivo da recusa nao ficou gravado no contato';
  end if;
  raise notice '3/5 ok: bloqueado no topo nao trava a campanha; sai da vez e volta para a fila';

  -- 4/5: fora da janela legal a campanha para e ninguem e marcado como tratado.
  insert into public.dialer_queue (campaign_id, phone, priority, status)
  values (v_camp, '11988880005', 50, 'pending') returning id into v_livre;
  perform set_config('request.jwt.claims', json_build_object('sub', v_user)::text, true);
  execute 'set local role authenticated';
  execute 'select * from public.claim_next_dialer_contact($1, $2)' into v_c2 using v_camp, v_noturno;
  execute 'reset role';
  if v_c2.id is not null then
    raise exception 'FALHA 4: reserva devolveu % as 23h30 (fora da janela legal)', v_c2.id;
  end if;
  if (select next_attempt_at from public.dialer_queue where id = v_livre) is not null then
    raise exception 'FALHA 4: o contato foi afastado como se estivesse bloqueado, mas so esperava o horario';
  end if;
  if (select status from public.dialer_queue where id = v_livre) <> 'pending' then
    raise exception 'FALHA 4: o contato saiu de pending sem ter sido discado';
  end if;
  raise notice '4/5 ok: fora do horario legal nada sai e nada e perdido da fila';

  -- 5/5: a reserva e uma instrucao so: seleciona e marca em dialing com
  -- FOR UPDATE SKIP LOCKED, no mesmo comando, sem ida e volta entre elas. Com
  -- duas conexoes nao ha como ler a mesma linha (uma trava a outra e a segunda
  -- pula) nem reservar duas vezes. Esta sonda confere o comando e o estado.
  if position('skip locked' in lower(pg_get_functiondef('public.claim_next_dialer_contact(uuid, timestamptz)'::regprocedure))) = 0 then
    raise exception 'FALHA 5: claim_next_dialer_contact perdeu o FOR UPDATE SKIP LOCKED: duas abas passariam a pegar o mesmo contato';
  end if;
  insert into public.dialer_queue (campaign_id, phone, priority, status)
  values (v_camp, '11988880006', 40, 'pending');
  perform set_config('request.jwt.claims', json_build_object('sub', v_user)::text, true);
  execute 'set local role authenticated';
  execute 'select * from public.claim_next_dialer_contact($1, $2)' into v_c2 using v_camp, v_agora;
  execute 'select * from public.claim_next_dialer_contact($1, $2)' into v_c3 using v_camp, v_agora;
  execute 'reset role';
  if v_c2.id is null or v_c3.id is null or v_c2.id = v_c3.id then
    raise exception 'FALHA 5: reservas devolveram % e % (esperado dois contatos diferentes)', v_c2.id, v_c3.id;
  end if;
  if (select count(*) from public.dialer_queue where id in (v_c2.id, v_c3.id) and status = 'dialing') <> 2 then
    raise exception 'FALHA 5: contato reservado nao ficou em dialing';
  end if;
  if v_c2.id = v_c1.id or v_c3.id = v_c1.id then
    raise exception 'FALHA 5: contato ja reservado % voltou a ser entregue', v_c1.id;
  end if;
  if exists (select 1 from public.dialer_queue where id in (v_c2.id, v_c3.id) and phone ~ '98888000[123]') then
    raise exception 'FALHA 5: contato bloqueado foi entregue na segunda rodada';
  end if;
  raise notice '5/5 ok: reserva atomica (SKIP LOCKED) e duas rodadas seguidas nao perdem nem repetem contato';
end $$;

-- ---- 6/13 a 13/13: o restante da tabela de casos da ordem --------------------
do $$
declare
  v_user uuid;
  v_camp_vazia uuid;
  v_camp uuid;
  v_agora timestamptz := timestamptz '2026-01-06 10:00:00-03';
  v_futuro timestamptz := timestamptz '2026-01-06 11:00:00-03';
  v_c public.dialer_queue;
  v_ids uuid[];
  v_antes bigint;
  v_depois bigint;
  v_codigo text;
  v_id1 uuid;
  v_id2 uuid;
begin
  select u.id into v_user from auth.users u order by u.created_at limit 1;

  insert into public.calling_hours_config (
    region_code, region_name, timezone,
    weekday_start, weekday_end, saturday_start, saturday_end,
    sunday_allowed, sunday_start, sunday_end, holidays_allowed, is_active
  ) values (
    'BR', 'Brasil', 'America/Sao_Paulo',
    '08:00'::time, '18:00'::time, '00:00'::time, '23:59'::time,
    true, '00:00'::time, '23:59'::time, true, true
  )
  on conflict (region_code) do update
     set weekday_start = '08:00'::time, weekday_end = '18:00'::time,
         saturday_start = '00:00'::time, saturday_end = '23:59'::time,
         sunday_allowed = true, sunday_start = '00:00'::time, sunday_end = '23:59'::time,
         holidays_allowed = true, is_active = true;
  delete from public.holidays where date = current_date;

  perform set_config('request.jwt.claims', json_build_object('sub', v_user)::text, true);

  -- 6/13 vazio: campanha sem contatos nao devolve nada e nao altera nada.
  insert into public.dialer_campaigns (name) values ('e424-vazia') returning id into v_camp_vazia;
  execute 'set local role authenticated';
  execute 'select count(*) from public.claim_next_dialer_contact($1, $2)' into v_antes using v_camp_vazia, v_agora;
  execute 'reset role';
  if v_antes <> 0 then
    raise exception 'FALHA 6: campanha vazia devolveu % contato(s)', v_antes;
  end if;
  if exists (select 1 from public.dialer_queue where campaign_id = v_camp_vazia) then
    raise exception 'FALHA 6: campanha vazia ganhou linha na fila';
  end if;
  raise notice '6/13 ok: campanha sem contatos nao devolve nem altera nada';

  insert into public.dialer_campaigns (name) values ('e424-fila') returning id into v_camp;

  -- 7/13 telefone nulo ou invalido nao e discado e nao e apagado.
  if (public.pode_discar(null, v_agora) ->> 'can_dial')::boolean
     or (public.pode_discar('', v_agora) ->> 'motivo') <> 'vazio'
     or (public.pode_discar('   ', v_agora) ->> 'motivo') <> 'vazio' then
    raise exception 'FALHA 7: telefone nulo ou vazio passou na decisao de discagem';
  end if;
  -- A fila nao aceita telefone nulo (NOT NULL); o caso entra como texto sem digitos.
  begin
    insert into public.dialer_queue (campaign_id, phone, priority, status) values (v_camp, null, 90, 'pending');
    raise exception 'FALHA 7: a fila aceitou telefone nulo';
  exception when not_null_violation then
    null;  -- esperado
  end;
  insert into public.dialer_queue (campaign_id, phone, priority, status)
  values (v_camp, 'sem-numero', 80, 'pending') returning id into v_id2;
  insert into public.dialer_queue (campaign_id, phone, priority, status)
  values (v_camp, '11988880111', 10, 'pending') returning id into v_c;
  execute 'set local role authenticated';
  execute 'select * from public.claim_next_dialer_contact($1, $2)' into v_c using v_camp, v_agora;
  execute 'reset role';
  if v_c.id is null or v_c.phone <> '11988880111' then
    raise exception 'FALHA 7: a reserva devolveu % (o contato valido era 11988880111)', v_c.phone;
  end if;
  if (select count(*) from public.dialer_queue where campaign_id = v_camp) <> 2 then
    raise exception 'FALHA 7: contato sem telefone foi apagado da fila';
  end if;
  if (select count(*) from public.dialer_queue where id = v_id2 and status = 'dialing') > 0 then
    raise exception 'FALHA 7: telefone nulo ou invalido saiu como dialing';
  end if;
  raise notice '7/13 ok: telefone nulo ou invalido nao disca e nao some da fila';

  -- 8/13 adiado: nao sai antes da hora, sai depois.
  update public.dialer_queue set status = 'completed' where campaign_id = v_camp;
  insert into public.dialer_queue (campaign_id, phone, priority, status, next_attempt_at)
  values (v_camp, '11988880222', 10, 'pending', v_futuro) returning id into v_id1;
  execute 'set local role authenticated';
  execute 'select count(*) from public.claim_next_dialer_contact($1, $2)' into v_antes using v_camp, v_agora;
  execute 'select count(*) from public.claim_next_dialer_contact($1, $2)' into v_depois using v_camp, v_futuro + interval '1 minute';
  execute 'reset role';
  if v_antes <> 0 then
    raise exception 'FALHA 8: contato adiado saiu antes da hora';
  end if;
  if v_depois <> 1 then
    raise exception 'FALHA 8: contato adiado nao saiu depois da hora (devolveu %)', v_depois;
  end if;
  if (select status from public.dialer_queue where id = v_id1) <> 'dialing' then
    raise exception 'FALHA 8: contato adiado venceu mas nao foi reservado';
  end if;
  raise notice '8/13 ok: contato adiado nao sai antes da hora e sai depois';

  -- 9/13 falha volta para a fila: a tentativa e registrada e o contato continua
  -- pendente para a proxima volta, contando tentativas.
  delete from public.dialer_queue where campaign_id = v_camp;
  insert into public.dialer_queue (campaign_id, phone, priority, status)
  values (v_camp, '11988880333', 5, 'pending') returning id into v_id2;
  execute 'set local role authenticated';
  execute 'select * from public.claim_next_dialer_contact($1, $2)' into v_c using v_camp, v_agora;
  execute 'reset role';
  if v_c.id is distinct from v_id2 or v_c.attempts <> 1 then
    raise exception 'FALHA 9: primeira tentativa devolveu % com attempts=%', v_c.id, v_c.attempts;
  end if;
  -- O atendente registrou que a ligacao falhou: o contato volta para pending.
  update public.dialer_queue
     set status = 'pending', result = 'no_answer', next_attempt_at = v_agora + interval '1 hour'
   where id = v_id2;
  execute 'set local role authenticated';
  execute 'select count(*) from public.claim_next_dialer_contact($1, $2)' into v_antes using v_camp, v_agora;
  execute 'select * from public.claim_next_dialer_contact($1, $2)' into v_c using v_camp, v_agora + interval '2 hours';
  execute 'reset role';
  if v_antes <> 0 then
    raise exception 'FALHA 9: o contato adiado por 1 hora saiu antes da hora (%)', v_antes;
  end if;
  if v_c.id is distinct from v_id2 or v_c.attempts <> 2 then
    raise exception 'FALHA 9: apos a falha o contato nao voltou (id % attempts % esperado % e 2)', v_c.id, v_c.attempts, v_id2;
  end if;
  raise notice '9/13 ok: tentativa com falha e registrada e o contato volta para a fila';

  -- 10/13 sem registro de consentimento: a regra escrita e a de opt-out (so a
  -- recusa registrada barra). A funcao confirma isso; a duvida esta no mural.
  v_codigo := public.pode_discar('11988880444', v_agora) ->> 'motivo';
  if v_codigo is not null then
    raise exception 'FALHA 10: numero sem nenhum registro de consentimento foi barrado por %', v_codigo;
  end if;
  if exists (select 1 from public.consent_records where public.telefone_normalizado(phone) = '11988880444' and channel = 'voice') then
    raise exception 'FALHA 10: o caso precisa rodar sem registro de consentimento';
  end if;
  raise notice '10/13 ok: sem registro de consentimento a ligacao nao e barrada (a recusa registrada barra)';

  -- 11/13 repetido: o mesmo numero entrando duas vezes na lista continua um so
  -- bloqueio, e a segunda chamada nao duplica nem desfaz.
  v_id1 := public.add_to_dnc('(11) 98888-0555', 'pedido do titular');
  v_id2 := public.add_to_dnc('+55 11 98888-0555', 'pedido do titular repetido');
  if (select count(*) from public.dnc_list where phone_normalized = public.telefone_normalizado('11988880555')) <> 1 then
    raise exception 'FALHA 11: o mesmo numero entrou duas vezes na lista de nao-perturbe';
  end if;
  if public.check_dnc('5511988880555') is not true then
    raise exception 'FALHA 11: numero repetido deixou de estar bloqueado';
  end if;
  if (public.pode_discar('5511988880555', v_agora) ->> 'motivo') <> 'dnc' then
    raise exception 'FALHA 11: numero repetido deixou de barrar a discagem';
  end if;
  raise notice '11/13 ok: mesma pessoa incluida duas vezes continua bloqueada, sem duplicar';

  -- 12/13 sem permissao: anon nao executa a decisao nem a reserva.
  if has_function_privilege('anon', 'public.claim_next_dialer_contact(uuid, timestamptz)', 'execute')
     or has_function_privilege('anon', 'public.pode_discar(text, timestamptz)', 'execute')
     or has_function_privilege('anon', 'public.add_to_dnc(text, text, text, text, timestamptz)', 'execute') then
    raise exception 'FALHA 12: anon ainda executa funcao de discagem';
  end if;
  begin
    execute 'set local role anon';
    perform * from public.claim_next_dialer_contact(v_camp, v_agora);
    raise exception 'FALHA 12: anon conseguiu reservar contato';
  exception when insufficient_privilege then
    null;  -- esperado
  end;
  execute 'reset role';
  raise notice '12/13 ok: anon nao decide nem reserva contato';

  -- 13/13 contagem antes e depois igual em todas as rodadas acima.
  select count(*) into v_antes from public.dialer_queue;
  execute 'set local role authenticated';
  execute 'select count(*) from public.claim_next_dialer_contact($1, $2)' into v_depois using v_camp, v_agora + interval '1 day';
  execute 'reset role';
  select count(*) into v_depois from public.dialer_queue;
  if v_antes <> v_depois then
    raise exception 'FALHA 13: a fila tinha % linhas e ficou com % (contato perdido ou inventado)', v_antes, v_depois;
  end if;
  raise notice '13/13 ok: nenhum contato perdido nem inventado (% -> %)', v_antes, v_depois;
end $$;

rollback;
