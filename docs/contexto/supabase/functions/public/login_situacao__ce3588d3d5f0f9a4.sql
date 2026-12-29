CREATE OR REPLACE FUNCTION public.login_situacao(p_email text, p_endereco text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_email    constant text := lower(trim(p_email));
  v_rede     constant text := public.login_rede(p_endereco);
  v_agora    constant timestamptz := clock_timestamp();
  v_par      integer;
  v_par_fim  timestamptz;
  v_conta    integer;
  v_conta_fim timestamptz;
  v_fim      timestamptz;
begin
  -- Conta + endereco: desde o ultimo acerto dali.
  select count(*), max(a.created_at) into v_par, v_par_fim
    from public.login_attempts a
   where a.email = v_email and a.rede = v_rede
     and not a.success and a.situacao is distinct from 'indisponivel'
     and a.created_at > greatest(v_agora - interval '24 hours', coalesce((
       select max(c.created_at) from public.login_attempts c
        where c.email = v_email and c.rede = v_rede and c.success), '-infinity'));
  v_par_fim := case when v_par >= 5 then v_par_fim + least(power(2, least(v_par - 5, 10)), 30) * interval '1 minute' end;

  -- Conta, de qualquer endereco: libera quando o vigesimo erro mais recente sai da janela.
  select count(*), min(x.created_at) filter (where x.ordem = 20) + interval '15 minutes' into v_conta, v_conta_fim
    from (select a.created_at, row_number() over (order by a.created_at desc) as ordem
            from public.login_attempts a
           where a.email = v_email and not a.success and a.situacao is distinct from 'indisponivel' and a.created_at > v_agora - interval '15 minutes') x;

  if public.login_rede_conhecida(v_email, v_rede) then
    v_conta := 0; v_conta_fim := null;
  end if;

  v_fim := greatest(v_par_fim, v_conta_fim);
  if v_fim > v_agora then
    return jsonb_build_object('locked', true, 'attempts', v_par, 'locked_until', v_fim,
      'remaining_seconds', greatest(ceil(extract(epoch from v_fim - v_agora))::integer, 1),
      'motivo', case when v_conta_fim > v_agora then 'conta' else 'conta_e_endereco' end);
  end if;
  return jsonb_build_object('locked', false, 'attempts', v_par, 'remaining_attempts', greatest(least(5 - v_par, 20 - v_conta), 1));
end;
$function$
