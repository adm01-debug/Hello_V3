-- Registro de login, bloqueio, auditoria e seguranca nao se apaga por ninguem, nem com a chave do servidor.
--
-- Regra do dono: nenhum registro se perde. A 20261227020000 parou as rotinas que apagavam; faltava a trava: uma funcao
-- nova, ou um pedido com a chave do servidor, ainda podia apagar ou esvaziar estas tabelas.
--
-- Excluir uma conta continua funcionando: `audit_logs.user_id` e `rate_limit_logs.user_id` ficam nulos e a linha
-- permanece. Nenhuma tabela apaga em cascata nestas.
--
-- O contador de pedidos (`rate_limit_logs`) entra na mesma trava. A limpeza da noite tirava dele, depois de 7 dias, o que
-- nao tem copia em outro lugar. Sao cerca de 400 linhas por dia; a consulta do limite usa indice e olha so a janela atual.
-- A limpeza continua com o que e tecnico: as medidas de tela com mais de 30 dias.
--
-- Nada e apagado. Idempotente. Volta: supabase/voltas/20261227_registro_travado.sql.

create or replace function public.registro_recusa_apagar()
returns trigger
language plpgsql
set search_path = ''
as $fn$
begin
  raise exception '%.%: % recusado, registro nao se apaga (regra do dono, 27/12/2026)', tg_table_schema, tg_table_name, tg_op
    using errcode = '42501';
end;
$fn$;
revoke all on function public.registro_recusa_apagar() from public, anon, authenticated;

do $trava$
declare
  v_tabela text;
begin
  foreach v_tabela in array array['login_attempts', 'account_lockouts', 'audit_logs', 'call_control_audit_logs',
                                  'security_alerts', 'password_reset_requests', 'rate_limit_logs'] loop
    execute format('drop trigger if exists registro_nao_apaga on public.%I', v_tabela);
    execute format('create trigger registro_nao_apaga before delete on public.%I for each row execute function public.registro_recusa_apagar()', v_tabela);
    execute format('drop trigger if exists registro_nao_trunca on public.%I', v_tabela);
    execute format('create trigger registro_nao_trunca before truncate on public.%I for each statement execute function public.registro_recusa_apagar()', v_tabela);
    -- `always`: vale tambem em sessao que desliga gatilhos comuns (session_replication_role).
    execute format('alter table public.%I enable always trigger registro_nao_apaga', v_tabela);
    execute format('alter table public.%I enable always trigger registro_nao_trunca', v_tabela);
    execute format('revoke delete, truncate on public.%I from anon, authenticated, service_role', v_tabela);
  end loop;
end
$trava$;
drop policy if exists "Admins can delete security_alerts" on public.security_alerts;
drop policy if exists "Admins can delete rate_limit_logs" on public.rate_limit_logs;

-- So a medida tecnica de tela.
create or replace function public.cleanup_old_logs()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.performance_metrics where created_at < now() - interval '30 days';
end;
$$;

-- A limpeza da noite volta a rodar se a 20261227085000 a tiver pausado: agora ela so tira medida de tela.
do $religa$
declare
  r record;
begin
  if to_regclass('cron.job') is null
     or to_regprocedure('cron.alter_job(bigint,text,text,text,text,boolean)') is null then
    return; -- banco sem pg_cron
  end if;
  for r in execute $q$ select jobid from cron.job where jobname = 'daily-cleanup-old-logs' and not active $q$ loop
    perform cron.alter_job(r.jobid, active := true);
  end loop;
end
$religa$;
