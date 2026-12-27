CREATE OR REPLACE FUNCTION public.purgar_logs_por_classe(p_lote integer DEFAULT 5000)
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
  select jsonb_build_object(
    'voip_trunk_health_checks', public.retencao_apagar_lote('voip_trunk_health_checks', 30, p_lote),
    'webhook_flush_metrics',    public.retencao_apagar_lote('webhook_flush_metrics', 30, p_lote));
$function$
