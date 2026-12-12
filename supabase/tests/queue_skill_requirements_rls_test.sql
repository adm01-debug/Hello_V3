-- Etapa 316 -- gate da tabela queue_skill_requirements.
--
-- Contexto: o hook useQueueSkillRequirements (tela CallQueues / QueueSkillDialog)
-- le e grava nesta tabela, mas ela nao existia em producao (2026-12-12,
-- to_regclass = null) e nenhuma migration a criava -- salvar requisito sempre
-- falhava e a fila com strategy = 'skillbased' ficava sem configuracao possivel.
--
-- O gate fixa o contrato: colunas exatamente as que types.ts declara, chave unica
-- (queue_name, skill_id) que o upsert do hook usa, limites dos CHECK iguais aos do
-- hook, RLS ligada e escrita so para admin/supervisor. Roda em transacao revertida.

\set ON_ERROR_STOP on

begin;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000000', true);

-- Estado da migration em producao: o job "aplicar" roda ANTES do merge. Tabela
-- ausente = migration pendente (registra e nao falha).
create temp table gate316_estado on commit drop as
select to_regclass('public.queue_skill_requirements') is not null as aplicada;

-- 1. A tabela existe com as colunas do desenho de 20260417000338 (as mesmas que types.ts declara).
do $$
declare
  v_cols text;
begin
  if not (select aplicada from gate316_estado) then
    raise notice '% pendente: migration 20261213140000 ainda nao aplicada em producao', '1/7';
    return;
  end if;

  select string_agg(column_name, ',' order by ordinal_position) into v_cols
  from information_schema.columns
  where table_schema = 'public' and table_name = 'queue_skill_requirements';

  if v_cols is distinct from 'id,queue_name,skill_id,min_proficiency,weight,created_at' then
    raise exception 'FALHA 1: colunas de queue_skill_requirements = % (esperado id,queue_name,skill_id,min_proficiency,weight,created_at -- ordem do desenho de 20260417000338)', v_cols;
  end if;
end $$;

-- 2. Chave unica (queue_name, skill_id) -- o onConflict do upsert do hook.
do $$
begin
  if not (select aplicada from gate316_estado) then return; end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.queue_skill_requirements'::regclass
      and contype = 'u'
      and (
        select array_agg(a.attname::text order by a.attname::text)
        from unnest(conkey) k
        join pg_attribute a on a.attrelid = conrelid and a.attnum = k
      ) = array['queue_name','skill_id']
  ) then
    raise exception 'FALHA 2: falta a constraint unique (queue_name, skill_id) exigida pelo upsert do hook';
  end if;
end $$;

-- 3. skill_id referencia skills(id) com cascade.
do $$
begin
  if not (select aplicada from gate316_estado) then return; end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'queue_skill_requirements_skill_id_fkey'
      and confrelid = 'public.skills'::regclass
      and confdeltype = 'c'
  ) then
    raise exception 'FALHA 3: falta a FK skill_id -> skills(id) on delete cascade';
  end if;
end $$;

-- 4. Limite 1..5 -- identico a MIN_PROFICIENCY_RANGE do hook (o desenho original nao tem CHECK em weight).
do $$
begin
  if not (select aplicada from gate316_estado) then return; end if;
  begin
    insert into public.queue_skill_requirements (queue_name, skill_id, min_proficiency, weight)
    values ('gate316', gen_random_uuid(), 6, 1);
    raise exception 'FALHA 4: min_proficiency 6 foi aceito (CHECK ausente)';
  exception when check_violation then null;
  end;
end $$;

-- 5. RLS ligada com leitura para authenticated e escrita so para admin/supervisor.
do $$
declare
  v_rls boolean;
  v_leitura int;
  v_escrita int;
begin
  if not (select aplicada from gate316_estado) then return; end if;

  select relrowsecurity into v_rls from pg_class where oid = 'public.queue_skill_requirements'::regclass;
  if not coalesce(v_rls, false) then
    raise exception 'FALHA 5: RLS desligada em queue_skill_requirements';
  end if;

  select count(*) into v_leitura from pg_policies
  where schemaname = 'public' and tablename = 'queue_skill_requirements' and cmd = 'SELECT';
  select count(*) into v_escrita from pg_policies
  where schemaname = 'public' and tablename = 'queue_skill_requirements'
    and cmd in ('ALL', 'INSERT', 'UPDATE', 'DELETE')
    and (qual like '%is_admin_or_supervisor%' or with_check like '%is_admin_or_supervisor%');
  if v_leitura < 1 or v_escrita < 1 then
    raise exception 'FALHA 5: policies insuficientes (leitura=%, escrita admin/supervisor=%)', v_leitura, v_escrita;
  end if;
end $$;

-- 6. anon nao tem privilegio nenhum.
do $$
declare
  v_anon int;
begin
  if not (select aplicada from gate316_estado) then return; end if;
  select count(*) into v_anon
  from information_schema.role_table_grants
  where table_schema = 'public' and table_name = 'queue_skill_requirements' and grantee = 'anon';
  if v_anon > 0 then
    raise exception 'FALHA 6: anon tem % privilegios em queue_skill_requirements', v_anon;
  end if;
end $$;

\echo 'queue_skill_requirements: gate 316 completo'

rollback;
