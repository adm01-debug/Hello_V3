CREATE OR REPLACE FUNCTION public.claim_next_dialer_contact(p_campaign_id uuid, p_agora timestamp with time zone DEFAULT now())
 RETURNS SETOF dialer_queue
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_id uuid;
  v_phone text;
  v_decisao jsonb;
  v_voltas int := 0;
  v_linha public.dialer_queue;
begin
  if auth.uid() is null then
    return;
  end if;

  -- Percorre os pendentes na ordem de prioridade. O que nao pode receber a
  -- chamada sai da vez (next_attempt_at) e o proximo e avaliado, para um
  -- numero bloqueado no topo da fila nao travar a campanha inteira.
  loop
    v_voltas := v_voltas + 1;
    exit when v_voltas > 50;

    select dq.id, dq.phone
      into v_id, v_phone
      from public.dialer_queue dq
     where dq.campaign_id = p_campaign_id
       and dq.status = 'pending'
       and (dq.next_attempt_at is null or dq.next_attempt_at <= p_agora)
     order by dq.priority desc, dq.created_at asc
       for update skip locked
     limit 1;

    exit when v_id is null;

    v_decisao := public.pode_discar(v_phone, p_agora);

    -- Fora da janela legal de discagem para a campanha inteira, nao o contato:
    -- afastar cada numero por 1 dia marcaria como tratado algo que so estava
    -- esperando o horario. A janela vale igual para todos os contatos; o
    -- motivo por contato e a lista de nao-perturbe ou o pedido de nao contato.
    if (v_decisao ->> 'motivo') = 'fora_da_janela' then
      return;
    end if;

    if (v_decisao ->> 'can_dial') is distinct from 'true' then
      update public.dialer_queue
         set next_attempt_at = p_agora + interval '1 day',
             result_notes = coalesce(v_decisao ->> 'reason', 'Bloqueado pela regra de discagem'),
             updated_at = p_agora
       where id = v_id;
      v_id := null;
      v_phone := null;
      continue;
    end if;

    update public.dialer_queue q
       set status = 'dialing',
           attempts = q.attempts + 1,
           last_attempt_at = p_agora,
           updated_at = p_agora
     where q.id = v_id
    returning q.* into v_linha;

    return next v_linha;
    return;
  end loop;

  return;
end;
$function$
