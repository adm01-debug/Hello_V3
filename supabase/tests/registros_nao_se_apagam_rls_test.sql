-- Gate de 20261227020000: a limpeza diaria tira contador tecnico e nunca registro.
-- Pula sozinho enquanto a migration nao estiver no banco. Tudo revertido no fim.
\set ON_ERROR_STOP on
begin;
set local lock_timeout = '3s';
set local statement_timeout = '60s';

do $teste$
declare
  v_tabela  text;
  v_antes   jsonb := '{}';
  v_depois  jsonb := '{}';
  v_n       bigint;
  v_sobra   text;
  v_registros constant text[] := array['login_attempts', 'rls_audit_logs', 'optimistic_lock_conflicts', 'webhook_inbox',
    'call_quality_metrics', 'audit_logs', 'call_control_audit_logs', 'account_lockouts', 'rate_limit_alerts'];
begin
  if (select prosrc from pg_proc where oid = 'public.cleanup_old_data()'::regprocedure) ~* 'delete\s+from' then
    raise notice 'PULADO: 20261227020000 ainda nao aplicada neste banco';
    return;
  end if;

  -- Um registro de 5 anos em cada tabela, e o par tecnico.
  insert into public.login_attempts (email, success, created_at) values ('registro@teste.local', false, now() - interval '5 years');
  insert into public.rls_audit_logs (table_name, operation, created_at) values ('registro', 'select', now() - interval '5 years');
  insert into public.optimistic_lock_conflicts (table_name, record_id, attempted_at) values ('registro', 'x', now() - interval '5 years');
  insert into public.webhook_inbox (provider, event_id, event_type, payload, status, received_at)
  values ('registro', 'x', 'x', '{}', 'processed', now() - interval '5 years');
  insert into public.call_quality_metrics (created_at) values (now() - interval '5 years');
  insert into public.rate_limit_logs (ip_address, endpoint, is_blocked, created_at)
  values ('192.0.2.1', 'registro-bloqueado', true, now() - interval '5 years'),
         ('192.0.2.1', 'registro-contagem', false, now() - interval '5 years');
  insert into public.performance_metrics (metric_name, metric_value, created_at) values ('registro', 1, now() - interval '5 years');
  insert into public.webhook_flush_metrics (created_at) values (now() - interval '5 years');

  foreach v_tabela in array v_registros loop
    execute format('select count(*) from public.%I', v_tabela) into v_n;
    v_antes := v_antes || jsonb_build_object(v_tabela, v_n);
  end loop;

  perform public.cleanup_old_logs();
  perform public.purgar_logs_por_classe(5000);

  foreach v_tabela in array v_registros loop
    execute format('select count(*) from public.%I', v_tabela) into v_n;
    v_depois := v_depois || jsonb_build_object(v_tabela, v_n);
  end loop;
  if v_antes <> v_depois then
    raise exception 'FALHA 1: a limpeza tirou registro (antes %, depois %)', v_antes, v_depois;
  end if;
  raise notice 'OK 1: nenhum registro saiu das % tabelas', array_length(v_registros, 1);

  if not exists (select 1 from public.rate_limit_logs where endpoint = 'registro-bloqueado') then
    raise exception 'FALHA 2: pedido bloqueado foi apagado';
  end if;
  if exists (select 1 from public.rate_limit_logs where endpoint = 'registro-contagem')
     or exists (select 1 from public.performance_metrics where metric_name = 'registro')
     or exists (select 1 from public.webhook_flush_metrics where created_at < now() - interval '30 days') then
    raise exception 'FALHA 2: contador tecnico antigo deixou de ser limpo';
  end if;
  raise notice 'OK 2: bloqueio fica, contador tecnico sai';

  foreach v_tabela in array v_registros loop
    begin
      perform public.retencao_apagar_lote(v_tabela, 1);
    exception when others then
      continue;
    end;
    raise exception 'FALHA 3: retencao_apagar_lote aceitou %', v_tabela;
  end loop;
  foreach v_tabela in array array['cleanup_old_data()', 'purge_webhook_inbox(30)'] loop
    begin
      execute 'select public.' || v_tabela;
      raise exception 'FALHA 3: % rodou', v_tabela using errcode = 'P0001';
    exception when feature_not_supported then
      null;
    end;
  end loop;
  raise notice 'OK 3: as rotinas recusam tabela de registro';

  if to_regclass('cron.job') is not null then
    execute $q$ select string_agg(jobname, ', ') from cron.job where active
        and jobname in ('purge-webhook-inbox', 'cleanup-lock-conflicts-weekly', 'retencao-logs-diaria') $q$ into v_sobra;
    if v_sobra is not null then
      raise exception 'FALHA 4: rotina que apaga registro continua ligada: %', v_sobra;
    end if;
    -- Rotina nova que apague tabela de registro direto no comando tambem reprova aqui.
    execute format($q$ select string_agg(jobname, ', ') from cron.job where active
        and command ~* '(delete\s+from|truncate)\s+(only\s+)?(public\.)?(%s)\M' $q$, array_to_string(v_registros, '|')) into v_sobra;
    if v_sobra is not null then
      raise exception 'FALHA 4: agendamento apaga registro: %', v_sobra;
    end if;
    if exists (select 1 from cron.job where jobname = 'retencao_logs_diaria')
       and not exists (select 1 from cron.job where jobname = 'retencao_logs_diaria' and active
                          and command ~ 'purgar_logs_por_classe\(' and command ~ 'purgar_cron_job_run_details\(7\)') then
      raise exception 'FALHA 4: historico do agendador fora dos 7 dias';
    end if;
    raise notice 'OK 4: nenhum agendamento ligado apaga registro; historico do agendador em 7 dias';
  end if;

  if has_function_privilege('authenticated', 'public.purgar_logs_por_classe(integer)', 'execute')
     or has_function_privilege('authenticated', 'public.cleanup_old_logs()', 'execute')
     or has_function_privilege('anon', 'public.retencao_apagar_lote(text,integer,integer)', 'execute') then
    raise exception 'FALHA 5: rotina de limpeza exposta a cliente';
  end if;
  raise notice 'OK 5: so o servidor executa as rotinas';

  -- Login certo solta a conta e guarda que ela existiu.
  for i in 1..5 loop
    perform public.record_failed_login('registro-bloqueio@teste.local');
  end loop;
  if (public.check_login_lockout('registro-bloqueio@teste.local')->>'locked')::boolean is not true then
    raise exception 'FALHA 6: cinco falhas nao bloquearam';
  end if;
  perform public.record_successful_login('Registro-Bloqueio@teste.local');
  if public.check_login_lockout('registro-bloqueio@teste.local') is distinct from '{"locked": false, "attempts": 0}'::jsonb
     or not exists (select 1 from public.account_lockouts where email = 'registro-bloqueio@teste.local'
                       and failed_attempts = 0 and locked_until is null and last_failed_at is not null) then
    raise exception 'FALHA 6: login certo nao zerou, ou apagou o registro do bloqueio';
  end if;
  if (public.record_failed_login('registro-bloqueio@teste.local')->>'attempts')::int <> 1 then
    raise exception 'FALHA 6: a contagem nao recomecou do 1';
  end if;
  raise notice 'OK 6: login certo zera a contagem sem apagar o registro';
end
$teste$;

rollback;
