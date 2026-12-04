CREATE OR REPLACE FUNCTION public.hold_events_orfaos()
 RETURNS TABLE(sem_sessao bigint, sem_fim bigint, sem_sessao_e_fim bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select count(*) filter (where call_session_id is null),
         count(*) filter (where ended_at is null),
         count(*) filter (where call_session_id is null and ended_at is null)
    from public.hold_events;
$function$
