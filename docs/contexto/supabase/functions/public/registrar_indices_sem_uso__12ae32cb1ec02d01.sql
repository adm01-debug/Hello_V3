CREATE OR REPLACE FUNCTION public.registrar_indices_sem_uso()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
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
$function$
