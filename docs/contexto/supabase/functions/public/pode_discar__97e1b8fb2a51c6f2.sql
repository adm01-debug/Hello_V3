CREATE OR REPLACE FUNCTION public.pode_discar(p_phone text, p_agora timestamp with time zone DEFAULT now())
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_norm text;
  v_dnc boolean;
  v_optout boolean;
  v_hours jsonb;
  v_tz text;
begin
  v_norm := public.telefone_normalizado(p_phone);

  if v_norm = '' then
    return jsonb_build_object('can_dial', false, 'emergency', false, 'reason', 'Número vazio',
                              'motivo', 'vazio');
  end if;

  -- Servicos publicos de emergencia: nunca passam por lista nem por horario.
  if v_norm in ('190', '191', '192', '193') then
    return jsonb_build_object('can_dial', true, 'emergency', true, 'reason', null);
  end if;

  v_dnc := public.check_dnc(v_norm);
  if v_dnc then
    return jsonb_build_object('can_dial', false, 'emergency', false,
                              'reason', 'Número na lista de não-perturbe (DNC)',
                              'motivo', 'dnc');
  end if;

  select exists (
    select 1
      from public.consent_records cr
     where public.telefone_normalizado(cr.phone) = v_norm
       and cr.channel = 'voice'
       and cr.granted = false
       and cr.revoked_at is not null
  ) into v_optout;

  if v_optout then
    return jsonb_build_object('can_dial', false, 'emergency', false,
                              'reason', 'Titular pediu para não receber ligação',
                              'motivo', 'opt_out');
  end if;

  begin
    select coalesce(
             (select timezone from public.calling_hours_config
               where region_code = 'BR' and is_active = true),
             'America/Sao_Paulo') into v_tz;
    v_hours := public.check_calling_hours(
                 'BR',
                 (p_agora at time zone v_tz)::date,
                 (p_agora at time zone v_tz)::time);
  exception when others then
    v_hours := null;
  end;

  if v_hours is null or (v_hours ->> 'can_call') is distinct from 'true' then
    return jsonb_build_object('can_dial', false, 'emergency', false,
                              'reason', coalesce(v_hours ->> 'reason', 'Fora do horário legal de discagem'),
                              'motivo', 'fora_da_janela');
  end if;

  return jsonb_build_object('can_dial', true, 'emergency', false, 'reason', null,
                            'motivo', null);
end;
$function$
