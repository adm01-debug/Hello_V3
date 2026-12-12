-- Gate da etapa 240: as duas RPCs que agregam por dia a pagina publica /status.
--   1) SECURITY DEFINER, search_path fixo, EXECUTE so para authenticated
--   2) trunk: soma ok/total por dia UTC e respeita a janela p_days
--   3) webhook: ok = soma(sent), total = soma(sent + failed)
--   4) authenticated chama as RPCs sem SELECT nas tabelas de origem
--   5) p_days e normalizado (nulo -> 90, fora da faixa -> 1..365)
-- psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f <este arquivo>

\set ON_ERROR_STOP on
begin;

do $$
declare
  v_secdef boolean;
  v_cfg text[];
  v_fn text;
begin
  foreach v_fn in array array['status_trunk_daily', 'status_webhook_daily'] loop
    select p.prosecdef, p.proconfig into v_secdef, v_cfg
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = v_fn;
    if v_secdef is null then
      raise exception 'RPC % da etapa 240 nao existe', v_fn;
    end if;
    if not v_secdef then
      raise exception 'RPC % sem SECURITY DEFINER', v_fn;
    end if;
    if v_cfg is null or not ('search_path=public' = any (v_cfg)) then
      raise exception 'RPC % sem search_path fixo (%)', v_fn, v_cfg;
    end if;
    if has_function_privilege('public', format('public.%I(integer)', v_fn), 'execute') then
      raise exception 'PUBLIC ainda pode executar %', v_fn;
    end if;
    if has_function_privilege('anon', format('public.%I(integer)', v_fn), 'execute') then
      raise exception 'anon ainda pode executar % (revogado pela 20261207233000)', v_fn;
    end if;
    if not has_function_privilege('authenticated', format('public.%I(integer)', v_fn), 'execute') then
      raise exception 'authenticated sem EXECUTE em %', v_fn;
    end if;
  end loop;
  raise notice 'ok 1 - SECURITY DEFINER, search_path fixo, PUBLIC e anon revogados, authenticated liberado';
end $$;

-- dados de teste
-- senha vive no Vault desde a etapa 021: a coluna sip_password_encrypted nao existe
-- o mesmo arquivo roda em banco virgem e em producao (job `aplicar`). Em producao ja
-- existe trafego real, entao as provas de agregacao sao por DIFERENCA contra o estado
-- anterior ao fixture, nunca por numero absoluto.
create temp table gate240_antes on commit drop as
select coalesce((select ok from public.status_trunk_daily(90) where dia = (now() at time zone 'utc')::date), 0) as tk_ok,
       coalesce((select total from public.status_trunk_daily(90) where dia = (now() at time zone 'utc')::date), 0) as tk_total,
       coalesce((select ok from public.status_webhook_daily(90) where dia = (now() at time zone 'utc')::date), 0) as wh_ok,
       coalesce((select total from public.status_webhook_daily(90) where dia = (now() at time zone 'utc')::date), 0) as wh_total;

-- mais no schema final, entao o fixture insere apenas as colunas que restaram.
insert into public.voip_trunks (id, name, sip_server, sip_username, sip_realm, is_active)
values ('11111111-1111-1111-1111-111111111111', 'gate-240', 'gate.test', 'gate', 'gate.test', true)
on conflict do nothing;

insert into public.voip_trunk_health_checks (trunk_id, checked_at, reachable) values
  ('11111111-1111-1111-1111-111111111111', now(), true),
  ('11111111-1111-1111-1111-111111111111', now(), true),
  ('11111111-1111-1111-1111-111111111111', now(), false),
  ('11111111-1111-1111-1111-111111111111', now() - interval '2 days', true),
  ('11111111-1111-1111-1111-111111111111', now() - interval '400 days', true);

insert into public.webhook_flush_metrics (sent, failed, created_at) values
  (10, 1, now()),
  (5, 5, now() - interval '1 day'),
  (3, 0, now() - interval '400 days');

