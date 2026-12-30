-- Volta de 20261227020000_registros_nao_se_apagam.sql.
-- NAO e migration e nenhum workflow roda este arquivo: religa a exclusao de registros, so com ordem do dono.
begin;
do $religa$
declare r record;
begin
  if to_regclass('cron.job') is null then return; end if;
  for r in execute $q$ select jobid from cron.job where not active
      and jobname in ('purge-webhook-inbox', 'cleanup-lock-conflicts-weekly', 'retencao-logs-diaria') $q$ loop
    perform cron.alter_job(r.jobid, active := true);
  end loop;
  for r in execute $q$ select jobid from cron.job where jobname = 'retencao_logs_diaria' $q$ loop
    perform cron.alter_job(r.jobid,
      command := 'select public.purgar_logs_por_classe(5000); select public.purgar_cron_job_run_details(30);');
  end loop;
end
$religa$;

CREATE OR REPLACE FUNCTION public.cleanup_old_logs()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- audit_logs NAO entra: auditoria e guardada para sempre (regra do dono).
  DELETE FROM public.performance_metrics WHERE created_at < now() - interval '30 days';
  DELETE FROM public.rate_limit_logs WHERE created_at < now() - interval '7 days';
  DELETE FROM public.call_quality_metrics WHERE created_at < now() - interval '90 days';
END;
$function$;

create or replace function public.retencao_apagar_lote(
  p_tabela text, p_prazo_dias integer, p_lote integer default 5000)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total integer := 0;
  v_lote integer;
begin
  if p_tabela not in ('login_attempts','call_quality_metrics','voip_trunk_health_checks',
                      'rls_audit_logs','webhook_flush_metrics') then
    raise exception 'retencao_apagar_lote: tabela nao permitida %', p_tabela;
  end if;
  if p_prazo_dias < 1 then
    raise exception 'retencao_apagar_lote: prazo invalido %', p_prazo_dias;
  end if;

  loop
    execute format(
      'delete from public.%I where ctid in (select ctid from public.%I where created_at < now() - make_interval(days => $1) limit $2)',
      p_tabela, p_tabela)
      using p_prazo_dias, p_lote;
    get diagnostics v_lote = row_count;
    v_total := v_total + v_lote;
    exit when v_lote < p_lote;
  end loop;

  insert into public.retencao_execucoes (classe, apagadas) values (p_tabela, v_total);
  return v_total;
end;
$$;

CREATE OR REPLACE FUNCTION public.purgar_logs_por_classe(p_lote integer DEFAULT 5000)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_removidos jsonb := '{}'::jsonb;
  v_n integer;
  v_total integer;
BEGIN
  -- 30 dias: saúde e execução
  v_total := 0;
  LOOP
    DELETE FROM public.voip_trunk_health_checks
     WHERE id IN (
       SELECT id FROM public.voip_trunk_health_checks
        WHERE created_at < now() - interval '30 days'
        LIMIT p_lote);
    GET DIAGNOSTICS v_n = ROW_COUNT; v_total := v_total + v_n;
    EXIT WHEN v_n < p_lote;
  END LOOP;
  v_removidos := v_removidos || jsonb_build_object('voip_trunk_health_checks', v_total);

  v_total := 0;
  LOOP
    DELETE FROM public.webhook_flush_metrics
     WHERE id IN (
       SELECT id FROM public.webhook_flush_metrics
        WHERE created_at < now() - interval '30 days'
        LIMIT p_lote);
    GET DIAGNOSTICS v_n = ROW_COUNT; v_total := v_total + v_n;
    EXIT WHEN v_n < p_lote;
  END LOOP;
  v_removidos := v_removidos || jsonb_build_object('webhook_flush_metrics', v_total);

  v_total := 0;
  LOOP
    DELETE FROM public.rls_audit_logs
     WHERE id IN (
       SELECT id FROM public.rls_audit_logs
        WHERE created_at < now() - interval '30 days'
        LIMIT p_lote);
    GET DIAGNOSTICS v_n = ROW_COUNT; v_total := v_total + v_n;
    EXIT WHEN v_n < p_lote;
  END LOOP;
  v_removidos := v_removidos || jsonb_build_object('rls_audit_logs', v_total);

  -- 180 dias: métricas de qualidade (a série longa é o valor delas)
  v_total := 0;
  LOOP
    DELETE FROM public.call_quality_metrics
     WHERE id IN (
       SELECT id FROM public.call_quality_metrics
        WHERE created_at < now() - interval '180 days'
        LIMIT p_lote);
    GET DIAGNOSTICS v_n = ROW_COUNT; v_total := v_total + v_n;
    EXIT WHEN v_n < p_lote;
  END LOOP;
  v_removidos := v_removidos || jsonb_build_object('call_quality_metrics', v_total);

  -- 90 dias: tentativas de login
  v_total := 0;
  LOOP
    DELETE FROM public.login_attempts
     WHERE id IN (
       SELECT id FROM public.login_attempts
        WHERE created_at < now() - interval '90 days'
        LIMIT p_lote);
    GET DIAGNOSTICS v_n = ROW_COUNT; v_total := v_total + v_n;
    EXIT WHEN v_n < p_lote;
  END LOOP;
  v_removidos := v_removidos || jsonb_build_object('login_attempts', v_total);

  RETURN v_removidos;
END;
$$;

CREATE OR REPLACE FUNCTION public.cleanup_old_data()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Mantém apenas os últimos 90 dias de logs de controle de chamadas
    DELETE FROM public.call_control_audit_logs
    WHERE created_at < now() - interval '90 days';
    
    -- Mantém apenas os últimos 90 dias de métricas de qualidade
    DELETE FROM public.call_quality_metrics
    WHERE created_at < now() - interval '90 days';
    
    -- Limpeza de logs genéricos de auditoria
    DELETE FROM public.audit_logs
    WHERE created_at < now() - interval '90 days';
END;
$$;

CREATE OR REPLACE FUNCTION public.record_successful_login(
  p_email TEXT,
  p_ip_address TEXT DEFAULT NULL,
  p_user_agent TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Record the attempt
  INSERT INTO public.login_attempts (email, ip_address, user_agent, success)
  VALUES (LOWER(p_email), p_ip_address, p_user_agent, true);
  
  -- Reset lockout
  DELETE FROM public.account_lockouts WHERE email = LOWER(p_email);
END;
$$;

CREATE OR REPLACE FUNCTION public.purge_webhook_inbox(p_dias integer DEFAULT 30)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  v_removidas integer;
BEGIN
  IF p_dias < 1 THEN
    RAISE EXCEPTION 'purge_webhook_inbox: retencao minima de 1 dia (recebido %)', p_dias;
  END IF;

  -- Nunca apaga o que ainda nao foi processado; isso esconderia falha.
  DELETE FROM public.webhook_inbox
   WHERE received_at < now() - make_interval(days => p_dias)
     AND status IN ('processed', 'ignored', 'failed');
  GET DIAGNOSTICS v_removidas = ROW_COUNT;
  RETURN v_removidas;
END;
$fn$;

commit;
