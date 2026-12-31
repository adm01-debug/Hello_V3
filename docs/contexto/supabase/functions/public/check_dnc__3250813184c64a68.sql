CREATE OR REPLACE FUNCTION public.check_dnc(p_phone text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_in_dnc boolean;
begin
  select exists (
    select 1 from public.dnc_list
     where public.telefone_normalizado(phone_normalized) = public.telefone_normalizado(p_phone)
       and is_active = true
       and (expires_at is null or expires_at > now())
  ) into v_in_dnc;

  return v_in_dnc;
end;
$function$
