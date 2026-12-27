CREATE OR REPLACE FUNCTION public.purge_webhook_inbox(p_dias integer DEFAULT 30)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  raise exception 'purge_webhook_inbox: evento recebido nao se apaga (regra do dono)' using errcode = '0A000';
end;
$function$
