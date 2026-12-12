-- Etapa 320 - As 3 views de diagnostico do Postgres executavam como owner
-- (SECURITY DEFINER implicito, comportamento padrao antes do PG 15): o lint
-- `view_security_definer` do Supabase apontava 22/38 e continuava apontando
-- nestas tres mesmo depois do hardening de 20261122183000.
--
-- Causa medida em producao (2026-12-12):
--   * `index_usage` e `unused_indexes` nao nascem de nenhuma migration do repo;
--     foram criadas direto no banco. `20261125120000` chegou a fazer
--     `ALTER VIEW ... SET (security_invoker = true)`, mas rodou em 2026-11-25
--     13:29 e o guard `to_regclass` pulou as duas, que so existiam no banco real;
--   * `migration_status` nasce em `20250101000000_versioning.sql`, que foi
--     aplicado depois (2026-12-04 20:23) com `CREATE OR REPLACE VIEW` - isso
--     descarta as reloptions e derrubou o `security_invoker` que o ALTER anterior
--     tinha gravado. Por isso as tres aparecem hoje com `reloptions = NULL`.
--
-- Consequencia de negocio: enquanto rodam como owner elas ignoram grants/RLS das
-- tabelas base; um GRANT futuro para `authenticated` exporia estatistica de
-- indices e o ledger de migrations a qualquer usuario logado.
--
-- Correcao: criar as duas que faltam no repo (elimina o drift que faria o banco
-- novo divergir do real), fixar `security_invoker = true` nas tres e manter o
-- acesso restrito a `service_role`, como ja estava em producao.
-- Idempotente: reaplicavel quantas vezes for necessario.

DO $$
BEGIN
  IF to_regclass('public.index_usage') IS NULL THEN
    CREATE VIEW public.index_usage AS
    SELECT schemaname,
           relname AS tablename,
           indexrelname AS indexname,
           idx_scan AS index_scans,
           idx_tup_read AS tuples_read,
           idx_tup_fetch AS tuples_fetched,
           pg_size_pretty(pg_relation_size(indexrelid::regclass)) AS index_size
      FROM pg_stat_user_indexes
     ORDER BY idx_scan DESC;
  END IF;

  IF to_regclass('public.unused_indexes') IS NULL THEN
    CREATE VIEW public.unused_indexes AS
    SELECT schemaname,
           relname AS tablename,
           indexrelname AS indexname,
           idx_scan,
           pg_size_pretty(pg_relation_size(indexrelid::regclass)) AS index_size
      FROM pg_stat_user_indexes
     WHERE idx_scan = 0
       AND indexrelname NOT LIKE 'pk_%'
       AND indexrelname NOT LIKE '%_pkey'
     ORDER BY pg_relation_size(indexrelid::regclass) DESC;
  END IF;
END $$;

DO $$
BEGIN
  IF to_regclass('public.index_usage') IS NOT NULL THEN
    ALTER VIEW public.index_usage SET (security_invoker = true);
  END IF;
  IF to_regclass('public.unused_indexes') IS NOT NULL THEN
    ALTER VIEW public.unused_indexes SET (security_invoker = true);
  END IF;
  IF to_regclass('public.migration_status') IS NOT NULL THEN
    ALTER VIEW public.migration_status SET (security_invoker = true);
  END IF;
END $$;

DO $$
BEGIN
  IF to_regclass('public.index_usage') IS NOT NULL THEN
    REVOKE ALL ON public.index_usage FROM anon, authenticated;
    GRANT SELECT ON public.index_usage TO service_role;
  END IF;
  IF to_regclass('public.unused_indexes') IS NOT NULL THEN
    REVOKE ALL ON public.unused_indexes FROM anon, authenticated;
    GRANT SELECT ON public.unused_indexes TO service_role;
  END IF;
  IF to_regclass('public.migration_status') IS NOT NULL THEN
    REVOKE ALL ON public.migration_status FROM anon, authenticated;
    GRANT SELECT ON public.migration_status TO service_role;
  END IF;
END $$;
