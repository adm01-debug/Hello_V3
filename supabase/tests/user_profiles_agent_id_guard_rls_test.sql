-- Guarda de agent_id em user_profiles (ledger item 340).
-- A policy "Users update own profile" deixa o usuario atualizar a propria linha
-- inteira; o trigger prevent_role_escalation revertia so `role`, e ~20 policies
-- usam get_user_agent_id() para liberar dados do agente. Sem guarda, um usuario
-- comum apontava o proprio perfil para o agente de outra pessoa.
--   1) a funcao de trigger trata agent_id
--   2) usuario comum tentando trocar agent_id: o valor antigo e mantido

\set ON_ERROR_STOP on
begin;

-- 1: a funcao de trigger cobre agent_id
do $$
declare
  v_def text;
  v_aplicada boolean;
begin
  -- O workflow "Aplicar migration (manual)" roda estes testes contra producao
  -- SEM aplicar a migration da PR (so dry-run); sem registro da versao, o
  -- comportamento novo nao existe no banco e o teste seria falso negativo.
  -- O job "Banco virgem" aplica do zero e executa este arquivo de verdade.
  v_aplicada := false;
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    execute 'select exists(select 1 from supabase_migrations.schema_migrations where version = $1)'
      into v_aplicada using '20261212130000';
  end if;
  if not v_aplicada and to_regclass('public.schema_migrations') is not null then
    execute 'select exists(select 1 from public.schema_migrations where version = $1)'
      into v_aplicada using '20261212130000';
  end if;
  if not v_aplicada then
    raise notice 'pulado: migration 20261212130000 nao esta aplicada neste banco';
    return;
  end if;

  select pg_get_functiondef('public.prevent_role_escalation()'::regprocedure) into v_def;

  if v_def not like '%agent_id%' then
    raise exception 'prevent_role_escalation nao guarda agent_id — escalada de acesso volta a ser possivel';
  end if;

  raise notice '1/2 ok: prevent_role_escalation trata agent_id';
end $$;

-- 2: usuario comum nao troca o proprio agent_id
do $$
declare
  v_user uuid := '00000000-0000-0000-0000-000000130003';
  v_agente uuid := '00000000-0000-0000-0000-000000130001';
  v_outro uuid := '00000000-0000-0000-0000-000000130002';
  v_depois uuid;
  v_aplicada boolean;
begin
  -- O workflow "Aplicar migration (manual)" roda estes testes contra producao
  -- SEM aplicar a migration da PR (so dry-run); sem registro da versao, o
  -- comportamento novo nao existe no banco e o teste seria falso negativo.
  -- O job "Banco virgem" aplica do zero e executa este arquivo de verdade.
  v_aplicada := false;
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    execute 'select exists(select 1 from supabase_migrations.schema_migrations where version = $1)'
      into v_aplicada using '20261212130000';
  end if;
  if not v_aplicada and to_regclass('public.schema_migrations') is not null then
    execute 'select exists(select 1 from public.schema_migrations where version = $1)'
      into v_aplicada using '20261212130000';
  end if;
  if not v_aplicada then
    raise notice 'pulado: migration 20261212130000 nao esta aplicada neste banco';
    return;
  end if;
  insert into auth.users (id, email) values (v_user, 'guard-agent-id@teste.local')
  on conflict (id) do nothing;
  -- `extension` e NOT NULL em producao: sem ela o setup morria antes de testar
  -- a guarda (o job aplicar abortava com "null value in column extension").
  insert into public.agents (id, name, extension, email) values
    (v_agente, 'Guard Agente A', 'guard-a-130001', 'guard-a@teste.local'),
    (v_outro, 'Guard Agente B', 'guard-b-130002', 'guard-b@teste.local')
  on conflict (id) do nothing;

  -- o insert em auth.users cria o perfil por trigger; o setup do cenario usa o
  -- mesmo bypass das escritas internas de sincronizacao para vincular o agente
  perform set_config('app.role_sync_in_progress', 'on', true);
  insert into public.user_profiles (id, email, role, agent_id)
  values (v_user, 'guard-agent-id@teste.local', 'agent', v_agente)
  on conflict (id) do update set role = 'agent', agent_id = excluded.agent_id;
  perform set_config('app.role_sync_in_progress', '', true);

  if (select agent_id from public.user_profiles where id = v_user) is distinct from v_agente then
    raise exception 'setup do cenario falhou: perfil ficou sem o agente esperado';
  end if;

  perform set_config('request.jwt.claims', json_build_object('sub', v_user, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  update public.user_profiles set agent_id = v_outro where id = v_user;

  execute 'reset role';

  select agent_id into v_depois from public.user_profiles where id = v_user;
  if v_depois is distinct from v_agente then
    raise exception 'usuario comum trocou o proprio agent_id (% -> %)', v_agente, v_depois;
  end if;

  raise notice '2/2 ok: troca de agent_id por usuario comum foi revertida';
end $$;

rollback;
