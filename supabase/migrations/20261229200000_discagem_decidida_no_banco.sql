-- Etapa 424: a decisao de discar passa a ser tomada no banco.
--
-- Antes: `checkDialingGate` (src/lib/dialer/dialing-gate.ts) consultava
-- `check-dnc` e `check-calling-hours` no NAVEGADOR, antes de chamar
-- `claim_next_dialer_contact`. Quem chamasse a funcao direto — navegador
-- modificado, script com a sessao do atendente ou outra integracao — recebia o
-- contato sem que a lista de nao-perturbe e a janela legal fossem olhadas.
--
-- Agora: a propria reivindicacao recusa entregar contato que nao pode receber a
-- chamada. A regra fica num lugar so, `public.pode_discar(phone)`, usada pelas
-- funcoes de fila e disponivel para qualquer outro caminho que venha a discar.
--
-- Recusa por: lista de nao-perturbe ativa, numero que pediu para nao receber
-- (`consent_records` com granted = false e revogado) e fora da janela legal.
-- Numero de emergencia (190/191/192/193) passa direto, como no navegador.
--
-- Fail-closed: se a janela legal nao puder ser lida, a resposta e "nao pode".
-- A recusa devolve o motivo em `motivo` (vazio, dnc, opt_out, fora_da_janela):
-- e o que permite tratar diferente um numero bloqueado (sai da vez) de uma
-- campanha inteira fora do horario (espera o horario, sem mexer na fila).
-- Contato recusado NAO e descartado: continua `pending` com `next_attempt_at`
-- empurrado, para a campanha nao perder o contato e ele sair na proxima rodada.

-- Normalizacao UNICA de telefone (recado 4854): tira tudo que nao e digito e,
-- quando sobram 10 ou 11 digitos, tira o 55 do pais. Assim a lista de
-- nao-perturbe cadastrada com 55 e o numero discado sem 55 (ou o contrario)
-- comparam iguais — antes eram comparados por texto exato e a pessoa era
-- chamada mesmo tendo pedido para nao receber ligacao. Numero de emergencia
-- (190/191/192/193) e numero internacional que nao seja 55 ficam como estao.
create or replace function public.telefone_normalizado(p_phone text)
returns text
language sql
immutable
set search_path = public
as $fn$
  with d as (
    select regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g') as n
  )
  select case
           when n in ('190', '191', '192', '193') then n
           when length(n) in (12, 13) and left(n, 2) = '55' then substr(n, 3)
           else n
         end
    from d;
$fn$;

comment on function public.telefone_normalizado(text) is
  'Etapa 424: normaliza telefone para comparar lista de nao-perturbe e pedido de nao contato: so digitos, sem o 55 do pais quando sobram 10 ou 11 digitos. Emergencia fica como esta.';

revoke all on function public.telefone_normalizado(text) from public, anon;
grant execute on function public.telefone_normalizado(text) to authenticated, service_role;

-- Lista de nao-perturbe: mesma normalizacao dos dois lados (lista e pedido).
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
  v_normalized := public.telefone_normalizado(p_phone);

  select exists (
    select 1 from public.dnc_list
     where public.telefone_normalizado(phone_normalized) = v_normalized
       and is_active = true
       and (expires_at is null or expires_at > now())
  ) into v_in_dnc;

  return v_in_dnc;
end;
$cd$;

revoke all on function public.check_dnc(text) from public, anon;
grant execute on function public.check_dnc(text) to authenticated, service_role;

create or replace function public.pode_discar(p_phone text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_norm text;
  v_dnc boolean;
  v_optout boolean;
  v_hours jsonb;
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
    v_hours := public.check_calling_hours('BR');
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
$$;

comment on function public.pode_discar(text) is
  'Etapa 424: decide no servidor se o numero pode receber ligacao (lista de nao-perturbe, pedido de nao contato e janela legal) e devolve o motivo da recusa em `motivo` (vazio, dnc, opt_out, fora_da_janela). Emergencia passa direto. Fail-closed.';

revoke all on function public.pode_discar(text) from public, anon;
grant execute on function public.pode_discar(text) to authenticated, service_role;

-- Reivindicacao: mesma atomicidade de antes, agora consultando pode_discar.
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

comment on function public.claim_next_dialer_contact(uuid) is
  'Reivindica o proximo contato pendente da campanha que PODE receber a chamada (etapa 424: lista de nao-perturbe, pedido de nao contato e janela legal conferidos no servidor). Concorrentes recebem contatos diferentes (FOR UPDATE SKIP LOCKED). Fora da janela legal nao entrega nada (a campanha espera o horario). Contato bloqueado por lista ou pedido de nao contato continua na fila, empurrado 1 dia. Exige usuario autenticado.';

revoke all on function public.claim_next_dialer_contact(uuid) from public, anon;
grant execute on function public.claim_next_dialer_contact(uuid) to authenticated;