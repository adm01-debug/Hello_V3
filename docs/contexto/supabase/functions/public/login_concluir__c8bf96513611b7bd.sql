CREATE OR REPLACE FUNCTION public.login_concluir(p_reserva uuid, p_situacao text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_linha    public.login_attempts;
  v_situacao jsonb;
begin
  if p_situacao is null or p_situacao not in ('certa', 'errada', 'indisponivel') then
    raise exception 'situacao invalida: %', p_situacao using errcode = '22023';
  end if;
  update public.login_attempts set situacao = p_situacao, success = (p_situacao = 'certa')
   where id = p_reserva and situacao = 'conferindo'
  returning * into v_linha;
  if not found then
    raise exception 'reserva inexistente ou ja concluida' using errcode = 'P0002';
  end if;

  v_situacao := public.login_situacao(v_linha.email, v_linha.ip_address);
  if v_situacao ->> 'motivo' = 'conta' then
    insert into public.account_lockouts (email, failed_attempts, locked_until, last_failed_at)
    values (v_linha.email, 20, (v_situacao ->> 'locked_until')::timestamptz, now())
    on conflict (email) do update
      set failed_attempts = excluded.failed_attempts, locked_until = excluded.locked_until, last_failed_at = now();
  end if;
  return v_situacao;
end;
$function$
