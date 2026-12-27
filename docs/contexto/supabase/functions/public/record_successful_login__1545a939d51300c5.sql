CREATE OR REPLACE FUNCTION public.record_successful_login(p_email text, p_ip_address text DEFAULT NULL::text, p_user_agent text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  insert into public.login_attempts (email, ip_address, user_agent, success)
  values (lower(p_email), p_ip_address, p_user_agent, true);

  update public.account_lockouts
     set failed_attempts = 0, locked_until = null, updated_at = now()
   where email = lower(p_email) and (failed_attempts <> 0 or locked_until is not null);
end;
$function$
