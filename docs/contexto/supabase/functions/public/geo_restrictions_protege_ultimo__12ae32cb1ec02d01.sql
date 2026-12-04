CREATE OR REPLACE FUNCTION public.geo_restrictions_protege_ultimo()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_mode text;
  v_enabled boolean;
BEGIN
  SELECT mode, enabled INTO v_mode, v_enabled FROM public.geo_settings LIMIT 1;
  IF v_enabled IS NOT TRUE THEN
    RETURN OLD;
  END IF;
  IF OLD.restriction_type <> (CASE WHEN v_mode = 'blocklist' THEN 'blocked' ELSE 'allowed' END) THEN
    RETURN OLD;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.geo_restrictions
    WHERE restriction_type = OLD.restriction_type AND id <> OLD.id
  ) THEN
    RAISE EXCEPTION 'Desligue o bloqueio geografico antes de remover o ultimo pais da lista'
      USING ERRCODE = '23514';
  END IF;
  RETURN OLD;
END;
$function$
