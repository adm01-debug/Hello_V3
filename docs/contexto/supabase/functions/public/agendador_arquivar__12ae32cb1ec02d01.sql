CREATE OR REPLACE FUNCTION public.agendador_arquivar()
 RETURNS bigint
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with sairam as (
    delete from cron.job_run_details
     where start_time < date_trunc('day', now() - interval '30 days', 'UTC')
    returning jobid, runid, job_pid, database, username, command, status, return_message, start_time, end_time
  ), entraram as (
    insert into public.agendador_historico (dia, jobid, database, username, command, status, return_message,
                                            quantidade, runids, pids, inicios, fins)
    select (s.start_time at time zone 'UTC')::date, s.jobid, s.database, s.username, s.command, s.status, s.return_message,
           count(*), array_agg(s.runid order by s.runid), array_agg(s.job_pid order by s.runid),
           array_agg(s.start_time order by s.runid), array_agg(s.end_time order by s.runid)
      from sairam s
     group by 1, 2, 3, 4, 5, 6, 7
    returning quantidade
  )
  select coalesce(sum(quantidade), 0)::bigint from entraram;
$function$
