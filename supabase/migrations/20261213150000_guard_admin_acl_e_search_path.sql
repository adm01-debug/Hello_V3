SET client_min_messages TO warning;

-- Etapa 324: fecha o EXECUTE que sobrou aberto na funcao do guard do ultimo admin.
--
-- Medido em producao (cfmlmcdyjuotqobjapng) em 2026-12-13 por pg_proc.proacl:
--   user_roles_guard_ultimo_admin() ->
--     {=X/postgres, postgres=X/postgres, authenticated=X/postgres, service_role=X/postgres}
-- O `=X/postgres` e o grant implicito de PUBLIC. O advisor `security` apontava a
-- funcao como `anon_security_definer_function_executable`:
--   "Function public.user_roles_guard_ultimo_admin() can be executed by the `anon`
--    role as a SECURITY DEFINER function via /rest/v1/rpc".
-- Ou seja: qualquer visitante sem login alcancava o endpoint RPC de uma funcao
-- SECURITY DEFINER de gatilho. A 20261210180000 fechou esse padrao em
-- recalc_hold_time_from_events e webhook_inbox_touch, mas esta funcao nasceu depois
-- (20261212120000) sem o mesmo tratamento.
--
-- Funcao de gatilho nao precisa de EXECUTE para ninguem: o trigger roda como o dono
-- da tabela. Sem grant na funcao, o guard continua valendo para UI, RPC, SQL editor
-- e service_role -- o comportamento nao muda, so some a superficie de anon.
--
-- Idempotente: REVOKE de privilegio inexistente e no-op.
-- Reverter:
--   GRANT EXECUTE ON FUNCTION public.user_roles_guard_ultimo_admin() TO PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.user_roles_guard_ultimo_admin() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.user_roles_guard_ultimo_admin() TO service_role;

-- As funcoes internas abaixo nasceram sem `SET search_path` (advisor
-- `function_search_path_mutable`). Todas sao SECURITY INVOKER e so service_role tem
-- EXECUTE, mas search_path implicito resolve nome por quem chama: fixar fecha a
-- superficie e nao muda comportamento. Checadas com to_regprocedure para o arquivo
-- continuar aplicavel num banco que nao tenha alguma delas.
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
