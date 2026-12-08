-- Resgate de funcoes que existiam apenas em producao (achado da auditoria de
-- trabalho parcial): elas foram criadas direto no banco, sem migration, entao
-- um ambiente novo (CI "Banco descartavel", clone, staging) nao as tinha.
--
-- 1) hold_events_orfaos / hold_events_marcar_orfaos - implementacao da etapa 068
--    (hold_events orfaos). O dono ainda nao decidiu entre marcar e apagar, entao
--    a funcao de marcacao nasce com p_dry_run = true por padrao: contar e seguro,
--    alterar exige chamada explicita.
-- 2) exec_sql - usada por scripts/ci/verificar-schema.mjs (etapa 135). Sem ela o
--    verificador de schema falha em qualquer banco que nao seja producao.

create or replace function public.hold_events_orfaos()
returns table (sem_sessao bigint, sem_fim bigint, sem_sessao_e_fim bigint)
language sql
stable
security definer
set search_path to 'public'
as $$
  select count(*) filter (where call_session_id is null),
         count(*) filter (where ended_at is null),
         count(*) filter (where call_session_id is null and ended_at is null)
    from public.hold_events;
$$;

create or replace function public.hold_events_marcar_orfaos(p_dry_run boolean default true)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_alvo integer;
begin
  if not (public.is_admin_or_supervisor() or auth.role() = 'service_role') then
    raise exception 'hold_events_marcar_orfaos: exige admin ou supervisor' using errcode = '42501';
  end if;

  select count(*) into v_alvo from public.hold_events where ended_at is null;

  if p_dry_run or v_alvo = 0 then
    return v_alvo;
  end if;

  update public.hold_events
     set ended_at = started_at,
         duration_seconds = 0,
         agent_name = coalesce(agent_name, '') || ' [orfao etapa 068]'
   where ended_at is null;

  return v_alvo;
end;
$$;

create or replace function public.exec_sql(query text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  result jsonb;
begin
  execute 'select coalesce(jsonb_agg(t), ''[]''::jsonb) from (' || query || ') t'
    into result;
  return result;
exception when others then
  execute query;
  return '[]'::jsonb;
end;
$$;

comment on function public.hold_events_orfaos() is
  'Etapa 068: conta hold_events sem sessao, sem fim e nos dois casos.';
comment on function public.hold_events_marcar_orfaos(boolean) is
  'Etapa 068: fecha hold_events sem ended_at. p_dry_run=true so conta (padrao).';
comment on function public.exec_sql(text) is
  'Somente service_role: executa SQL e devolve jsonb. Usada por scripts/ci/verificar-schema.mjs.';

revoke all on function public.hold_events_orfaos() from public, anon;
revoke all on function public.hold_events_marcar_orfaos(boolean) from public, anon;
revoke all on function public.exec_sql(text) from public, anon, authenticated;

grant execute on function public.hold_events_orfaos() to authenticated, service_role;
grant execute on function public.hold_events_marcar_orfaos(boolean) to authenticated, service_role;
grant execute on function public.exec_sql(text) to service_role;
