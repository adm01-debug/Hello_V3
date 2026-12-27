-- Etapa 255 — retencao de logs: prazos, lista branca, permissao e preservacao
-- da auditoria. Roda com BEGIN/ROLLBACK.
\set ON_ERROR_STOP on
begin;

-- Roda igual antes e depois da 20261227020000, que tirou os registros da limpeza: por isso so usa a tabela
-- de contador tecnico. O que deixou de ser apagado esta em registros_nao_se_apagam_rls_test.sql.

-- 1) contador tecnico: apaga o antigo, preserva o recente
insert into public.webhook_flush_metrics (created_at) values (now() - interval '200 days'), (now() - interval '1 day');

select public.retencao_apagar_lote('webhook_flush_metrics', 30);

do $$
begin
  if exists (select 1 from public.webhook_flush_metrics where created_at < now() - interval '30 days') then
    raise exception 'FALHA 1: contador antigo deveria ter sido apagado';
  end if;
  if not exists (select 1 from public.webhook_flush_metrics where created_at > now() - interval '2 days') then
    raise exception 'FALHA 1: contador recente foi apagado indevidamente';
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
    perform public.retencao_apagar_lote('webhook_flush_metrics', 0);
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
  perform public.retencao_apagar_lote('webhook_flush_metrics', 30);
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
  perform public.retencao_apagar_lote('webhook_flush_metrics', 30);
  perform public.retencao_limpar_cron_detalhes(7);
  select count(*) into v_depois from public.audit_logs;
  if v_antes <> v_depois then
    raise exception 'FALHA 9: audit_logs mudou de % para %', v_antes, v_depois;
  end if;
end $$;

-- 10) a rotina existe e esta pausada desde a 20261227113000: a regra do dono e guardar tudo
do $$
begin
  if not exists (select 1 from cron.job where jobname = 'retencao_logs_diaria' and not active) then
    raise exception 'FALHA 10: a rotina de retencao sumiu ou voltou a rodar';
  end if;
end $$;

select 'retencao_logs: 9 cenarios OK' as resultado;
rollback;
