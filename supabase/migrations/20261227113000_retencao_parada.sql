-- Nada mais se apaga por prazo: para a rotina de retencao e desliga a limpeza manual.
--
-- Regra do dono (27/12/2026): guardar tudo. Se uma tabela pesar um dia, a saida e mover para arquivo, e nao apagar.
--
-- 1. Pausa `retencao_logs_diaria`, que tirava o historico do agendador com mais de 7 dias e a saude das linhas com mais de
--    30. Ficam cerca de 4.100 linhas (3 MB) por dia.
-- 2. O servidor deixa de executar `cleanup_old_logs()`, que o botao "Limpeza do Banco" chamava. A permissao, e nao o corpo
--    da funcao: a 20261227090000 recria o corpo, e assim a ordem entre as duas nao importa.
--
-- Nada e apagado, a rotina nao e removida e nenhuma tabela muda. Idempotente.
-- Volta: supabase/voltas/20261227_retencao_parada.sql.
do $pausa$
declare
  r record;
begin
  if to_regclass('cron.job') is null
     or to_regprocedure('cron.alter_job(bigint,text,text,text,text,boolean)') is null then
    return; -- banco sem pg_cron: nao ha o que pausar
  end if;
  for r in execute $q$ select jobid from cron.job where jobname = 'retencao_logs_diaria' and active $q$ loop
    perform cron.alter_job(r.jobid, active := false);
  end loop;
end
$pausa$;

revoke all on function public.cleanup_old_logs() from public, anon, authenticated, service_role;
