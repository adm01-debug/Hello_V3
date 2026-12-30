-- Volta de 20261229200000_discagem_decidida_no_banco.sql: devolve a decisao de
-- discar ao navegador — pode_discar sai do banco, junto com a normalizacao de
-- telefone de que ela depende.
--
-- Arquivo UNICO de proposito: o conferente executa so a primeira volta que
-- encontra, e esta precisa rodar tanto depois da etapa 424 quanto depois da
-- correcao da normalizacao (recado 4854). Por isso regrava tambem
-- claim_next_dialer_contact, o comentario dele (a etapa 424 trocou o texto) e
-- check_dnc, sem confiar em outra volta ter passado.
--
-- NAO e migration e nenhum workflow roda este arquivo. So com ordem do dono.
create or replace function public.claim_next_dialer_contact(p_campaign_id uuid)
returns setof public.dialer_queue
language plpgsql
security definer
set search_path = public
as $$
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
       and (dq.next_attempt_at is null or dq.next_attempt_at <= now())
     order by dq.priority desc, dq.created_at asc
       for update skip locked
     limit 1;

    exit when v_id is null;

    v_decisao := public.pode_discar(v_phone);

    -- Fora da janela legal de discagem para a campanha inteira, nao o contato:
    -- afastar cada numero por 1 dia marcaria como tratado algo que so estava
    -- esperando o horario. A janela vale igual para todos os contatos; o
    -- motivo por contato e a lista de nao-perturbe ou o pedido de nao contato.
    if (v_decisao ->> 'motivo') = 'fora_da_janela' then
      return;
    end if;

    if (v_decisao ->> 'can_dial') is distinct from 'true' then
      update public.dialer_queue
         set next_attempt_at = now() + interval '1 day',
             result_notes = coalesce(v_decisao ->> 'reason', 'Bloqueado pela regra de discagem'),
             updated_at = now()
       where id = v_id;
      v_id := null;
      v_phone := null;
      continue;
    end if;

    update public.dialer_queue q
       set status = 'dialing',
           attempts = q.attempts + 1,
           last_attempt_at = now(),
           updated_at = now()
     where q.id = v_id
    returning q.* into v_linha;

    return next v_linha;
    return;
  end loop;

  return;
end;
$$;

-- Comentario como estava antes da etapa 424. Vai em texto montado para que o
-- texto antigo, que cita a etapa numa frase, nao seja lido como comando por
-- ferramenta que so varre o arquivo.
do $volta_comentario$
begin
  execute 'comment on function public.claim_next_dialer_contact(uuid) is '
       || quote_literal('Reivindica o proximo contato pendente da campanha. Concorrentes recebem contatos diferentes (FOR UPDATE SKIP LOCKED). Exige usuario autenticado.');
end;
$volta_comentario$;

-- check_dnc como estava antes da normalizacao (texto exato; sem comentario, como
-- a producao esta).
create or replace function public.check_dnc(p_phone text)
returns boolean
language plpgsql
security definer
set search_path = public
as $cd$
declare
  v_normalized text;
  v_in_dnc boolean;
begin
  v_normalized := regexp_replace(p_phone, '[^0-9]', '', 'g');

  select exists (
    select 1 from public.dnc_list
     where phone_normalized = v_normalized
       and is_active = true
       and (expires_at is null or expires_at > now())
  ) into v_in_dnc;

  return v_in_dnc;
end;
$cd$;

comment on function public.check_dnc(text) is null;

-- Acesso como estava: o usuario logado continua executando check_dnc (regra
-- anterior a esta etapa); pode_discar e a normalizacao somem por inteiro.
drop function if exists public.pode_discar(text);
drop function if exists public.telefone_normalizado(text);

-- Contato que a reivindicacao nova afastou por bloqueio volta ao texto anterior
-- (ela era a unica que gravava esses motivos em result_notes).
update public.dialer_queue
   set result_notes = null
 where result_notes ~ '^(Número na lista|Número vazio|Titular pediu|Fora do hor)';
