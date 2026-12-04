CREATE OR REPLACE FUNCTION public.geo_settings_exige_lista()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.enabled IS TRUE THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.geo_restrictions
      WHERE restriction_type = CASE WHEN NEW.mode = 'blocklist' THEN 'blocked' ELSE 'allowed' END
    ) THEN
      RAISE EXCEPTION 'Ative o bloqueio geografico so depois de cadastrar ao menos um pais na lista do modo'
        USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$
