-- Volta de 20261227113000_retencao_parada.sql: religa a retencao e a limpeza manual.
--
-- NAO e migration e nenhum workflow roda este arquivo. So com ordem do dono: as duas voltam a apagar por prazo.
begin;
select cron.alter_job(jobid, active := true) from cron.job where jobname = 'retencao_logs_diaria';
grant execute on function public.cleanup_old_logs() to service_role;
commit;
