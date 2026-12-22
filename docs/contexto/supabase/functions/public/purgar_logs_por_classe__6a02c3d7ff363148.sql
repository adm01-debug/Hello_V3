CREATE OR REPLACE FUNCTION public.purgar_logs_por_classe(p_lote integer DEFAULT 5000)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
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
$function$
