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

-- Funcao de gatilho nao precisa de EXECUTE para ninguem: o trigger roda como o
-- dono da tabela. Medido em producao em 2026-12-13 (pg_proc.proacl):
--   {=X/postgres, postgres=X/postgres, authenticated=X/postgres, service_role=X/postgres}
-- O `=X` e o grant implicito de PUBLIC, com que toda funcao nasce; o advisor
-- apontava a funcao como executavel por `anon` via /rest/v1/rpc. Mesmo tratamento
-- dado a recalc_hold_time_from_events/webhook_inbox_touch em 20261210180000.
REVOKE ALL ON FUNCTION public.user_roles_guard_ultimo_admin() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.user_roles_guard_ultimo_admin() TO service_role;

-- As quatro funcoes internas abaixo nasceram sem `SET search_path` (advisor
-- `function_search_path_mutable`). Todas sao SECURITY INVOKER e so service_role
-- tem EXECUTE, mas search_path implicito resolve nome por quem chama: fixar
-- fecha a superficie e nao muda comportamento. Checadas com to_regprocedure para
-- o arquivo continuar aplicavel em banco descartavel que nao as tenha.
DO $$
BEGIN
  IF to_regprocedure('public.apply_migration(character varying, character varying, character varying)') IS NOT NULL THEN
    EXECUTE 'ALTER FUNCTION public.apply_migration(character varying, character varying, character varying) SET search_path = public, pg_temp';
  END IF;
  IF to_regprocedure('public.rollback_migration(character varying, text)') IS NOT NULL THEN
    EXECUTE 'ALTER FUNCTION public.rollback_migration(character varying, text) SET search_path = public, pg_temp';
  END IF;
  IF to_regprocedure('public.update_saved_filters_updated_at()') IS NOT NULL THEN
    EXECUTE 'ALTER FUNCTION public.update_saved_filters_updated_at() SET search_path = public, pg_temp';
  END IF;
  IF to_regprocedure('public.ensure_single_default_filter()') IS NOT NULL THEN
    EXECUTE 'ALTER FUNCTION public.ensure_single_default_filter() SET search_path = public, pg_temp';
  END IF;
  IF to_regprocedure('helpers.notification_source_type_valido()') IS NOT NULL THEN
    EXECUTE 'ALTER FUNCTION helpers.notification_source_type_valido() SET search_path = helpers, public, pg_temp';
  END IF;
END $$;

DROP TRIGGER IF EXISTS trg_user_roles_guard_ultimo_admin ON public.user_roles;
CREATE TRIGGER trg_user_roles_guard_ultimo_admin
  BEFORE DELETE OR UPDATE OF role, is_active, expires_at ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.user_roles_guard_ultimo_admin();
