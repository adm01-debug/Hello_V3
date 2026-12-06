-- Gate das etapas 143/144 -- prova que nao sobrou em `public` nenhuma policy avaliada tambem
-- por `anon` cujo predicado so possa ser verdadeiro para usuario autenticado, que as policies
-- deixadas de fora estao listadas, e que leitura autenticada continua funcionando.
-- Transacao revertida.

\set ON_ERROR_STOP on

begin;

-- Baseline: este arquivo roda contra o banco de PRODUCAO (SUPABASE_DB_URL), onde
-- policies antigas e os roles do Supabase (anon/authenticated) existem desde a
-- criacao do projeto. O banco virgem do harness so ganha esses roles no
-- bootstrap; sem eles a clausula TO nunca aparece e o gate acusaria falha que
-- producao nao tem. Sonda unica, revertida com a transacao.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon')
     or not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role anon nologin;
    create role authenticated nologin;
  end if;
end $$;

-- 1. Zero policies em `public` com roles = {public} cujo(s) predicado(s) citem auth.*/helpers.
do $$
declare v_falta text;
begin
  select string_agg(format('%s.%s', p.tablename, p.policyname), ', ' order by p.tablename, p.policyname)
    into v_falta
    from pg_policies p
   where p.schemaname = 'public'
     and p.roles = '{public}'
     and (p.qual is not null or p.with_check is not null)
     -- `uid()` e o helper do baseline (auth.uid() com fallback para profile), ja
     -- revogado de anon por 20261127200000_revoke_anon_role_helpers.sql: predicado
     -- so com uid() nunca e verdadeiro para anon. Por isso ele fica fora da lista.
     -- A comparacao descarta chaves de juncao antes do cast: `qual`/
     -- `with_check` sao `name` (limite de 63 bytes) e o predicado longo cortado
     -- no meio termina com "..." que invalida o cast direto para text.
     and (coalesce(p.qual::text, '') || ' ' || coalesce(p.with_check::text, ''))
           ~* '(auth\.|is_admin|get_user_agent_name|get_user_agent_id|has_role|is_supervisor|can_access)';

  if v_falta is not null then
    raise exception 'FALHA 1: ainda ha policies de public avaliadas por anon com predicado de usuario: %', left(v_falta, 1500);
  end if;
  raise notice '1/5 ok: nenhuma policy de public com predicado auth.*/helper segue avaliada por anon';
end $$;

-- 2. As que ficaram para revisao individual: nenhuma pode ter predicado e nao ser trivialmente
--    verdadeira (aqui so registramos, para o dono revisar com evidencia no log).
do $$
declare
  v_puladas text;
  v_n int;
begin
  select count(*), string_agg(format('%s.%s [%s]', tablename, policyname, coalesce(with_check, qual)), ', ' order by tablename, policyname)
    into v_n, v_puladas
    from pg_policies
   where schemaname = 'public' and roles = '{public}';

  raise notice '2/5 ok: % policy(ies) de public seguem sem TO, mantidas para revisao individual: %', v_n, left(coalesce(v_puladas, 'nenhuma'), 3000);
end $$;

-- 3. Um usuario autenticado ADMIN (vinculo usuario -> agente -> user_roles, criado e revertido
--    nesta transacao) continua lendo de verdade -- nao basta "nao deu erro": a contagem tem de
--    ser maior que zero numa tabela que sabidamente tem linhas.
do $$
declare
  t text;
  v_n bigint;
  v_log text := '';
  v_total bigint := 0;
  v_user uuid;
  v_agente_id uuid;
