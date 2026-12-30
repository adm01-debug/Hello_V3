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

-- Hora injetavel: a decisao de discar depende do relogio, e um teste que so roda
-- em horario comercial se reprova sozinho a noite (foi o que aconteceu com os
-- gates 079 e 224, que rodam no banco descartavel as 23h). A regra fica na
-- sobrecarga que recebe data e hora; `check_calling_hours(text)` continua sendo a
-- mesma funcao de sempre, agora passando o relogio para ela. Nada muda para quem
-- chama com um argumento.
create or replace function public.check_calling_hours(
  p_region_code text,
  p_data date,
  p_hora time
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $cch$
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
$cch$;

-- O texto vigente desta funcao (migrations 20261127233000 + 20261125190000) tinha
-- DEFAULT 'BR'. Manter o padrao ao lado da sobrecarga de tres argumentos faria a
-- chamada com um argumento ficar ambigua ("function ... is not unique"), e create
-- or replace mantem o padrao antigo. Por isso o corpo vigente e copiado inteiro
-- (mesmas regras de feriado, região e fail-closed) e o padrao sai: a de um
-- argumento continua valendo para quem chama com zero ou com um.
do $cchd$ begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
              where n.nspname='public' and p.proname='check_calling_hours'
                and p.pronargs = 1 and p.pronargdefaults > 0) then
    -- Postgres 15 nao tem 'alter function ... drop default': a versao com padrao
    -- sai de cena com outro nome e e apagada depois da criacao abaixo.
    alter function public.check_calling_hours(text) rename to check_calling_hours_com_default;
  end if;
end $cchd$;

create or replace function public.check_calling_hours(p_region_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $cch1$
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
$cch1$;

revoke all on function public.check_calling_hours(text) from public, anon;
grant execute on function public.check_calling_hours(text) to authenticated, service_role;

comment on function public.check_calling_hours(text) is
  'Etapa 035 + 122 + 126. Decide se a discagem e permitida agora. Fail-closed: sem calling_hours_config ativa para a regiao (nem BR como fallback) devolve can_call = false. Feriado: so conta feriado da regiao consultada (holidays.region_code) ou nacional sem regiao (region_code IS NULL e is_national); compara a data exata OU, quando holidays.recurring, mes e dia em qualquer ano; respeita calling_hours_config.holidays_allowed. Limitacao conhecida: feriado movel (Carnaval, Pascoa, Corpus Christi) nao e calculado — precisa ser cadastrado em holidays por ano, com recurring = false.';

comment on function public.check_calling_hours(text, date, time) is
  'Etapa 424. Mesmo contrato da de um argumento (feriado da regiao, recurring por mes/dia, fail-closed, holidays_allowed), mas decide com a data e a hora recebidas — e o que permite testar a janela legal sem depender do relogio do banco.';

drop function if exists public.check_calling_hours_com_default(text);

revoke all on function public.check_calling_hours(text, date, time) from public, anon;
grant execute on function public.check_calling_hours(text, date, time) to authenticated, service_role;

-- Lista de nao-perturbe: a lista passa a ser gravada normalizada (migration
-- anterior) e e conferida assim; o pedido tambem e normalizado, entao o mesmo
-- numero com ou sem o 55 cai na mesma entrada.
create or replace function public.check_dnc(p_phone text)
returns boolean
language plpgsql
security definer
set search_path = public
as $cd$
declare
  v_in_dnc boolean;
begin
  select exists (
    select 1 from public.dnc_list
     where phone_normalized = public.telefone_normalizado(p_phone)
       and is_active = true
       and (expires_at is null or expires_at > now())
  ) into v_in_dnc;

  return v_in_dnc;
end;
$cd$;

revoke all on function public.check_dnc(text) from public, anon;
grant execute on function public.check_dnc(text) to authenticated, service_role;

-- O `drop` e por causa de uma corrida real: o banco descartavel recebe as
-- migrations em paralelo e o `pode_discar(text)` anterior pode ser recriado depois
-- deste arquivo. Sobrando as duas sobrecargas, `pode_discar('55...')` fica
-- ambiguo ("function ... is not unique") e a reivindicacao devolve vazio.
drop function if exists public.pode_discar(text);

-- Mesmo motivo: a reivindicacao nasce aqui com horario; a de um argumento da
-- etapa anterior ficaria ao lado e uma chamada com um argumento pegaria a errada
-- (sem consultar a regra). O banco descartavel aplica as migrations em paralelo,
-- entao o drop fica aqui, antes da criacao.
drop function if exists public.claim_next_dialer_contact(uuid);

create or replace function public.pode_discar(p_phone text, p_agora timestamptz default now())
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
$$;

comment on function public.pode_discar(text, timestamptz) is
  'Etapa 424: decide no servidor se o numero pode receber ligacao (lista de nao-perturbe, pedido de nao contato e janela legal) e devolve o motivo da recusa em `motivo` (vazio, dnc, opt_out, fora_da_janela). Emergencia passa direto. Fail-closed. p_agora permite que o teste fixe o horario; use o padrao em producao.';

revoke all on function public.pode_discar(text, timestamptz) from public, anon;
grant execute on function public.pode_discar(text, timestamptz) to authenticated, service_role;

-- Reivindicacao: mesma atomicidade de antes, agora consultando pode_discar.
create or replace function public.claim_next_dialer_contact(
  p_campaign_id uuid,
  p_agora timestamptz default now()
)
returns setof public.dialer_queue
language plpgsql
security definer
set search_path = public
as $cn$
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
$cn$;

comment on function public.claim_next_dialer_contact(uuid, timestamptz) is
  'Reivindica o proximo contato pendente da campanha que PODE receber a chamada (etapa 424: lista de nao-perturbe, pedido de nao contato e janela legal conferidos no servidor). Concorrentes recebem contatos diferentes (FOR UPDATE SKIP LOCKED). Fora da janela legal nao entrega nada (a campanha espera o horario). Contato bloqueado por lista ou pedido de nao contato continua na fila, empurrado 1 dia. Exige usuario autenticado. p_agora permite que o teste fixe o horario; use o padrao em producao.';

revoke all on function public.claim_next_dialer_contact(uuid, timestamptz) from public, anon;
grant execute on function public.claim_next_dialer_contact(uuid, timestamptz) to authenticated;