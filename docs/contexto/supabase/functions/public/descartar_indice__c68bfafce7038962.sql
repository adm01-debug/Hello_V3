CREATE OR REPLACE FUNCTION public.descartar_indice(p_indice text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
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
$function$
