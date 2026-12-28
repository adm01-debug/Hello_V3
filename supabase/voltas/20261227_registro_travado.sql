-- Volta de 20261227090000_registro_travado.sql.
--
-- NAO e migration e nenhum workflow roda este arquivo: e para uma emergencia, com decisao do dono.
-- ATENCAO: registro de login, bloqueio, auditoria, seguranca e contador de pedidos volta a poder ser apagado com a chave do servidor.
-- As permissoes de apagar e as regras de administrador nao voltam: nada no sistema as usa.
begin;
do $volta$
declare
  v record;
begin
  for v in select tgrelid::regclass as tabela, tgname from pg_trigger
            where tgname in ('registro_nao_apaga', 'registro_nao_trunca') and not tgisinternal loop
    execute format('drop trigger %I on %s', v.tgname, v.tabela);
  end loop;
end
$volta$;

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

-- Esta versao da limpeza tira do contador pedido que nao tem copia: a rotina fica pausada. Religar e outra decisao.
do $pausa$
declare
  r record;
begin
  if to_regclass('cron.job') is null then
    return;
  end if;
  for r in execute $q$ select jobid from cron.job where jobname = 'daily-cleanup-old-logs' and active $q$ loop
    perform cron.alter_job(r.jobid, active := false);
  end loop;
end
$pausa$;
commit;
