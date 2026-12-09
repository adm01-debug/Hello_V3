CREATE OR REPLACE FUNCTION public.registrar_mudanca_status_agente()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.agent_status_history (agent_id, agent_name, status, source)
  VALUES (NEW.id, NEW.name, NEW.status, 'gatilho');

  RETURN NEW;
END;
$function$
