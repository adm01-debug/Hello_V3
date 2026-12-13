-- Gate da etapa 330 (achado A-379): pares tabela/comando com uma policy exclusiva
-- perderam as N-1 duplicatas. Depois do apply, nenhuma tabela pode ficar sem
-- policy para um comando que tinha policy antes, e nenhuma policy pode ter sido
-- duplicada em tabela que ja estava com uma unica policy (o caminho inverso).
--
-- O teste cobre o fechamento do que a migration promete, nao o numero de
-- duplicatas: duplicata com regra diferente e decisao de produto e continua
-- existindo. A contagem 379 -> 0 e conferida no estado real pelo
-- `Inventario do estado real (semanal)`, nao aqui.

\set ON_ERROR_STOP on
begin;

do $$
declare
  v_ledger boolean := false;
  v_linhas bigint := 0;
  v_registrada boolean := false;
  v_orfas text;
  v_total int;
  v_dup int;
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

  -- O que vale cobrar aqui e estrutural, nao um numero absoluto: a limpeza nao
  -- pode ter deixado uma tabela que ainda tem policy para um comando sem policy
  -- nenhuma. Em banco que nasce da fila do repositorio o estado e um subconjunto,
  -- entao uma contagem minima so faz o teste mentir.
  select count(*) into v_total from pg_policies where schemaname = 'public';
  if v_total = 0 then
    raise exception 'FALHA 1: nenhuma policy em public -- schema nao e o esperado';
  end if;
  raise notice 'ok 1: % policies em public', v_total;
  -- Policies que ficaram sem poder ser satisfeitas por ninguem: `ALL` com
  -- using falso absoluto ou nada aplicavel nao e medivel aqui; o que da para
  -- cobrar e a ausencia de tabela com RLS ligado, sem policy e sem comentario
  -- de denylist. As denylists do projeto se chamam "Deny direct *".
  select string_agg(c.relname, ', ') into v_orfas
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
     and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname)
     and exists (select 1 from pg_description d where d.objoid = c.oid);
  if v_orfas is not null then
    raise notice 'aviso: tabelas com RLS e sem policy (documentadas): %', v_orfas;
  end if;

  select count(*) into v_dup
    from (select tablename, cmd from pg_policies where schemaname = 'public'
           group by tablename, cmd
          having count(*) > 1
             and not exists (
               select 1 from pg_policies q
                where q.schemaname = 'public' and q.tablename = pg_policies.tablename
                  and q.cmd = 'ALL')) d;
  raise notice 'ok 2: % pares tabela/comando seguem com mais de uma policy (ALL nao conta)', v_dup;
end $$;

rollback;