do $$
declare
  v_today date := (now() at time zone 'UTC')::date;
  v_velho date := ((now() at time zone 'UTC') - interval '400 days')::date;
  v_antes record;
  v_ok integer;
  v_total integer;
begin
  select * into v_antes from gate240_antes;
  select coalesce((select ok from public.status_trunk_daily(90) where dia = v_today), 0) into v_ok;
  select coalesce((select total from public.status_trunk_daily(90) where dia = v_today), 0) into v_total;
  if v_ok <> v_antes.tk_ok + 2 or v_total <> v_antes.tk_total + 3 then
    raise exception 'trunk hoje: esperado %/%, veio %/%',
      v_antes.tk_ok + 2, v_antes.tk_total + 3, v_ok, v_total;
  end if;
  if exists (select 1 from public.status_trunk_daily(90) where dia < v_today - 90) then
    raise exception 'janela de 90 dias devolveu dia mais antigo que o limite';
  end if;
  -- a funcao tem teto de 365 dias: pedir 4000 nao traz o dia de 400 dias atras
  if exists (select 1 from public.status_trunk_daily(4000) where dia = v_velho) then
    raise exception 'teto de 365 dias do trunk nao foi respeitado';
  end if;
  if not exists (select 1 from public.status_trunk_daily(4000) where dia = v_today - 2) then
    raise exception 'janela larga do trunk nao cobriu o dia de 2 dias atras';
  end if;
  raise notice 'ok 2 - trunk agrega por dia UTC e respeita a janela';

  select coalesce((select ok from public.status_webhook_daily(90) where dia = v_today), 0) into v_ok;
  select coalesce((select total from public.status_webhook_daily(90) where dia = v_today), 0) into v_total;
  if v_ok <> v_antes.wh_ok + 10 or v_total <> v_antes.wh_total + 11 then
    raise exception 'webhook hoje: esperado %/%, veio %/%',
      v_antes.wh_ok + 10, v_antes.wh_total + 11, v_ok, v_total;
  end if;
  if exists (select 1 from public.status_webhook_daily(90) where dia < v_today - 90) then
    raise exception 'janela de 90 dias do webhook devolveu dia mais antigo que o limite';
  end if;
  if exists (select 1 from public.status_webhook_daily(4000) where dia = v_velho) then
    raise exception 'teto de 365 dias do webhook nao foi respeitado';
  end if;
  if not exists (select 1 from public.status_webhook_daily(4000) where dia = v_today - 1) then
    raise exception 'janela larga do webhook nao cobriu o dia de 1 dia atras';
  end if;
  raise notice 'ok 3 - webhook soma sent como ok e sent+failed como total';
end $$;

do $$
declare
  v_n integer;
begin
  set local role authenticated;
  select count(*) into v_n from public.status_trunk_daily(90);
  if v_n < 1 then
    raise exception 'authenticated nao le a agregacao do trunk (%)', v_n;
  end if;
  select count(*) into v_n from public.status_webhook_daily(90);
  if v_n < 1 then
    raise exception 'authenticated nao le a agregacao de webhook (%)', v_n;
  end if;
  reset role;
  raise notice 'ok 4 - authenticated chama as duas RPCs sem SELECT nas tabelas de origem';
end $$;

do $$
declare
  v_a integer;
  v_b integer;
begin
  select count(*) into v_a from public.status_trunk_daily(null);
  select count(*) into v_b from public.status_trunk_daily(90);
  if v_a <> v_b then
    raise exception 'p_days nulo deveria equivaler a 90 (% vs %)', v_a, v_b;
  end if;
  if (select count(*) from public.status_trunk_daily(0)) <> (select count(*) from public.status_trunk_daily(1)) then
    raise exception 'p_days 0 deveria ser normalizado para 1';
  end if;
  raise notice 'ok 5 - p_days normalizado para 1..365 com padrao 90';
end $$;

rollback;