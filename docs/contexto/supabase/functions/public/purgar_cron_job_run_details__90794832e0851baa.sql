CREATE OR REPLACE FUNCTION public.purgar_cron_job_run_details(p_dias integer DEFAULT 30)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  v_n integer;
BEGIN
  DELETE FROM cron.job_run_details
   WHERE end_time < now() - make_interval(days => p_dias);
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN v_n;
END;
$function$