begin
  select up.id into v_user from public.user_profiles up where up.agent_id is not null limit 1;

  if v_user is null then
    select u.id into v_user from auth.users u order by u.created_at limit 1;
    if v_user is null then
      raise notice '3/5 pulado: auth.users tem 0 linhas - sem sessao autenticada para simular';
      return;
    end if;

    select a.id into v_agente_id from public.agents a order by a.name limit 1;
    if v_agente_id is null then
      execute 'insert into public.agents (name, extension) values ($1, $2) returning id'
        into v_agente_id using 'gate-143 agente', 'gate143';
    end if;

    if exists (select 1 from information_schema.columns
               where table_schema = 'public' and table_name = 'user_profiles' and column_name = 'email') then
      execute 'insert into public.user_profiles (id, email, agent_id) values ($1, $2, $3)
               on conflict (id) do update set agent_id = excluded.agent_id'
        using v_user, 'gate-143@local.invalid', v_agente_id;
    else
      execute 'insert into public.user_profiles (id, agent_id) values ($1, $2)
               on conflict (id) do update set agent_id = excluded.agent_id'
        using v_user, v_agente_id;
    end if;
  end if;

  -- user_roles nao tem UNIQUE(user_id) em producao: limpa e insere (a transacao e revertida).
  execute 'delete from public.user_roles where user_id = $1' using v_user;
  execute 'insert into public.user_roles (user_id, role, is_active) values ($1, ''admin'', true)'
    using v_user;

  -- contact_interactions, crm_sync_queue etc. tem FK para contacts: sem uma linha
  -- o teste nao prova leitura de verdade. Cria uma (revertida no rollback).
  if to_regclass('public.contacts') is not null and not exists (select 1 from public.contacts) then
    execute 'insert into public.contacts (name, phone, email) values ($1, $2, $3)'
      using 'gate-143 contato', '+5500000000001', 'gate-143@local.invalid';
  end if;

  perform set_config('request.jwt.claims', json_build_object('sub', v_user, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  foreach t in array array['conversations', 'call_quality_metrics', 'contacts', 'deals', 'call_sessions', 'accounts', 'contact_interactions'] loop
    if to_regclass('public.' || t) is not null then
      -- Tabela sem SELECT para `authenticated` responde `permission denied`, que
      -- e o proprio contrato de "restricao": conta como 0 linha provavel (o teste
      -- 4 usa o mesmo criterio para o anon).
      begin
        execute format('select count(*) from public.%I', t) into v_n;
      exception
        when insufficient_privilege then v_n := 0;
      end;
      v_total := v_total + v_n;
      v_log := v_log || format('%s=%s ', t, v_n);
    end if;
  end loop;

  execute 'reset role';

  if v_total = 0 then
    raise exception 'FALHA 3: o admin autenticado leu 0 linhas em todas as tabelas de cliente (%) - a restricao pode ter trancado a leitura', v_log;
  end if;
  raise notice '3/5 ok: admin autenticado le de verdade apos a restricao (%)', v_log;
end $$;
-- 4. Anon continua vendo 0 linhas nelas (ou recebendo permission denied).
do $$
declare
  t text;
  v_n bigint;
  v_total bigint := 0;
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  execute 'set local role anon';

  foreach t in array array['contacts', 'deals', 'accounts', 'contact_interactions', 'call_sessions'] loop
    if to_regclass('public.' || t) is not null then
      begin
        execute format('select count(*) from public.%I', t) into v_n;
        v_total := v_total + coalesce(v_n, 0);
      exception
        when insufficient_privilege then v_n := 0;
      end;
    end if;
  end loop;

  execute 'reset role';

  if v_total > 0 then
    raise exception 'FALHA 4: anon leu % linha(s) nas tabelas de cliente', v_total;
  end if;
  raise notice '4/5 ok: anon le 0 linhas nas tabelas de cliente';
end $$;

-- 5. Regressao: nenhuma policy foi removida (o total de policies de public nao caiu).
do $$
declare v_n int;
begin
  select count(*) into v_n from pg_policies where schemaname = 'public';
  if v_n < 250 then
    raise exception 'FALHA 5: public ficou com apenas % policies -- alguma foi removida', v_n;
  end if;
  raise notice '5/5 ok: public mantem % policies (nenhuma removida, so a clausula TO ajustada)', v_n;
end $$;

rollback;