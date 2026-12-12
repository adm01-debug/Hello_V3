-- Gate da etapa 239: contact_insights_metrics substitui o select('*') sem
-- janela que useContactInsights fazia em contact_interactions.
--   1) SECURITY DEFINER, search_path fixo, EXECUTE so authenticated/service_role
--   2) total, contatos distintos e serie diaria refletem a janela
--   3) by_type agrupa por interaction_type
--   4) fora da janela nao entra; p_days nulo = 90
--   5) anon nao executa
-- psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f <este arquivo>

\set ON_ERROR_STOP on
begin;

do $$
declare
  v_secdef boolean;
  v_cfg text[];
begin
  select p.prosecdef, p.proconfig into v_secdef, v_cfg
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'contact_insights_metrics';
  if v_secdef is null then
    raise exception 'public.contact_insights_metrics(integer) nao existe';
  end if;
  if not v_secdef then
    raise exception 'contact_insights_metrics sem SECURITY DEFINER';
  end if;
  if v_cfg is null or not ('search_path=public' = any (v_cfg)) then
    raise exception 'contact_insights_metrics sem search_path fixo (%)', v_cfg;
  end if;
  if has_function_privilege('public', 'public.contact_insights_metrics(integer)', 'execute') then
    raise exception 'PUBLIC ainda executa contact_insights_metrics';
  end if;
  if not has_function_privilege('authenticated', 'public.contact_insights_metrics(integer)', 'execute') then
    raise exception 'authenticated sem EXECUTE';
  end if;
  -- O Supabase concede EXECUTE a anon/authenticated por ALTER DEFAULT PRIVILEGES,
  -- entao o REVOKE...FROM PUBLIC nao basta: a migration revoga de anon tambem.
  if exists (
    select 1 from pg_proc p, aclexplode(p.proacl) a
     where p.oid = 'public.contact_insights_metrics(integer)'::regprocedure
       and a.grantee = 'anon'::regrole::oid
  ) then
    raise exception 'anon ainda tem EXECUTE em contact_insights_metrics';
  end if;
  raise notice 'ok 1 - SECURITY DEFINER, search_path fixo, anon sem EXECUTE';
end $$;

do $$
declare
  v_contact uuid;
  v_res jsonb;
begin
  insert into public.contacts (id, name, phone) values (gen_random_uuid(), 'gate-239', '+5511999990239') returning id into v_contact;
  insert into public.contact_interactions (contact_id, interaction_type, created_at) values
    (v_contact, 'call', now()),
    (v_contact, 'call', now()),
    (v_contact, 'chat', now() - interval '1 day'),
    (v_contact, 'email', now() - interval '200 days');

  v_res := public.contact_insights_metrics(30);
  if (v_res->>'total_interactions')::int <> 3 then
    raise exception 'total em 30 dias: esperado 3, veio %', v_res->>'total_interactions';
  end if;
  if (v_res->>'distinct_contacts')::int <> 1 then
    raise exception 'contatos distintos: esperado 1, veio %', v_res->>'distinct_contacts';
  end if;
  if jsonb_array_length(v_res->'trend') <> 2 then
    raise exception 'serie diaria: esperado 2 dias, veio %', jsonb_array_length(v_res->'trend');
  end if;
  raise notice 'ok 2 - total, contatos distintos e serie diaria respeitam a janela';

  if (v_res->'by_type'->>'call')::int <> 2 or (v_res->'by_type'->>'chat')::int <> 1 then
    raise exception 'by_type errado: %', v_res->'by_type';
  end if;
  if (v_res->'by_type') ? 'email' then
    raise exception 'by_type trouxe interacao fora da janela';
  end if;
  raise notice 'ok 3 - by_type agrupa por interaction_type dentro da janela';

  if (public.contact_insights_metrics(365)->>'total_interactions')::int <> 4 then
    raise exception 'janela de 365 dias deveria trazer 4 interacoes';
  end if;
  if (public.contact_insights_metrics(null)->>'window_days')::int <> 90 then
    raise exception 'p_days nulo deveria virar 90';
  end if;
  raise notice 'ok 4 - janela longa inclui o antigo e p_days nulo = 90';
end $$;

do $$
begin
  begin
    set local role anon;
    perform public.contact_insights_metrics(30);
    reset role;
    raise exception 'anon conseguiu executar contact_insights_metrics';
  exception when insufficient_privilege then
    reset role;
    raise notice 'ok 5 - anon recebe 42501';
  end;
end $$;

rollback;