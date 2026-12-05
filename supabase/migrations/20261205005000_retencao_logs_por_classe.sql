-- Etapa 255 (A-110) — Retenção por classe de dado.
--
-- As tabelas abaixo crescem a cada chamada e a cada login e nada as limpa. A
-- decisão do dono sobre `audit_logs` (trilha de auditoria, possível guarda
-- legal) NÃO foi tomada: ela fica de fora e é a única intocada aqui.
--
-- O apagamento é em lotes (`LIMIT`) para não segurar lock numa tabela grande;
-- cada classe tem o prazo combinado na etapa:
--   saúde e execuções (voip_trunk_health_checks, webhook_flush_metrics,
--   rls_audit_logs, cron.job_run_details) --> 30 dias
--   métricas de qualidade (call_quality_metrics) --> 180 dias (tendência)
--   segurança de login (login_attempts)          --> 90 dias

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

REVOKE ALL ON FUNCTION public.purgar_logs_por_classe(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.purgar_logs_por_classe(integer) TO service_role;

COMMENT ON FUNCTION public.purgar_logs_por_classe(integer) IS
  'Etapa 255: apaga em lotes os logs fora do prazo de cada classe. audit_logs NAO entra — guarda definida pelo dono.';

-- cron.job_run_details do próprio agendador: 30 dias.
CREATE OR REPLACE FUNCTION public.purgar_cron_job_run_details(p_dias integer DEFAULT 30)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_n integer;
BEGIN
  DELETE FROM cron.job_run_details
   WHERE end_time < now() - make_interval(days => p_dias);
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN v_n;
END;
$$;

REVOKE ALL ON FUNCTION public.purgar_cron_job_run_details(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.purgar_cron_job_run_details(integer) TO service_role;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'retencao_logs_diaria') THEN
    PERFORM cron.unschedule('retencao_logs_diaria');
  END IF;
  PERFORM cron.schedule(
    'retencao_logs_diaria',
    '20 4 * * *',
    $cron$
      SELECT public.purgar_logs_por_classe(5000);
      SELECT public.purgar_cron_job_run_details(30);
    $cron$
  );
EXCEPTION WHEN undefined_table OR undefined_function THEN
  RAISE NOTICE 'pg_cron indisponivel neste ambiente; retencao fica sem agendamento';
END $$;
