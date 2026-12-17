-- Gate da entrega 20261217060000 (drift do ledger de migrations + guarda de
-- admin na introspeccao de indice).
--
-- Fixa tres invariantes que nenhum teste cobria:
--   1. public.migration_status le as tabelas de public, nao as de extensions
--      (o drift que a entrega corrige pode voltar com uma migration nova que
--      recrie a view sem qualificar o schema);
--   2. as views de catalogo index_usage/unused_indexes nunca ganham grant direto
--      para anon/authenticated -- elas leem pg_stat_user_indexes, que nao tem RLS;
--   3. check_idle_indexes e get_index_usage sao SECURITY DEFINER e so respondem
--      para admin.
--
-- O deny-all de schema_migrations/migration_rollbacks/webhook_inbox NAO e
-- coberto aqui: ja e gate em internal_tables_rls_test.sql (A-217) e
-- etapa_226_webhook_inbox_rls_test.sql (etapa 226). Este arquivo so verifica que
-- a entrega nao afrouxou nenhum dos dois.
--
-- Roda dentro de transacao revertida no fim. Rodar com:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f <este arquivo>

\set ON_ERROR_STOP on
begin;

-- 1. O ledger existe em public (sem ele a view nao tem fonte estavel)
do $$
begin
  if to_regclass('public.schema_migrations') is null then
    raise exception 'FALHA 1: public.schema_migrations nao existe -- a view migration_status volta a resolver a tabela pelo search_path';
  end if;
  raise notice 'OK 1: public.schema_migrations existe';
end $$;

-- 2. A view migration_status depende das tabelas de public
do $$
declare v_deps text;
begin
  select string_agg(distinct rn.nspname || '.' || rc.relname, ', ' order by rn.nspname || '.' || rc.relname)
    into v_deps
    from pg_depend d
    join pg_rewrite r on r.oid = d.objid
    join pg_class vc on vc.oid = r.ev_class
    join pg_class rc on rc.oid = d.refobjid
    join pg_namespace rn on rn.oid = rc.relnamespace
   where vc.relname = 'migration_status' and rc.relname <> 'migration_status';
  if v_deps is distinct from 'public.migration_rollbacks, public.schema_migrations' then
    raise exception 'FALHA 2: migration_status depende de [%] -- esperado public.migration_rollbacks e public.schema_migrations', v_deps;
  end if;
  raise notice 'OK 2: migration_status le as tabelas de public';
end $$;

-- 3. A entrega nao afrouxou o deny-all das tabelas internas (A-217 / etapa 226)
do $$
declare
  v_tabela text;
  v_papel text;
  v_priv text;
begin
  foreach v_tabela in array array['schema_migrations', 'migration_rollbacks', 'webhook_inbox'] loop
    if to_regclass('public.' || v_tabela) is null then
      raise notice 'OK 3: public.% ausente neste banco -- sem privilegio para vazar', v_tabela;
      continue;
    end if;
    foreach v_papel in array array['anon', 'authenticated'] loop
      foreach v_priv in array array['select', 'insert', 'update', 'delete'] loop
        if has_table_privilege(v_papel, 'public.' || v_tabela, v_priv) then
          raise exception 'FALHA 3: % tem % em public.% -- a entrega afrouxou o deny-all (A-217 / etapa 226)', v_papel, v_priv, v_tabela;
        end if;
      end loop;
    end loop;
    raise notice 'OK 3: public.% segue deny-all para anon e authenticated', v_tabela;
  end loop;
end $$;

-- 4. migration_status tambem nao e exposta (as bases sao deny-all)
do $$
declare v_papel text;
begin
  foreach v_papel in array array['anon', 'authenticated'] loop
    if has_table_privilege(v_papel, 'public.migration_status', 'select') then
      raise exception 'FALHA 4: % le public.migration_status -- a view expoe o ledger que A-217 fecha', v_papel;
    end if;
  end loop;
  if not has_table_privilege('service_role', 'public.migration_status', 'select') then
    raise exception 'FALHA 4: service_role sem SELECT em public.migration_status';
  end if;
  raise notice 'OK 4: migration_status so para service_role';
end $$;

-- 5. index_usage / unused_indexes sem grant direto (leem pg_catalog, sem RLS)
do $$
declare
  v_view text;
  v_papel text;
begin
  foreach v_view in array array['index_usage', 'unused_indexes'] loop
    if to_regclass('public.' || v_view) is null then
      raise exception 'FALHA 5: public.% nao existe', v_view;
    end if;
    foreach v_papel in array array['anon', 'authenticated'] loop
      if has_table_privilege(v_papel, 'public.' || v_view, 'select') then
        raise exception 'FALHA 5: % com SELECT direto em public.% -- a view le pg_stat_user_indexes, que nao tem RLS; o acesso e por public.get_index_usage()', v_papel, v_view;
      end if;
    end loop;
    raise notice 'OK 5: public.% sem grant direto para anon/authenticated', v_view;
  end loop;
end $$;

-- 6. As funcoes de introspeccao exigem admin e nao atendem anon
do $$
declare
  v_fn text;
  v_src text;
begin
  foreach v_fn in array array['public.get_index_usage(integer)', 'public.check_idle_indexes()'] loop
    if to_regprocedure(v_fn) is null then
      raise exception 'FALHA 6: % nao existe -- /admin/database-health perde a fonte', v_fn;
    end if;
    if has_function_privilege('anon', v_fn, 'execute') then
      raise exception 'FALHA 6: anon pode executar % -- estrutura do banco exposta sem login', v_fn;
    end if;
    if not has_function_privilege('authenticated', v_fn, 'execute') then
      raise exception 'FALHA 6: authenticated nao pode executar % -- /admin/database-health quebra', v_fn;
    end if;
    select pg_get_functiondef(v_fn::regprocedure) into v_src;
    if v_src not like '%is_admin_user%' then
      raise exception 'FALHA 6: % e SECURITY DEFINER sem guarda de admin -- qualquer usuario logado lista indice, tabela e tamanho pela API', v_fn;
    end if;
    raise notice 'OK 6: % com guarda de admin e sem acesso de anon', v_fn;
  end loop;
end $$;

-- 7. Toda FK de public tem indice de cobertura (a 20261217061000 fechou a ultima)
do $$
declare v_falta text;
begin
  select string_agg(cl.relname || '.' || c.conname, ', ' order by cl.relname || '.' || c.conname)
    into v_falta
    from pg_constraint c
    join pg_class cl on cl.oid = c.conrelid
    join pg_namespace n on n.oid = cl.relnamespace
   where c.contype = 'f'
     and n.nspname = 'public'
     and not exists (
       select 1
         from pg_index i
        where i.indrelid = c.conrelid
          and i.indisvalid
          and (select array_agg(x order by o)
                 from unnest(i.indkey::int2[]) with ordinality t(x, o)
                where o <= array_length(c.conkey, 1)) = c.conkey
     );
  if v_falta is not null then
    raise exception 'FALHA 7: FK sem indice de cobertura: % -- DELETE/UPDATE no pai varre a tabela filha inteira', v_falta;
  end if;
  raise notice 'OK 7: nenhuma FK de public sem indice de cobertura';
end $$;

\echo '=== fim: nada foi gravado (rollback) ==='
rollback;
