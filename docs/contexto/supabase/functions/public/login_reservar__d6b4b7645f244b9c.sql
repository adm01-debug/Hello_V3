CREATE OR REPLACE FUNCTION public.login_reservar(p_email text, p_endereco text, p_navegador text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_email    constant text := lower(trim(p_email));
  v_rede     constant text := public.login_rede(p_endereco);
  v_situacao jsonb;
  v_reserva  uuid;
begin
  -- Sempre nesta ordem, endereco e depois conta: duas reservas nunca se esperam em circulo.
  perform pg_advisory_xact_lock(hashtextextended('login:rede:' || v_rede, 0));
  perform pg_advisory_xact_lock(hashtextextended('login:conta:' || v_email, 0));

  v_situacao := public.login_situacao(v_email, p_endereco);
  if (v_situacao ->> 'locked')::boolean then
    return v_situacao || jsonb_build_object('permitido', false);
  end if;
  if (select count(*) from public.login_attempts a
       where a.rede = v_rede and not a.success and a.situacao is distinct from 'indisponivel'
         and a.created_at > clock_timestamp() - interval '15 minutes') >= 30
     and not public.login_rede_conhecida(v_email, v_rede) then
    return v_situacao || jsonb_build_object('permitido', false, 'motivo', 'endereco');
  end if;

  -- A hora da reserva, e nao a do inicio da transacao: quem esperou a trava entra na ordem em que passou.
  insert into public.login_attempts (email, ip_address, rede, user_agent, success, situacao, created_at)
  values (v_email, p_endereco, v_rede, left(p_navegador, 500), false, 'conferindo', clock_timestamp())
  returning id into v_reserva;
  return jsonb_build_object('permitido', true, 'reserva', v_reserva);
end;
$function$
