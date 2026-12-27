-- Gate de 20261227110000: alterar registro guarda como a linha era, e supervisor nao ve pela trilha o que nao ve na tabela.
--
-- Pessoas ficticias, criadas e revertidas aqui: duda (admin), suri (supervisora), eva (conta excluida).
-- Escreve: roda so no banco descartavel (scripts/ci/testes-em-producao.txt).
\set ON_ERROR_STOP on
begin;

create function pg_temp.cobrar(p_nome text, p_obtido anyelement, p_esperado anyelement) returns void language plpgsql as $$
begin
  if p_obtido is distinct from p_esperado then
    raise exception 'FALHA %: esperado %, obtido %', p_nome, p_esperado, p_obtido;
  end if;
  raise notice 'OK %: %', p_nome, p_obtido;
end $$;
-- O que a trilha guardou de uma tabela, em ordem alfabetica, num campo so.
create function pg_temp.trilha(p_tabela text, p_campo text) returns text language sql volatile as $$
  select string_agg(x, ' ' order by x collate "C") from (
    select coalesce(details -> 'old_data' ->> p_campo, '-') || '>' || coalesce(details -> 'new_data' ->> p_campo, '-') as x
      from public.call_control_audit_logs where event_type = 'table_modification' and details ->> 'table' = p_tabela) t
$$;
create function pg_temp.ve(p_quem uuid) returns text language plpgsql as $$
declare v text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_quem, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_quem::text, true);
  perform set_config('role', 'authenticated', true);
  select string_agg(distinct details ->> 'table', ',' order by details ->> 'table') into v from public.call_control_audit_logs
   where event_type = 'table_modification' and details ->> 'table' in ('audit_logs', 'security_alerts', 'account_lockouts', 'call_control_audit_logs');
  perform set_config('role', 'none', true);
  return coalesce(v, '-');
end $$;
grant select on public.call_control_audit_logs to authenticated;

do $teste$
declare
  v_duda constant uuid := gen_random_uuid();
  v_suri constant uuid := gen_random_uuid();
  v_eva  constant uuid := gen_random_uuid();
begin
  if not exists (select 1 from pg_trigger where tgname = 'registro_guarda_anterior') then
    raise notice 'PULADO: 20261227110000 ainda nao aplicada neste banco';
    return;
  end if;
  insert into auth.users (id, email, aud, role) select u, 'gua-' || left(u::text, 8) || '@teste.local', 'authenticated', 'authenticated' from unnest(array[v_duda, v_suri, v_eva]) u;
  delete from public.user_roles where user_id in (v_duda, v_suri, v_eva);
  insert into public.user_roles (user_id, role) values (v_duda, 'admin'), (v_suri, 'supervisor');
  insert into public.account_lockouts (email, failed_attempts) values ('gua@teste.local', 4);
  insert into public.audit_logs (user_id, user_email, action, resource_type) values (v_eva, 'gua-eva@teste.local', 'gua', 'system');
  insert into public.security_alerts (alert_type, severity, title, description) values ('gua', 'low', 'gua', 'gua');
  insert into public.rate_limit_logs (user_id, ip_address, endpoint, is_blocked) values (v_eva, '192.0.2.7', 'gua', true);
  insert into public.call_control_audit_logs (event_type, source) values ('mute', 'gua');

  perform public.record_successful_login('gua@teste.local');
  perform pg_temp.cobrar('login certo zera, e a trilha guarda as 4 falhas', pg_temp.trilha('account_lockouts', 'failed_attempts'), '4>0');
  update public.security_alerts set is_resolved = true where alert_type = 'gua';
  perform pg_temp.cobrar('alerta resolvido', pg_temp.trilha('security_alerts', 'is_resolved'), 'false>true');
  update public.rate_limit_logs set is_blocked = false where endpoint = 'gua';
  perform pg_temp.cobrar('IP desbloqueado', pg_temp.trilha('rate_limit_logs', 'is_blocked'), 'true>false');
  update public.audit_logs set action = action where action = 'gua';
  perform pg_temp.cobrar('alteracao que nao muda nada nao grava', pg_temp.trilha('audit_logs', 'action'), null::text);
  delete from auth.users where id = v_eva;
  perform pg_temp.cobrar('conta excluida: a trilha guarda de quem era', pg_temp.trilha('audit_logs', 'user_id'), v_eva::text || '>-');

  -- Quem reescreve um registro deixa o original, inclusive na propria trilha.
  perform set_config('session_replication_role', 'replica', true);
  update public.audit_logs set action = 'gua-reescrita' where action = 'gua';
  update public.call_control_audit_logs set source = 'gua-reescrita' where source = 'gua';
  perform set_config('session_replication_role', 'origin', true);
  perform pg_temp.cobrar('auditoria reescrita, com os gatilhos comuns desligados', pg_temp.trilha('audit_logs', 'action'), 'gua>gua gua>gua-reescrita');
  perform pg_temp.cobrar('a propria trilha reescrita', pg_temp.trilha('call_control_audit_logs', 'source'), 'gua>gua-reescrita');

  -- Reescrever uma linha da trilha que fala da auditoria cria uma copia com a auditoria dentro.
  update public.call_control_audit_logs set source = 'gua-aninhada' where event_type = 'table_modification' and details ->> 'table' = 'audit_logs';
  perform pg_temp.cobrar('administrador ve tudo', pg_temp.ve(v_duda), 'account_lockouts,audit_logs,call_control_audit_logs,security_alerts');
  perform pg_temp.cobrar('supervisor so ve o que ja via na tabela', pg_temp.ve(v_suri), 'account_lockouts');

  raise notice 'OK registro_guarda_anterior: todos os casos';
end
$teste$;

rollback;
