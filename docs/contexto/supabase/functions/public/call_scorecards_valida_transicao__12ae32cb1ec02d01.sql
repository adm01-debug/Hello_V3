CREATE OR REPLACE FUNCTION public.call_scorecards_valida_transicao()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;

  -- Envio pelo avaliado. INSERT ja nasce draft (default) e nao passa por aqui.
  IF NEW.status = 'submitted' AND (TG_OP = 'INSERT' OR OLD.status = 'draft') THEN
    RETURN NEW;
  END IF;

  IF NOT public.is_admin_or_supervisor() THEN
    RAISE EXCEPTION 'Somente supervisor ou admin altera uma avaliacao ja enviada'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$function$
