CREATE OR REPLACE FUNCTION public.login_rede_conhecida(p_email text, p_rede text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  -- Sem saber de onde veio, todos pareceriam estar no mesmo lugar.
  select p_rede not in ('desconhecido', '0.0.0.0') and exists (
    select 1 from public.login_attempts a
     where a.email = p_email and a.success and a.created_at > clock_timestamp() - interval '30 days'
       and coalesce(a.rede, public.login_rede(a.ip_address)) = p_rede);
$function$
