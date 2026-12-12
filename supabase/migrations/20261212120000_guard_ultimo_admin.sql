-- Etapa 235 (achado R14/S8-lastadmin): nada impedia remover o ultimo admin ativo
-- de public.user_roles. Um DELETE/UPDATE acidental derrubava o sistema inteiro
-- para o patamar de "ninguem consegue aprovar nada", sem caminho de volta pela UI
-- (recriar o papel exige justamente ser admin).
--
-- Medido em producao em 2026-12-11: 4 admins ativos, nenhum guard no banco.
-- O guard aqui e de BANCO, nao de UI: vale para a tela, para RPC, para o SQL
-- editor e para qualquer service_role. DELETE em cascata de auth.users nao passa
-- por este trigger (o cascade e do lado de auth.users), por isso a contagem
-- ignora o usuario que esta saindo.
--
-- Admin "ativo" = role 'admin' AND is_active IS NOT FALSE AND (expires_at IS NULL
-- OR expires_at > now()) -- o mesmo criterio que requireRole usa para autorizar.

CREATE OR REPLACE FUNCTION public.user_roles_guard_ultimo_admin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;

COMMENT ON FUNCTION public.user_roles_guard_ultimo_admin() IS
  'Etapa 235: bloqueia DELETE/UPDATE que deixaria public.user_roles sem nenhum admin ativo.';

DROP TRIGGER IF EXISTS trg_user_roles_guard_ultimo_admin ON public.user_roles;
CREATE TRIGGER trg_user_roles_guard_ultimo_admin
  BEFORE DELETE OR UPDATE OF role, is_active, expires_at ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.user_roles_guard_ultimo_admin();
