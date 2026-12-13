-- Gate da etapa 330 (achado A-380): as duas policies de INSERT identicas foram
-- reduzidas a uma e o INSERT direto continua barrado.
--
-- O teste auto-pula quando a migration ainda nao foi aplicada (ledger com linhas e
-- sem a versao), porque o banco local nem sempre tem supabase_migrations.
--
-- A regra que NAO pode voltar: tratar como duplicata a unica policy de um comando de
-- uma tabela que tem mais policies em outro comando. Foi o que deixou `public` com 91
-- policies (a suite de storage exige >= 463) na tentativa descartada.

\set ON_ERROR_STOP on
begin;

do $$
declare
  v_ledger boolean := false;
  v_linhas bigint := 0;
  v_registrada boolean := false;
  v_n int;
  v_false int;
begin
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    v_ledger := true;
    execute 'select count(*) from supabase_migrations.schema_migrations' into v_linhas;
    execute 'select exists (select 1 from supabase_migrations.schema_migrations where version = ''20261213190000'')' into v_registrada;
  end if;
  if v_ledger and v_linhas > 0 and not v_registrada then
    raise notice 'pulado: a 20261213190000 ainda nao foi aplicada neste banco (ledger com % linha(s))', v_linhas;
    return;
  end if;

  select count(*) filter (where coalesce(with_check, '') = 'false'), count(*)
    into v_false, v_n
    from pg_policies
   where schemaname = 'public' and tablename = 'audit_logs' and cmd = 'INSERT';
  if v_n <> 1 or v_false <> 1 then
    raise exception 'FALHA 1: audit_logs.INSERT deveria ter 1 policy false, tem % policy(s) e % false', v_n, v_false;
  end if;
  raise notice 'ok 1: audit_logs.INSERT tem uma unica policy, still false';

  select count(*) filter (where coalesce(with_check, '') = 'false'), count(*)
    into v_false, v_n
    from pg_policies
   where schemaname = 'public' and tablename = 'login_attempts' and cmd = 'INSERT';
  if v_n <> 1 or v_false <> 1 then
    raise exception 'FALHA 2: login_attempts.INSERT deveria ter 1 policy false, tem % policy(s) e % false', v_n, v_false;
  end if;
  raise notice 'ok 2: login_attempts.INSERT tem uma unica policy, still false';

  select count(*) into v_n
    from (
      select tablename, cmd, roles::text, coalesce(qual, ''), coalesce(with_check, '')
        from pg_policies
       where schemaname = 'public' and tablename in ('audit_logs', 'login_attempts')
       group by 1, 2, 3, 4, 5
      having count(*) > 1
    ) d;
  if v_n <> 0 then
    raise exception 'FALHA 3: sobraram % grupo(s) de policy identica em audit_logs/login_attempts', v_n;
  end if;
  raise notice 'ok 3: nenhuma policy identica sobrou nas duas tabelas';
end $$;

rollback;
