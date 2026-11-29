CREATE OR REPLACE FUNCTION public.queue_health_rows()
 RETURNS TABLE(fila text, pendentes bigint, falhas bigint, mais_antigo_horas numeric, tentativas_max integer, estado text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
#variable_conflict use_column
DECLARE
  v_pend bigint;
  v_falha bigint;
  v_idade numeric;
  v_max_att integer;
BEGIN
  -- crm_sync_queue: pending = aguardando envio; failed = esgotou tentativas.
  SELECT count(*) FILTER (WHERE status IN ('pending', 'processing')),
         count(*) FILTER (WHERE status = 'failed'),
         COALESCE(round(EXTRACT(EPOCH FROM (now() - min(created_at) FILTER (
           WHERE status IN ('pending', 'processing')))) / 3600.0, 1), 0),
         COALESCE(max(attempts), 0)
    INTO v_pend, v_falha, v_idade, v_max_att
    FROM public.crm_sync_queue;

  fila := 'crm_sync_queue';
  pendentes := v_pend;
  falhas := v_falha;
  mais_antigo_horas := v_idade;
  tentativas_max := v_max_att;
  estado := CASE
    WHEN v_falha > 50 THEN 'falhas_demais'
    WHEN v_pend > 100 THEN 'enchendo'
    WHEN v_idade > 1 THEN 'travada'
    ELSE 'ok' END;
  RETURN NEXT;

  -- notificacoes nao lidas por usuario: nao e fila de trabalho, mas o mesmo
  -- padrao (acumula calado). Limiar alto (500) para nao virar ruido.
  SELECT count(*), 0,
         COALESCE(round(EXTRACT(EPOCH FROM (now() - min(created_at))) / 3600.0, 1), 0),
         0
    INTO v_pend, v_falha, v_idade, v_max_att
    FROM public.notifications
   WHERE NOT COALESCE(is_read, false)
     AND NOT COALESCE(is_archived, false);

  fila := 'notifications_nao_lidas';
  pendentes := v_pend;
  falhas := 0;
  mais_antigo_horas := v_idade;
  tentativas_max := 0;
  estado := CASE WHEN v_pend > 500 THEN 'enchendo' ELSE 'ok' END;
  RETURN NEXT;
END;
$function$
