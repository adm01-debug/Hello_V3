-- Gate da etapa 329 (achado A-375): helpers.notification_source_type_valido(text)
-- ficou de fora do pin de search_path da 20261213150000 porque aquela migration usou
-- a assinatura sem argumento (to_regprocedure devolve NULL) e o EXECUTE nunca rodou.
--
-- Este arquivo roda nos dois lugares: no banco descartavel (cobra o estado final) e em
-- producao, onde a migration entra por `Aplicar migration (manual)`. Para nao ficar
-- vermelho antes do apply, pula quando o ledger existe e ainda nao registra a
-- 20261213170000.
--
-- Transacao revertida no fim.

\set ON_ERROR_STOP on
begin;

do $$
declare
  v_ledger boolean := false;
  v_linhas bigint := 0;
  v_registrada boolean := false;
  v_config text;
begin
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    v_ledger := true;
    execute 'select count(*) from supabase_migrations.schema_migrations' into v_linhas;
    execute 'select exists (select 1 from supabase_migrations.schema_migrations where version = ''20261213170000'')' into v_registrada;
  end if;
  if v_ledger and v_linhas > 0 and not v_registrada then
    raise notice 'pulado: a 20261213170000 ainda nao foi aplicada neste banco (ledger com % linha(s))', v_linhas;
    return;
  end if;

  select coalesce(array_to_string(p.proconfig, ','), '')
    into v_config
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'helpers' and p.proname = 'notification_source_type_valido';
  if v_config = '' then
    raise exception 'FALHA: helpers.notification_source_type_valido ainda sem search_path fixo';
  end if;
  if v_config not like '%search_path=%' then
    raise exception 'FALHA: config inesperada na funcao: %', v_config;
  end if;
  raise notice 'OK: search_path fixo em helpers.notification_source_type_valido (%)', v_config;
end $$;

rollback;
