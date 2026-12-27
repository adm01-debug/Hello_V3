-- [NAO APLICAR AINDA] Registro de login, de auditoria e de historico passa a ser guardado para sempre.
--
-- Regra do dono: nada se apaga. As rotinas de limpeza misturavam duas coisas:
--   * registro (quem entrou, quem foi bloqueado, conflito de edicao, evento recebido de fora, qualidade da
--     ligacao, conferencia de acesso) -> deixa de ser apagado;
--   * contador tecnico (tempo de tela, sonda de linha a cada 5 min, contagem de pedidos por endpoint, execucao
--     de rotina) -> a limpeza continua, senao o banco enche sem proveito.
--
-- Nada e apagado aqui, agendamento nenhum e removido e nenhuma tabela muda. Idempotente.
-- Volta: supabase/voltas/20261227_registros.sql.
-- Religar um agendamento (so com ordem do dono):
--   select cron.alter_job(jobid, active := true) from cron.job where jobname = '<nome>';

-- 1. Agendamentos que so apagam registro, e o repetido (a parte tecnica dele roda em retencao_logs_diaria).
do $pausa$
declare
  r record;
begin
  if to_regclass('cron.job') is null
     or to_regprocedure('cron.alter_job(bigint,text,text,text,text,boolean)') is null then
    return; -- banco sem pg_cron: nao ha o que pausar
  end if;
  for r in execute $q$
    select jobid from cron.job
     where active and jobname in ('purge-webhook-inbox', 'cleanup-lock-conflicts-weekly', 'retencao-logs-diaria')
  $q$ loop
    perform cron.alter_job(r.jobid, active := false);
  end loop;
end
$pausa$;

-- 2. Rotinas que continuam: so o contador tecnico.
create or replace function public.cleanup_old_logs()
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  delete from public.performance_metrics where created_at < now() - interval '30 days';
  -- O pedido bloqueado e registro de seguranca: fica.
  delete from public.rate_limit_logs where created_at < now() - interval '7 days' and is_blocked is not true;
end;
$function$;

create or replace function public.retencao_apagar_lote(p_tabela text, p_prazo_dias integer, p_lote integer default 5000)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_total integer := 0;
  v_lote integer;
begin
  if p_tabela not in ('voip_trunk_health_checks', 'webhook_flush_metrics') then
    raise exception 'retencao_apagar_lote: % guarda registro e nao se apaga', p_tabela;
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
$function$;

create or replace function public.purgar_logs_por_classe(p_lote integer default 5000)
returns jsonb
language sql
security definer
set search_path to 'public', 'pg_catalog'
as $function$
  select jsonb_build_object(
    'voip_trunk_health_checks', public.retencao_apagar_lote('voip_trunk_health_checks', 30, p_lote),
    'webhook_flush_metrics',    public.retencao_apagar_lote('webhook_flush_metrics', 30, p_lote));
$function$;

-- Sem agendamento e sem quem chame; so apagava registro.
create or replace function public.cleanup_old_data()
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  raise exception 'cleanup_old_data: auditoria, controle e qualidade de ligacao nao se apagam (regra do dono)'
    using errcode = '0A000';
end;
$function$;

revoke all on function public.cleanup_old_logs(), public.cleanup_old_data(), public.purgar_logs_por_classe(integer),
                       public.retencao_apagar_lote(text, integer, integer) from public, anon, authenticated;
grant execute on function public.cleanup_old_logs(), public.cleanup_old_data(), public.purgar_logs_por_classe(integer),
                          public.retencao_apagar_lote(text, integer, integer) to service_role;
