CREATE OR REPLACE FUNCTION public.retencao_limpar_cron_detalhes(p_prazo_dias integer DEFAULT 7)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'cron'
AS $function$
declare
  v_total integer := 0;
  v_lote integer;
begin
  loop
    delete from cron.job_run_details
     where ctid in (select ctid from cron.job_run_details
                     where end_time < now() - make_interval(days => p_prazo_dias)
                     limit 5000);
    get diagnostics v_lote = row_count;
    v_total := v_total + v_lote;
    exit when v_lote < 5000;
  end loop;

  insert into public.retencao_execucoes (classe, apagadas)
  values ('cron.job_run_details', v_total);
  return v_total;
end;
$function$
