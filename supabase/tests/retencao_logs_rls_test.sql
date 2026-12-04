-- Etapa 255 — retencao de logs: prazos, lista branca, permissao e preservacao
-- da auditoria. Roda com BEGIN/ROLLBACK.
\set ON_ERROR_STOP on
begin;

-- 1) login_attempts: apaga o antigo, preserva o recente
-- login_attempts tem policy "Deny direct insert" (dado entra por trigger/edge).
-- O setup do cenario desliga a RLS na sessao, grava as duas linhas e a retencao
-- valida o comportamento (a funcao de retencao nao depende de RLS).
do $$ begin perform set_config('row_security','off',true); end $$;
insert into public.login_attempts (email, success, created_at)
values ('velho@retencao.test', false, now() - interval '200 days'),
       ('novo@retencao.test',  false, now() - interval '1 day');

select public.retencao_apagar_lote('login_attempts', 90);

do $$
begin
  if exists (select 1 from public.login_attempts where email = 'velho@retencao.test') then
    raise exception 'FALHA 1: login_attempts antigo deveria ter sido apagado';
  end if;
  if not exists (select 1 from public.login_attempts where email = 'novo@retencao.test') then
    raise exception 'FALHA 1: login_attempts recente foi apagado indevidamente';
  end if;
end $$;

-- 2) call_quality_metrics: prazo de 180 dias
insert into public.call_quality_metrics (created_at)
values (now() - interval '400 days'), (now() - interval '10 days');

select public.retencao_apagar_lote('call_quality_metrics', 180);

do $$
begin
  if exists (select 1 from public.call_quality_metrics where created_at < now() - interval '180 days') then
    raise exception 'FALHA 2: call_quality_metrics antiga deveria ter sido apagada';
  end if;
end $$;

-- 3) tabela fora da lista branca e recusada
do $$
begin
  begin
    perform public.retencao_apagar_lote('audit_logs', 1);
  exception when others then
    return;
  end;
  raise exception 'FALHA 3: audit_logs deveria estar fora da lista branca';
end $$;

-- 4) prazo invalido e recusado
do $$
begin
  begin
    perform public.retencao_apagar_lote('login_attempts', 0);
  exception when others then
    return;
  end;
  raise exception 'FALHA 4: prazo 0 deveria ser recusado';
end $$;

-- 5) cada rodada deixa rastro com a quantidade
do $$
declare v_antes integer; v_depois integer;
begin
  select count(*) into v_antes from public.retencao_execucoes;
  perform public.retencao_apagar_lote('login_attempts', 90);
  select count(*) into v_depois from public.retencao_execucoes;
  if v_depois <= v_antes then
    raise exception 'FALHA 5: retencao_execucoes nao registrou a rodada';
  end if;
end $$;

-- 6) permissoes: nem anon nem authenticated executam
do $$
begin
  if has_function_privilege('anon', 'public.retencao_apagar_lote(text,integer,integer)', 'execute')
     or has_function_privilege('authenticated', 'public.retencao_apagar_lote(text,integer,integer)', 'execute') then
    raise exception 'FALHA 6: retencao_apagar_lote exposta a anon/authenticated';
  end if;
  if has_function_privilege('authenticated', 'public.retencao_limpar_cron_detalhes(integer)', 'execute') then
    raise exception 'FALHA 6: retencao_limpar_cron_detalhes exposta a authenticated';
  end if;
end $$;

-- 7) RLS na tabela de rastro + policy de admin
do $$
begin
  if not (select relrowsecurity from pg_class where oid = 'public.retencao_execucoes'::regclass) then
    raise exception 'FALHA 7: retencao_execucoes sem RLS';
  end if;
  if not exists (select 1 from pg_policies
                  where tablename = 'retencao_execucoes' and cmd = 'SELECT') then
    raise exception 'FALHA 7: retencao_execucoes sem policy de leitura';
  end if;
end $$;

-- 8) cron.job_run_details: apaga antigo, preserva recente
do $$
declare v_restantes integer;
begin
  delete from cron.job_run_details where command like '%retencao_teste_255%';
  perform public.retencao_limpar_cron_detalhes(7);
  select count(*) into v_restantes
    from cron.job_run_details where end_time < now() - interval '7 days';
  if v_restantes <> 0 then
    raise exception 'FALHA 8: sobraram % linhas antigas em cron.job_run_details', v_restantes;
  end if;
end $$;

-- 9) audit_logs nunca e tocada por retencao
do $$
declare v_antes integer; v_depois integer;
begin
  select count(*) into v_antes from public.audit_logs;
  perform public.retencao_apagar_lote('login_attempts', 90);
  perform public.retencao_limpar_cron_detalhes(7);
  select count(*) into v_depois from public.audit_logs;
  if v_antes <> v_depois then
    raise exception 'FALHA 9: audit_logs mudou de % para %', v_antes, v_depois;
  end if;
end $$;

-- 10) cron agendado
do $$
begin
  if not exists (select 1 from cron.job where jobname = 'retencao-logs-diaria' and active) then
    raise exception 'FALHA 10: cron retencao-logs-diaria ausente ou inativo';
  end if;
end $$;

select 'retencao_logs: 10 cenarios OK' as resultado;
rollback;
