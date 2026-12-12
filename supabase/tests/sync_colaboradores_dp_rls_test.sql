-- Gate da sincronizacao do espelho de colaboradores do DP V3.
--
-- Contexto: a edge `sync-colaboradores-dp` nao pode ser publicada (o projeto esta
-- no teto de 100 funcoes do plano) e o cron `sync-colaboradores-dp-hourly` batia
-- em 404 desde a criacao do job. A migration 20261212180000 move a sincronizacao
-- para a funcao `rh_espelho_sincronizar()` e aponta o cron para ela.
--
-- Este arquivo so prova que a troca foi aplicada: funcao existe, nao e chamavel
-- por anon/authenticated, e o cron nao aponta mais para uma edge inexistente.
-- Nao chama a funcao (ela abre dblink para producao do DP).
--
-- Auto-pulo: enquanto a migration nao estiver registrada no ledger, o teste passa
-- com notice, para o workflow "Aplicar migration (manual)" poder rodar a suite
-- antes do proprio apply e para um banco criado do zero nao falhar.

begin;

do $$
declare
  v_aplicado boolean := false;
  v_fn oid;
  v_secdef boolean;
  v_search text;
  v_anon boolean;
  v_auth boolean;
  v_cmd text;
begin
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    select exists (
      select 1 from supabase_migrations.schema_migrations where version = '20261212180000'
    ) into v_aplicado;
  end if;

  if not v_aplicado then
    raise notice 'pulado: migration 20261212180000 nao registrada no ledger';
    return;
  end if;

  select p.oid, p.prosecdef, array_to_string(p.proconfig, ',')
    into v_fn, v_secdef, v_search
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'rh_espelho_sincronizar';

  if v_fn is null then
    raise exception 'FALHA 1: public.rh_espelho_sincronizar() nao existe';
  end if;
  if not v_secdef then
    raise exception 'FALHA 2: rh_espelho_sincronizar precisa ser SECURITY DEFINER (grava em tabela sem policy de escrita)';
  end if;
  if v_search is null or position('search_path' in v_search) = 0 then
    raise exception 'FALHA 3: rh_espelho_sincronizar sem search_path fixo (proconfig=%)', v_search;
  end if;

  select has_function_privilege('anon', v_fn, 'EXECUTE'),
         has_function_privilege('authenticated', v_fn, 'EXECUTE')
    into v_anon, v_auth;
  if v_anon or v_auth then
    raise exception 'FALHA 4: rh_espelho_sincronizar chamavel por anon=% authenticated=%', v_anon, v_auth;
  end if;

  select command into v_cmd from cron.job where jobname = 'sync-colaboradores-dp-hourly';
  if v_cmd is null then
    raise exception 'FALHA 5: cron sync-colaboradores-dp-hourly nao esta agendado';
  end if;
  if position('rh_espelho_sincronizar' in v_cmd) = 0 then
    raise exception 'FALHA 6: o cron nao chama a funcao no banco (command=%)', v_cmd;
  end if;
  if position('edge_function_url' in v_cmd) > 0 then
    raise exception 'FALHA 7: o cron ainda chama a edge inexistente (command=%)', v_cmd;
  end if;

  raise notice '5/5 ok: rh_espelho_sincronizar() aplicada, fechada para anon/authenticated e cron no banco';
end $$;

rollback;