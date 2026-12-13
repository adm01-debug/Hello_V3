-- Gate da etapa 329 (achado A-377): as 11 policies que o advisor `performance`
-- listava em `auth_rls_initplan` passam a avaliar `auth.uid()` uma vez por
-- consulta (`(select auth.uid())`) em vez de uma vez por linha.
--
-- Igual aos outros testes desta pasta, roda nos dois lugares: no banco
-- descartavel (a fila inteira ja rodou, entao cobra o estado final) e em
-- producao, onde a migration so entra por `Aplicar migration (manual)` -- por
-- isso ele se auto-pula quando o ledger existe, tem historico e ainda nao
-- registra a 20261213180000.
--
-- Cobre tambem a regressao que importa: nenhuma policy dessas tabelas pode
-- voltar a chamar `auth.uid()` cru.

\set ON_ERROR_STOP on
begin;

do $$
declare
  v_tabelas text[] := array['ai_call_triage','user_preferences','crm_sync_queue','entity_versions','queue_skill_requirements','retencao_execucoes'];
  v_ledger boolean := false;
  v_linhas bigint := 0;
  v_registrada boolean := false;
  v_cruas text;
  v_total int;
begin
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    v_ledger := true;
    execute 'select count(*) from supabase_migrations.schema_migrations' into v_linhas;
    execute 'select exists (select 1 from supabase_migrations.schema_migrations where version = ''20261213180000'')' into v_registrada;
  end if;
  if v_ledger and v_linhas > 0 and not v_registrada then
    raise notice 'pulado: a 20261213180000 ainda nao foi aplicada neste banco (ledger com % linha(s))', v_linhas;
    return;
  end if;

  select count(*) into v_total
    from pg_policies
   where schemaname = 'public' and tablename = any (v_tabelas);
  if v_total = 0 then
    raise exception 'FALHA 1: nenhuma das tabelas da etapa 329 tem policy -- o schema nao e o esperado';
  end if;
  raise notice 'ok 1: % policies nas 6 tabelas da etapa 329', v_total;

  select string_agg(tablename || '.' || policyname, ', ') into v_cruas
    from pg_policies
   where schemaname = 'public'
     and tablename = any (v_tabelas)
     and (regexp_replace(coalesce(qual, ''), '\mselect\s+auth\.uid\(\)', '', 'gi') ~ 'auth\.uid\(\)'
          or regexp_replace(coalesce(with_check, ''), '\mselect\s+auth\.uid\(\)', '', 'gi') ~ 'auth\.uid\(\)');
  if v_cruas is not null then
    raise exception 'FALHA 2: ainda reavaliam auth.uid() por linha: %', v_cruas;
  end if;
  raise notice 'ok 2: nenhuma policy dessas tabelas chama auth.uid() cru';

  -- Os papeis nao podem ter mudado no caminho: `alter policy` preserva, mas o
  -- teste fecha a porta para um futuro drop+create sem `to authenticated`.
  select string_agg(tablename || '.' || policyname || ' -> ' || roles::text, ', ') into v_cruas
    from pg_policies
   where schemaname = 'public'
     and tablename = any (v_tabelas)
     and not (roles = array['authenticated']::name[]);
  if v_cruas is not null then
    raise exception 'FALHA 3: policy fora de authenticated: %', v_cruas;
  end if;
  raise notice 'ok 3: todas as policies seguem valendo so para authenticated';

  -- Par permissivo orfao: em producao as policies de 20261122183000 nao foram
  -- aplicadas, entao o par antigo de entity_versions e a policy de leitura de
  -- 20260417124027 conviviam com o par correto e, somando, davam a regra mais
  -- frouxa. A migration apaga esses restos; se voltarem, o gate barra.
  select string_agg(tablename || '.' || policyname, ', ') into v_cruas
    from pg_policies
   where schemaname = 'public'
     and ((tablename = 'entity_versions'
           and policyname in ('Users can view versions', 'Users can insert versions'))
       or (tablename = 'queue_skill_requirements'
           and policyname = 'Users can view queue requirements'));
  if v_cruas is not null then
    raise exception 'FALHA 4: policy permissiva duplicada de volta: %', v_cruas;
  end if;
  raise notice 'ok 4: nenhuma policy permissiva duplicada em entity_versions/queue_skill_requirements';
end $$;

\echo '=== fim: nada foi gravado (rollback) ==='
rollback;