-- Etapa 068 — O que fazer com os `hold_events` orfaos
--
-- Medido em producao em 2026-12-05 pela RPC exec_sql:
--   select count(*) total, count(*) filter (where call_session_id is null) sem_sessao,
--          count(*) filter (where ended_at is null) sem_fim
--     from public.hold_events
--   -> total 0, sem_sessao 0, sem_fim 0
--
-- Nao ha nada a limpar hoje: a correcao da etapa 066 chegou antes de o defeito
-- gravar dado (A-003 nunca se materializou neste banco). Entao esta migration NAO
-- apaga nem reescreve linha nenhuma. Ela faz duas coisas:
--
-- 1. Impede que o defeito volte: a aplicacao passou a nao gravar evento sem
--    chamada (etapa 066), mas o banco nao impedia. CHECK garante no nivel da
--    tabela. Se algum ambiente ainda tiver orfaos, a migration aborta com a
--    contagem no erro em vez de apagar evidencia — rode
--    `select * from public.hold_events_orfaos()` e decida.
--
-- 2. Opcao recomendada para orfaos pre-existentes (o dono escolheu "marcar",
--    nao "apagar": a linha registra que houve espera e apagar remove evidencia
--    operacional): `public.hold_events_marcar_orfaos(p_dry_run boolean)` fecha os
--    eventos sem fim em `ended_at = started_at`, zera `duration_seconds` e anota
--    `agent_name` com o sufixo '[orfao etapa 068]'. Idempotente, roda em transacao,
--    `p_dry_run = true` (padrao) so conta.

create or replace function public.hold_events_orfaos()
returns table (sem_sessao bigint, sem_fim bigint, sem_sessao_e_fim bigint)
language sql
stable
security definer
set search_path = public
as $$
  select count(*) filter (where call_session_id is null),
         count(*) filter (where ended_at is null),
         count(*) filter (where call_session_id is null and ended_at is null)
    from public.hold_events;
$$;

revoke all on function public.hold_events_orfaos() from public, anon;
grant execute on function public.hold_events_orfaos() to authenticated, service_role;

create or replace function public.hold_events_marcar_orfaos(p_dry_run boolean default true)
returns integer
language plpgsql
security definer
set search_path = public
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

revoke all on function public.hold_events_marcar_orfaos(boolean) from public, anon;
grant execute on function public.hold_events_marcar_orfaos(boolean) to authenticated, service_role;

comment on function public.hold_events_orfaos() is
  'Etapa 068: conta hold_events sem chamada e/ou sem fim. Base para a decisao de limpeza.';

-- Guarda que fecha o buraco: evento sem chamada nao entra mais (etapa 066 no codigo,
-- CHECK aqui). Verificado antes: 0 linhas em public.hold_events.
do $$
declare
  v_sem_sessao bigint;
begin
  select count(*) into v_sem_sessao from public.hold_events where call_session_id is null;
  if v_sem_sessao > 0 then
    raise exception
      'Etapa 068: % hold_event(s) sem call_session_id. Rode public.hold_events_orfaos() e decida entre marcar (hold_events_marcar_orfaos) ou apagar antes de aplicar.',
      v_sem_sessao;
  end if;
end;
$$;

alter table public.hold_events
  add constraint hold_events_exige_chamada check (call_session_id is not null);
