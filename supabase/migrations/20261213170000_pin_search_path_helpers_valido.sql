SET client_min_messages TO warning;

-- Etapa 329: fecha o ultimo `function_search_path_mutable` que sobrou.
--
-- A 20261213150000 ja fixa search_path em apply_migration, rollback_migration,
-- update_saved_filters_updated_at e ensure_single_default_filter, e tenta o mesmo em
-- helpers.notification_source_type_valido -- mas com a assinatura errada:
--   to_regprocedure('helpers.notification_source_type_valido()')  -> NULL
-- A funcao real recebe um parametro (medido em producao, cfmlmcdyjuotqobjapng,
-- 2026-12-12):
--   helpers.notification_source_type_valido(valor text)
-- Logo aquele EXECUTE nunca rodava e o advisor `security` continuava contando 5
-- funcoes com search_path mutavel depois do apply da 20261213150000.
--
-- Funcao SECURITY INVOKER, entao o search_path dela e o de quem chama: fixar em
-- `helpers, public, pg_temp` mantem a resolucao atual (o corpo referencia os tipos e
-- helpers por nome) e tira o nome implicito do caminho. Idempotente:
-- ALTER ... SET search_path sobrescreve o valor anterior.
--
-- Reverter:
--   ALTER FUNCTION helpers.notification_source_type_valido(text) RESET search_path;

DO $$
BEGIN
  IF to_regprocedure('helpers.notification_source_type_valido(text)') IS NOT NULL THEN
    EXECUTE 'ALTER FUNCTION helpers.notification_source_type_valido(text) SET search_path = helpers, public, pg_temp';
  END IF;
END $$;
