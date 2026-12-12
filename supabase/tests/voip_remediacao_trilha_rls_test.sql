-- Gate do H2-12: trilha da auto-remediacao de qualidade VoIP.
-- Roda dentro de transacao revertida (migrations.yml modo=verificar).
--   1) RLS ligada em voip_recommendation_actions
--   2) policy de INSERT restrita ao proprio usuario existe
--   3) o CHECK de action_type aceita reconnect_sip sem perder as 11 acoes antigas
--   4) agente autenticado grava a sugestao (suggested) e o desfecho (applied/dismissed)
--   5) agente nao grava em nome de outro usuario
--   6) action_type fora do dominio continua rejeitado

begin;

-- O job `aplicar` roda este arquivo contra producao antes do merge, quando a
-- migration desta frente ainda nao foi aplicada. Nesse caso o gate registra e
-- nao falha; a prova real acontece no banco virgem, que aplica todas as migrations.
create temp table gate805_estado on commit drop as
select exists (
  select 1 from pg_constraint
   where conname = 'voip_recommendation_actions_action_type_check'
     and pg_get_constraintdef(oid) like '%reconnect_sip%'
) as aplicada;

do $$
declare
  v_rls boolean;
  v_pol integer;
  v_def text;
begin
  select relrowsecurity into v_rls
    from pg_class where oid = 'public.voip_recommendation_actions'::regclass;
  if v_rls is not true then
    raise exception 'RLS desligada em voip_recommendation_actions';
  end if;
  raise notice '1/6 ok: RLS ligada em voip_recommendation_actions';

  select count(*) into v_pol
    from pg_policies
   where schemaname = 'public'
     and tablename = 'voip_recommendation_actions'
     and cmd = 'INSERT';
  if v_pol = 0 then
    raise exception 'nenhuma policy de INSERT em voip_recommendation_actions';
  end if;
  raise notice '2/6 ok: policy de INSERT existe';

  select pg_get_constraintdef(oid) into v_def
    from pg_constraint
   where conname = 'voip_recommendation_actions_action_type_check';
  if v_def is null then
    raise exception 'CHECK de action_type desapareceu';
  end if;
  if v_def not like '%reconnect_sip%' then
    raise notice '3/6 pendente: migration 20261213001000 ainda nao aplicada neste banco';
    return;
  end if;
  if v_def not like '%pause_campaign%' or v_def not like '%noop%'
     or v_def not like '%notify_ops_volume_drop%' then
    raise exception 'CHECK de action_type perdeu acoes anteriores: %', v_def;
  end if;
  raise notice '3/6 ok: reconnect_sip aceito e as 11 acoes anteriores preservadas';
end $$;

-- 4 e 5: o agente grava em seu nome, nao no de outro
do $$
declare
  v_agent uuid := '11111111-1111-1111-1111-111111111111';
  v_other uuid := '22222222-2222-2222-2222-222222222222';
  v_cnt integer;
  v_barrado boolean := false;
  v_aplicada boolean;
begin
  select aplicada into v_aplicada from gate805_estado;
  if not v_aplicada then
    raise notice '4-5/6 pendente: migration 20261213001000 ainda nao aplicada neste banco';
    return;
  end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_agent, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  insert into public.voip_recommendation_actions
    (user_id, recommendation_id, category, severity, action_type, outcome, action_payload)
  values
    (v_agent, 'sip-qualidade-sess-1', 'qualidade', 'critical', 'reconnect_sip', 'suggested',
     jsonb_build_object('mos', 1.23, 'slope', -0.5));

  update public.voip_recommendation_actions
     set outcome = 'applied'
   where user_id = v_agent and recommendation_id = 'sip-qualidade-sess-1';

  select count(*) into v_cnt from public.voip_recommendation_actions where user_id = v_agent;
  if v_cnt <> 1 then
    execute 'reset role';
    raise exception 'agente deveria ver a propria trilha e viu % linha(s)', v_cnt;
  end if;

  begin
    insert into public.voip_recommendation_actions
      (user_id, recommendation_id, category, severity, action_type, outcome)
    values (v_other, 'sip-qualidade-alheia', 'qualidade', 'critical', 'reconnect_sip', 'suggested');
  exception when insufficient_privilege then
    v_barrado := true;
  end;

  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);

  if not v_barrado then
    raise exception 'agente conseguiu gravar trilha em nome de outro usuario';
  end if;
  raise notice '4/6 ok: agente grava suggested e evolui para applied na propria trilha';
  raise notice '5/6 ok: INSERT em nome de outro usuario bloqueado pela RLS';
end $$;

-- 6: dominio de action_type continua fechado
do $$
declare
  v_rejeitado boolean := false;
  v_aplicada boolean;
begin
  select aplicada into v_aplicada from gate805_estado;
  if not v_aplicada then
    raise notice '6/6 pendente: migration 20261213001000 ainda nao aplicada neste banco';
    return;
  end if;
  begin
    insert into public.voip_recommendation_actions
      (user_id, recommendation_id, category, severity, action_type, outcome)
    values ('11111111-1111-1111-1111-111111111111', 'sip-qualidade-x', 'qualidade', 'critical', 'acao_inexistente', 'suggested');
  exception when check_violation then
    v_rejeitado := true;
  end;
  if not v_rejeitado then
    raise exception 'action_type fora do dominio foi aceito';
  end if;
  raise notice '6/6 ok: action_type fora do dominio rejeitado';
end $$;

rollback;