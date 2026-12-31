CREATE OR REPLACE FUNCTION public.check_calling_hours(p_region_code text, p_data date, p_hora time without time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_config record;
  v_current_time time := p_hora;
  v_current_date date := p_data;
  v_current_dow integer := extract(dow from p_data);
  v_is_holiday boolean;
  v_can_call boolean := false;
  v_reason text;
begin
  select * into v_config
    from public.calling_hours_config
   where region_code = p_region_code and is_active = true;

  if not found then
    select * into v_config
      from public.calling_hours_config
     where region_code = 'BR' and is_active = true;
  end if;

  if not found then
    return jsonb_build_object(
      'can_call', false,
      'reason', 'Sem configuração de horário para a região — discagem bloqueada por segurança'
    );
  end if;

  select exists (
    select 1 from public.holidays h
     where (
         h.region_code = v_config.region_code
         or (h.region_code is null and h.is_national)
       )
       and (
         h.date = v_current_date
         or (h.recurring and extract(month from h.date) = extract(month from v_current_date)
                         and extract(day from h.date) = extract(day from v_current_date))
       )
  ) into v_is_holiday;

  if v_is_holiday and not v_config.holidays_allowed then
    return jsonb_build_object(
      'can_call', false,
      'reason', 'Hoje é feriado — ligações não permitidas'
    );
  end if;

  case v_current_dow
    when 0 then
      if v_config.sunday_allowed and v_config.sunday_start is not null then
        v_can_call := v_current_time between v_config.sunday_start and v_config.sunday_end;
        v_reason := 'Domingo: ' || v_config.sunday_start || ' às ' || v_config.sunday_end;
      else
        v_can_call := false;
        v_reason := 'Ligações não permitidas aos domingos';
      end if;
    when 6 then
      if v_config.saturday_start is not null then
        v_can_call := v_current_time between v_config.saturday_start and v_config.saturday_end;
        v_reason := 'Sábado: ' || v_config.saturday_start || ' às ' || v_config.saturday_end;
      else
        v_can_call := false;
        v_reason := 'Ligações não permitidas aos sábados';
      end if;
    else
      v_can_call := v_current_time between v_config.weekday_start and v_config.weekday_end;
      v_reason := 'Dias úteis: ' || v_config.weekday_start || ' às ' || v_config.weekday_end;
  end case;

  return jsonb_build_object(
    'can_call', v_can_call,
    'reason', v_reason,
    'current_time', v_current_time,
    'timezone', v_config.timezone,
    'day_of_week', v_current_dow
  );
end;
$function$
