-- Gate da etapa 324 (achado A-369): a funcao do guard do ultimo admin nasceu com o
-- grant implicito de PUBLIC no EXECUTE, entao o endpoint
-- /rest/v1/rpc/user_roles_guard_ultimo_admin respondia para qualquer visitante sem
-- login, apesar de ser SECURITY DEFINER.
--
-- Depois da 20261213150000: so service_role tem EXECUTE, o search_path das funcoes
-- internas ficou fixo e o guard continua instalado como trigger da tabela.
--
-- Este arquivo roda nos dois lugares: no banco descartavel construido do zero (a fila
-- inteira ja rodou, entao cobra o estado final) e no banco de producao, onde a
-- migration so entra por `Aplicar migration (manual)`. Para nao ficar vermelho antes
-- do apply, ele se limita a pular quando o ledger de producao existe, tem historico e
-- ainda nao registra a 20261213150000.
--
-- Transacao revertida no fim: nada fica gravado. Qualquer passo fora do esperado
-- levanta excecao; com ON_ERROR_STOP o job fica vermelho.

\set ON_ERROR_STOP on
begin;

do $$
declare
  v_ledger boolean := false;
  v_linhas bigint := 0;
  v_registrada boolean := false;
  v_assinatura text;
  v_prosecdef boolean;
  v_config text;
  v_recusou boolean := false;
  v_triggers int;
begin
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    v_ledger := true;
    execute 'select count(*) from supabase_migrations.schema_migrations' into v_linhas;
    execute 'select exists (select 1 from supabase_migrations.schema_migrations where version = ''20261213150000'')' into v_registrada;
  end if;
  if v_ledger and v_linhas > 0 and not v_registrada then
    raise notice 'pulado: a 20261213150000 ainda nao foi aplicada neste banco (ledger com % linha(s))', v_linhas;
    return;
  end if;

  -- Passo 1: a funcao existe, e SECURITY DEFINER e tem o search_path fixo.
  select p.prosecdef, coalesce(array_to_string(p.proconfig, ','), '')
    into v_prosecdef, v_config
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'user_roles_guard_ultimo_admin';
  if v_prosecdef is null then
    raise exception 'FALHA 1: public.user_roles_guard_ultimo_admin() nao existe';
  end if;
  if not v_prosecdef then
    raise exception 'FALHA 1: o guard deixou de ser SECURITY DEFINER (a checagem de ultimo admin perde privilegio)';
  end if;
  if v_config not like '%search_path=%' then
    raise exception 'FALHA 1: o guard ficou sem search_path fixo (config: %)', v_config;
  end if;
  raise notice 'OK 1: SECURITY DEFINER com search_path fixo (%)', v_config;

  -- Passo 2: anon e authenticated nao executam; service_role executa.
  if has_function_privilege('anon', 'public.user_roles_guard_ultimo_admin()', 'EXECUTE') then
    raise exception 'FALHA 2: anon ainda executa o guard (a funcao volta a aparecer no /rpc publico)';
  end if;
  if has_function_privilege('authenticated', 'public.user_roles_guard_ultimo_admin()', 'EXECUTE') then
    raise exception 'FALHA 2: authenticated ainda executa o guard';
  end if;
  if not has_function_privilege('service_role', 'public.user_roles_guard_ultimo_admin()', 'EXECUTE') then
    raise exception 'FALHA 2: service_role perdeu EXECUTE no guard';
  end if;
  raise notice 'OK 2: EXECUTE restrito a service_role';

  -- Passo 3 (efeito real): como anon, o banco recusa a chamada.
  begin
    set local role anon;
    perform public.user_roles_guard_ultimo_admin();
  exception
    when insufficient_privilege then
      v_recusou := true;
    when others then
      reset role;
      raise exception 'FALHA 3: anon recebeu erro inesperado: %', sqlerrm;
  end;
  reset role;
  if not v_recusou then
    raise exception 'FALHA 3: anon executou o guard -- o banco nao esta protegido';
  end if;
  raise notice 'OK 3: anon recebe permission denied';

  -- Passo 4: o guard continua instalado como trigger de public.user_roles.
  select count(*) into v_triggers
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    join pg_proc p on p.oid = t.tgfoid
   where n.nspname = 'public' and c.relname = 'user_roles'
     and p.proname = 'user_roles_guard_ultimo_admin' and not t.tgisinternal;
  if v_triggers = 0 then
    raise exception 'FALHA 4: o trigger do guard sumiu de public.user_roles -- a regra de ultimo admin deixou de valer';
  end if;
  raise notice 'OK 4: guard ativo como trigger (% ocorrencia(s))', v_triggers;

  -- Passo 5: as funcoes internas que existirem no banco ficaram com search_path fixo.
  foreach v_assinatura in array array[
    'public.apply_migration(character varying, character varying, character varying)',
    'public.rollback_migration(character varying, text)',
    'public.update_saved_filters_updated_at()',
    'public.ensure_single_default_filter()',
    'helpers.notification_source_type_valido(text)'
  ]
  loop
    if to_regprocedure(v_assinatura) is null then
      raise notice 'SKIP 5: % nao existe neste banco', v_assinatura;
      continue;
    end if;
    select coalesce(array_to_string(p.proconfig, ','), '') into v_config
      from pg_proc p where p.oid = to_regprocedure(v_assinatura);
    if v_config not like '%search_path=%' then
      raise exception 'FALHA 5: % ficou sem search_path fixo (config: %)', v_assinatura, v_config;
    end if;
    raise notice 'OK 5: % com search_path fixo', v_assinatura;
  end loop;
end $$;

\echo '=== fim: nada foi gravado (rollback) ==='
rollback;