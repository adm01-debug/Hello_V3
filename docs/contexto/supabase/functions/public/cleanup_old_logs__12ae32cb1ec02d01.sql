CREATE OR REPLACE FUNCTION public.cleanup_old_logs()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  delete from public.performance_metrics where created_at < now() - interval '30 days';
  -- O pedido bloqueado e registro de seguranca: fica.
  delete from public.rate_limit_logs where created_at < now() - interval '7 days' and is_blocked is not true;
end;
$function$
