-- Senha errada passa a contar por conta e endereco juntos.
--
-- Limites, contados direto de `login_attempts`:
--   conta + endereco  5 erros desde o ultimo acerto (24 h) bloqueiam so aquele endereco naquela conta: 1 min no quinto,
--                     e o dobro a cada erro seguinte, ate 30 min
--   conta             20 erros em 15 min, de qualquer endereco, bloqueiam a conta ate a janela andar
--   endereco          30 erros em 15 min, em qualquer conta, param aquele endereco
--
-- Os dois ultimos nao valem para a conta no endereco de onde ela entrou nos ultimos 30 dias: ninguem de fora tranca a dona
-- da conta, e os erros de um colega nao param o escritorio, que sai por um endereco so. Ali vale o limite de 5.
--
-- Em IPv6, "endereco" e a rede /64: um computador so tem uma rede inteira e troca de endereco a vontade. O endereco
-- completo continua em `ip_address`; a contagem usa `rede`.
--
-- A tentativa e reservada antes de conferir a senha, sob trava, e ja conta: pedidos ao mesmo tempo nao passam do limite.
-- Depois a funcao de borda diz o resultado. Auth fora do ar vira `indisponivel` e deixa de contar; reserva que ninguem
-- concluiu continua contando como erro.
--
-- `account_lockouts` fica como registro de quando uma conta inteira foi bloqueada. As funcoes antigas continuam existindo
-- para a versao da `login-attempt` que esta no ar.
-- Nada e apagado. Idempotente. Volta: supabase/voltas/20261227_login_por_conta_e_endereco.sql.

alter table public.login_attempts add column if not exists situacao text;
alter table public.login_attempts add column if not exists rede text;
alter table public.login_attempts drop constraint if exists login_attempts_situacao_check;
alter table public.login_attempts add constraint login_attempts_situacao_check
  check (situacao in ('conferindo', 'certa', 'errada', 'indisponivel'));
comment on column public.login_attempts.situacao is
  'Nulo nas tentativas anteriores a 27/12/2026. indisponivel = o Auth nao respondeu, e nao conta como senha errada.';

comment on column public.login_attempts.rede is
  'De onde veio, para contar erros: o proprio IPv4, ou a rede /64 do IPv6. Nula nas tentativas anteriores a 27/12/2026.';
create index if not exists idx_login_attempts_rede_created on public.login_attempts (rede, created_at desc);

create or replace function public.login_rede(p_endereco text)
returns text
language plpgsql
immutable
set search_path = ''
as $fn$
declare
  v inet;
begin
  -- IPv4 escrito como IPv6 (::ffff:192.0.2.1) e IPv4.
  v := regexp_replace(trim(p_endereco), '^::ffff:(\d+\.\d+\.\d+\.\d+)$', '\1', 'i')::inet;
  return coalesce(case when family(v) = 6 then network(set_masklen(v, 64))::text else host(v) end, 'desconhecido');
exception when others then
  return coalesce(nullif(trim(p_endereco), ''), 'desconhecido');
end;
$fn$;
comment on function public.login_rede(text) is 'O que conta como um mesmo endereco no login.';

create or replace function public.login_rede_conhecida(p_email text, p_rede text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  -- Sem saber de onde veio, todos pareceriam estar no mesmo lugar.
  select p_rede not in ('desconhecido', '0.0.0.0') and exists (
    select 1 from public.login_attempts a
     where a.email = p_email and a.success and a.created_at > clock_timestamp() - interval '30 days'
       and coalesce(a.rede, public.login_rede(a.ip_address)) = p_rede);
$fn$;
comment on function public.login_rede_conhecida(text, text) is 'Esta conta entrou deste endereco nos ultimos 30 dias?';

-- Dizer o resultado de uma tentativa em curso nao e reescrever registro: a trilha guarda so a mudanca depois disso.
drop trigger if exists registro_guarda_anterior on public.login_attempts;
create trigger registro_guarda_anterior after update on public.login_attempts for each row
  when (old.situacao is distinct from 'conferindo' and old.* is distinct from new.*)
  execute function public.audit_table_change();
alter table public.login_attempts enable always trigger registro_guarda_anterior;

create or replace function public.login_situacao(p_email text, p_endereco text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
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
$fn$;
comment on function public.login_situacao(text, text) is 'Esta conta, vinda deste endereco, pode tentar a senha? Nao grava nada.';

create or replace function public.login_reservar(p_email text, p_endereco text, p_navegador text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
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
$fn$;
comment on function public.login_reservar(text, text, text) is
  'Reserva uma tentativa de senha, que ja conta como erro ate login_concluir dizer o contrario.';

create or replace function public.login_concluir(p_reserva uuid, p_situacao text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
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
$fn$;
comment on function public.login_concluir(uuid, text) is 'Diz o resultado de uma tentativa reservada. Cada reserva se conclui uma vez.';

revoke all on function public.login_rede(text), public.login_rede_conhecida(text, text), public.login_situacao(text, text), public.login_reservar(text, text, text), public.login_concluir(uuid, text)
  from public, anon, authenticated;
grant execute on function public.login_situacao(text, text), public.login_reservar(text, text, text), public.login_concluir(uuid, text)
  to service_role;
