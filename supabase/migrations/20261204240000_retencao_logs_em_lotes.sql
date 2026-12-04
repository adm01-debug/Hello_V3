-- Etapa 255 — Retencao dos logs que crescem sem parar
--
-- Medido em 2026-12-04:
--   cron.job_run_details          20.843 linhas, 7.872 com mais de 7 dias  <- maior ofensor
--   login_attempts                   647, 0 com mais de 90 dias
--   call_quality_metrics               4, 4 com mais de 90 dias
--   voip_trunk_health_checks            1
--   rls_audit_logs / webhook_flush_metrics   0
--   audit_logs                       340 (142 com mais de 90 dias) — FORA desta etapa:
--                                    trilha de auditoria exige prazo aprovado pelo dono.
--
-- Os DELETEs existentes (cleanup_old_logs / cleanup_old_data) usam um DELETE unico
-- sem LIMIT e nao tem cron: nunca rodaram. Aqui cada classe tem prazo proprio,
-- apaga em lotes de 5000 (nao trava a tabela), roda em horario proprio e deixa
-- rastro em retencao_execucoes.
--
-- Prazos (ajustaveis sem migration, basta passar p_prazo_dias):
--   cron.job_run_details        7 dias   (saude de execucao; o cron-watchdog usa 1 dia)
--   login_attempts             90 dias   (investigacao de seguranca)
--   call_quality_metrics      180 dias   (tendencia de qualidade)
--   voip_trunk_health_checks   30 dias   (saude operacional)
--   rls_audit_logs             30 dias
--   webhook_flush_metrics      30 dias

create table if not exists public.retencao_execucoes (
  id bigserial primary key,
  classe text not null,
  apagadas integer not null,
  executado_em timestamptz not null default now()
);
comment on table public.retencao_execucoes is
  'Registro de cada rodada de retencao (etapa 255): classe, linhas apagadas e horario.';

alter table public.retencao_execucoes enable row level security;
revoke all on public.retencao_execucoes from anon, authenticated;
grant select on public.retencao_execucoes to authenticated;

drop policy if exists "Admin le execucoes de retencao" on public.retencao_execucoes;
create policy "Admin le execucoes de retencao"
  on public.retencao_execucoes for select to authenticated
  using (exists (select 1 from public.user_roles
                  where user_id = auth.uid() and role = 'admin'));

-- Apaga em lotes; retorna quantas linhas saiu.
create or replace function public.retencao_apagar_lote(
  p_tabela text, p_prazo_dias integer, p_lote integer default 5000)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total integer := 0;
  v_lote integer;
begin
  if p_tabela not in ('login_attempts','call_quality_metrics','voip_trunk_health_checks',
                      'rls_audit_logs','webhook_flush_metrics') then
    raise exception 'retencao_apagar_lote: tabela nao permitida %', p_tabela;
  end if;
  if p_prazo_dias < 1 then
    raise exception 'retencao_apagar_lote: prazo invalido %', p_prazo_dias;
  end if;

  loop
    execute format(
      'delete from public.%I where ctid in (select ctid from public.%I where created_at < now() - make_interval(days => $1) limit $2)',
      p_tabela, p_tabela)
      using p_prazo_dias, p_lote;
    get diagnostics v_lote = row_count;
    v_total := v_total + v_lote;
    exit when v_lote < p_lote;
  end loop;

  insert into public.retencao_execucoes (classe, apagadas) values (p_tabela, v_total);
  return v_total;
end;
$$;

comment on function public.retencao_apagar_lote(text, integer, integer) is
  'Retencao em lotes (etapa 255). Tabelas permitidas na lista branca; prazo em dias.';

-- cron.job_run_details fica no schema cron e nao tem created_at: end_time e o marcador.
create or replace function public.retencao_limpar_cron_detalhes(p_prazo_dias integer default 7)
returns integer
language plpgsql
security definer
set search_path = public, cron
as $$
declare
  v_total integer := 0;
  v_lote integer;
begin
  loop
    delete from cron.job_run_details
     where ctid in (select ctid from cron.job_run_details
                     where end_time < now() - make_interval(days => p_prazo_dias)
                     limit 5000);
    get diagnostics v_lote = row_count;
    v_total := v_total + v_lote;
    exit when v_lote < 5000;
  end loop;

  insert into public.retencao_execucoes (classe, apagadas)
  values ('cron.job_run_details', v_total);
  return v_total;
end;
$$;

revoke execute on function public.retencao_apagar_lote(text, integer, integer) from public, anon, authenticated;
revoke execute on function public.retencao_limpar_cron_detalhes(integer) from public, anon, authenticated;

-- Cron diario as 04:05 (logo depois do purge-webhook-inbox das 04:20? nao: 04:05 e antes das 04:20)
select cron.unschedule('retencao-logs-diaria')
 where exists (select 1 from cron.job where jobname = 'retencao-logs-diaria');

select cron.schedule(
  'retencao-logs-diaria',
  '5 4 * * *',
  $job$
  select public.retencao_limpar_cron_detalhes(7);
  select public.retencao_apagar_lote('login_attempts', 90);
  select public.retencao_apagar_lote('call_quality_metrics', 180);
  select public.retencao_apagar_lote('voip_trunk_health_checks', 30);
  select public.retencao_apagar_lote('rls_audit_logs', 30);
  select public.retencao_apagar_lote('webhook_flush_metrics', 30);
  $job$
);
