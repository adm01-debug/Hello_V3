CREATE OR REPLACE FUNCTION public.check_calling_hours(p_region_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  declare
    v_tz text;
  begin
    select c.timezone into v_tz
      from public.calling_hours_config c
     where c.region_code = p_region_code and c.is_active = true;
    if v_tz is null then
      select c.timezone into v_tz
        from public.calling_hours_config c
       where c.region_code = 'BR' and c.is_active = true;
    end if;
    if v_tz is null then
      v_tz := 'America/Sao_Paulo';
    end if;

    return public.check_calling_hours(
             p_region_code,
             (now() at time zone v_tz)::date,
             (now() at time zone v_tz)::time);
  end;
$function$
