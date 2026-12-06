-- Etapa 294 (A-103) — Índices que nunca foram usados, medidos na origem certa.
--
-- Medido em 2026-12-05 pela RPC `unused_indexes` (pg_stat_user_indexes, o mesmo
-- contador que o Supabase usa no relatório de performance, resetado no último
-- restart): 296 índices com `idx_scan = 0`, dos quais 165 foram criados por
-- migrations deste repositório — 4,7 MB no total.
--
-- Por que não apagar agora: `idx_scan = 0` desde o último restart **não**
-- significa nunca usado. Os índices que esta própria auditoria criou nas etapas
-- 241-243 também estão em 0 — nasceram depois de quase todo o tráfego já ter
-- sido coletado, e a operação ainda tem 101 chamadas em `call_sessions`. Apagar
-- pelo contador agora derrubaria justamente o que a auditoria acabou de
-- construir e forçaria recriação sob carga (lock). O caminho é o que o plano
-- prescreve para dado de baixa confiança: descartar e recriar depois de uma
-- janela cheia de uso, se continuar em 0.
--
-- Esta migration deixa o procedimento no banco, reversível e auditável:
--   * `registrar_indices_sem_uso()` grava o retrato do dia em `index_drop_audit`;
--   * `descartar_indice(p_indice text)` só aceita índice já registrado (ou seja,
--     medido como sem uso) e guarda o DDL de recriação.
-- Nada é apagado nesta migration.

CREATE OR REPLACE FUNCTION public.registrar_indices_sem_uso()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_n integer := 0;
  v_medidos text[];
BEGIN
  SELECT coalesce(array_agg(u.indexname), '{}') INTO v_medidos
    FROM public.unused_indexes u
   WHERE u.schemaname = 'public';

  INSERT INTO public.index_drop_audit (index_name, table_name, sql_generated, action, admin_email)
  SELECT u.indexname,
         u.tablename,
         format('DROP INDEX IF EXISTS public.%I; -- recriar se voltar a ser usado', u.indexname),
         'copy',
         'etapa-294'
    FROM public.unused_indexes u
   WHERE u.schemaname = 'public'
     AND NOT EXISTS (
       SELECT 1 FROM public.index_drop_audit a
        WHERE a.index_name = u.indexname
          AND a.admin_email = 'etapa-294');

  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN v_n;
END;
$$;

CREATE OR REPLACE FUNCTION public.descartar_indice(p_indice text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_ddl text;
  v_medido boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.index_drop_audit a
     WHERE a.index_name = p_indice AND a.admin_email = 'etapa-294'
  ) INTO v_medido;

  IF NOT v_medido THEN
    RAISE EXCEPTION 'indice % nunca foi medido como sem uso; rode registrar_indices_sem_uso() antes', p_indice;
  END IF;

  IF to_regclass(format('public.%I', p_indice)) IS NULL THEN
    RAISE EXCEPTION 'indice % nao existe', p_indice;
  END IF;

  SELECT pg_get_indexdef(format('public.%I', p_indice)::regclass) INTO v_ddl;

  EXECUTE format('DROP INDEX IF EXISTS public.%I', p_indice);

  UPDATE public.index_drop_audit
     SET action = 'execute',
         sql_generated = sql_generated || E'\n-- DDL de recriacao: ' || v_ddl
   WHERE index_name = p_indice AND admin_email = 'etapa-294';

  RETURN v_ddl;
END;
$$;

REVOKE ALL ON FUNCTION public.registrar_indices_sem_uso() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.descartar_indice(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.registrar_indices_sem_uso() TO service_role;
GRANT EXECUTE ON FUNCTION public.descartar_indice(text) TO service_role;

COMMENT ON FUNCTION public.descartar_indice(text) IS
  'Etapa 294: derruba indice medido como sem uso e guarda o DDL para recriar. Nunca aceita indice nao medido.';
