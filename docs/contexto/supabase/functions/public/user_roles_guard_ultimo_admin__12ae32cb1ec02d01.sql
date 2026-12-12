CREATE OR REPLACE FUNCTION public.user_roles_guard_ultimo_admin()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_era_admin boolean;
  v_continua_admin boolean := false;
  v_restantes integer;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_era_admin := OLD.role = 'admin'
      AND OLD.is_active IS NOT FALSE
      AND (OLD.expires_at IS NULL OR OLD.expires_at > now());
  ELSE
    v_era_admin := OLD.role = 'admin'
      AND OLD.is_active IS NOT FALSE
      AND (OLD.expires_at IS NULL OR OLD.expires_at > now());
    v_continua_admin := NEW.role = 'admin'
      AND NEW.is_active IS NOT FALSE
      AND (NEW.expires_at IS NULL OR NEW.expires_at > now());
  END IF;

  -- Mudanca que nao tira um admin ativo, ou que mantem o mesmo usuario admin
  -- ativo (ex.: trocar granted_by), nao precisa de contagem.
  IF NOT v_era_admin OR v_continua_admin THEN
    RETURN CASE TG_OP WHEN 'DELETE' THEN OLD ELSE NEW END;
  END IF;

  SELECT count(*) INTO v_restantes
    FROM public.user_roles
   WHERE role = 'admin'
     AND is_active IS NOT FALSE
     AND (expires_at IS NULL OR expires_at > now())
     AND user_id <> OLD.user_id;

  IF v_restantes = 0 THEN
    RAISE EXCEPTION 'Nao e possivel remover o ultimo administrador ativo'
      USING ERRCODE = '23514',
            HINT = 'Conceda o papel admin a outro usuario antes de remover este.';
  END IF;

  RETURN CASE TG_OP WHEN 'DELETE' THEN OLD ELSE NEW END;
END;
$function$
