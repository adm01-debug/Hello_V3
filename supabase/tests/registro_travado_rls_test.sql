-- Gate de 20261227090000: ninguem apaga registro nem contador; a exclusao de conta e a limpeza tecnica continuam.
--
-- Pessoas ficticias, criadas e revertidas aqui: duda (admin), eva (conta que sera excluida).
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
create function pg_temp.tentar(p_papel text, p_sql text) returns text language plpgsql as $$
declare v_n bigint; v text;
begin
  perform set_config('role', p_papel, true);
  begin
    execute p_sql; get diagnostics v_n = row_count; v := 'linhas=' || v_n;
  exception when others then v := sqlstate;
  end;
  perform set_config('role', 'none', true);
  return v;
end $$;

-- Em producao o servidor pula a RLS, e ate hoje tinha permissao de apagar: o teste devolve as duas coisas, para a
-- recusa vir da trava, e nao da falta de permissao.
do $$
begin
  -- Atributo reservado: so superusuario concede. No banco do CI quem roda e
  -- `postgres`; em producao a role ja nasce com o atributo.
  if not exists (select 1 from pg_roles where rolname = 'service_role' and rolbypassrls) then
    alter role service_role bypassrls;
  end if;
end $$;
grant select, insert, update, delete, truncate on public.login_attempts, public.account_lockouts, public.audit_logs,
  public.call_control_audit_logs, public.security_alerts, public.password_reset_requests, public.rate_limit_logs to service_role, authenticated;

do $teste$
declare
  v_duda constant uuid := gen_random_uuid();
  v_eva  constant uuid := gen_random_uuid();
  v_registros constant text[] := array['login_attempts', 'account_lockouts', 'audit_logs', 'call_control_audit_logs', 'security_alerts', 'password_reset_requests', 'rate_limit_logs'];
  v_tabela text;
  v_papel  text;
begin
  if to_regprocedure('public.registro_recusa_apagar()') is null then
    raise notice 'PULADO: 20261227090000 ainda nao aplicada neste banco';
    return;
  end if;
  insert into auth.users (id, email, aud, role) values (v_duda, 'trv-duda@teste.local', 'authenticated', 'authenticated'), (v_eva, 'trv-eva@teste.local', 'authenticated', 'authenticated');
  delete from public.user_roles where user_id in (v_duda, v_eva);
  insert into public.user_roles (user_id, role) values (v_duda, 'admin');

  insert into public.login_attempts (email, ip_address, success, created_at) values ('trv@teste.local', '192.0.2.7', false, now() - interval '8 days');
  insert into public.rate_limit_logs (ip_address, endpoint, is_blocked, created_at) values
    ('192.0.2.7', 'login-attempt', false, now() - interval '8 days'), ('192.0.2.7', 'trv-outra', false, now() - interval '8 days'),
    ('192.0.2.7', 'trv-bloqueado', true, now() - interval '8 days');
  insert into public.account_lockouts (email, failed_attempts) values ('trv@teste.local', 1);
  insert into public.audit_logs (user_id, user_email, action, resource_type) values (v_eva, 'trv-eva@teste.local', 'trv', 'system');
  insert into public.call_control_audit_logs (event_type, source) values ('listen_start', 'trv');
  insert into public.security_alerts (alert_type, severity, title, description) values ('trv', 'low', 'trv', 'trv');
  insert into public.password_reset_requests (user_id, user_email) values (v_eva, 'trv-eva@teste.local');

  -- ---- 1. ninguem apaga nem esvazia: dono do banco, servidor e administrador --------------------------
  foreach v_tabela in array v_registros loop
    foreach v_papel in array array['none', 'service_role'] loop
      perform pg_temp.cobrar(v_tabela || ': ' || v_papel || ' nao apaga', pg_temp.tentar(v_papel, format('delete from public.%I', v_tabela)), '42501');
      perform pg_temp.cobrar(v_tabela || ': ' || v_papel || ' nao esvazia', pg_temp.tentar(v_papel, format('truncate public.%I cascade', v_tabela)), '42501');
    end loop;
    perform set_config('request.jwt.claims', json_build_object('sub', v_duda, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', v_duda::text, true);
    perform pg_temp.cobrar(v_tabela || ': administrador nao apaga', pg_temp.tentar('authenticated', format('delete from public.%I', v_tabela)) in ('42501', 'linhas=0'), true);
  end loop;
  perform set_config('session_replication_role', 'replica', true);
  perform pg_temp.cobrar('nem com os gatilhos comuns desligados', pg_temp.tentar('none', 'delete from public.audit_logs'), '42501');
  perform set_config('session_replication_role', 'origin', true);

  -- ---- 2. o que precisa continuar funcionando ----------------------------------------------------------
  perform pg_temp.cobrar('login certo zera o bloqueio', pg_temp.tentar('none', 'select public.record_successful_login(''trv@teste.local'')'), 'linhas=1');
  perform pg_temp.cobrar('alerta se resolve', pg_temp.tentar('none', 'update public.security_alerts set is_resolved = true where alert_type = ''trv'''), 'linhas=1');
  perform pg_temp.cobrar('conta excluida', pg_temp.tentar('none', format('delete from auth.users where id = %L', v_eva)), 'linhas=1');
  perform pg_temp.cobrar('a auditoria dela fica, com o e-mail', (select user_email || coalesce(user_id::text, ' sem login') from public.audit_logs where action = 'trv'), 'trv-eva@teste.local sem login');
  perform pg_temp.cobrar('o pedido de senha dela fica', (select count(*) from public.password_reset_requests where user_email = 'trv-eva@teste.local'), 1::bigint);

  -- ---- 3. a limpeza da noite deixa o contador inteiro, e continua com a medida de tela -----------------------
  insert into public.performance_metrics (metric_name, metric_value, created_at) values ('trv', 1, now() - interval '31 days'), ('trv', 2, now() - interval '29 days');
  perform public.cleanup_old_logs();
  perform pg_temp.cobrar('contador inteiro', (select count(*) from public.rate_limit_logs where ip_address = '192.0.2.7'), 3::bigint);
  perform pg_temp.cobrar('medida com mais de 30 dias sai', (select string_agg(metric_value::int::text, ',') from public.performance_metrics where metric_name = 'trv'), '2');

  raise notice 'OK registro_travado: todos os casos';
end
$teste$;

rollback;
