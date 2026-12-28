-- Volta de 20261227085000_limpeza_diaria_pausada.sql: religa a limpeza da noite.
--
-- NAO e migration e nenhum workflow roda este arquivo. So com ordem do dono, e so depois da 20261227090000: sem a trava,
-- a limpeza volta a tirar do contador pedido que nao tem copia.
select cron.alter_job(jobid, active := true) from cron.job where jobname = 'daily-cleanup-old-logs';
