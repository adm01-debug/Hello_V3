CREATE OR REPLACE FUNCTION public.purge_webhook_inbox(p_dias integer DEFAULT 30)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
