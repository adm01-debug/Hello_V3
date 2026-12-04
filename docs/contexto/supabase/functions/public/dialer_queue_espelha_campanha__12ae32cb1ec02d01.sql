CREATE OR REPLACE FUNCTION public.dialer_queue_espelha_campanha()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_status_campanha text;
BEGIN
  v_status_campanha := CASE NEW.status
    WHEN 'pending'   THEN 'active'
    WHEN 'dialing'   THEN 'active'
    WHEN 'skipped'   THEN 'active'
    WHEN 'failed'    THEN 'active'
    WHEN 'completed' THEN 'completed'
    ELSE NULL
  END;

  -- So mexe na campanha quando ela esta sendo discada: campanha pausada pelo operador continua pausada.
  UPDATE public.dialer_campaigns
     SET status = v_status_campanha,
         updated_at = now()
   WHERE id = NEW.campaign_id
     AND v_status_campanha IS NOT NULL
     AND status IN ('active','pending','completed');

  RETURN NEW;
END;
$function$
